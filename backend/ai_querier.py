import asyncio
import os
import re
from openai import AsyncOpenAI
from dotenv import load_dotenv

load_dotenv()

# ── Model clients ──────────────────────────────────────────────────────────
_gemini = AsyncOpenAI(
    api_key=os.getenv("GEMINI_API_KEY"),
    base_url="https://generativelanguage.googleapis.com/v1beta/openai/",
)

_groq = AsyncOpenAI(
    api_key=os.getenv("GROQ_API_KEY"),
    base_url="https://api.groq.com/openai/v1",
)

# Models to query — different training data = more accurate cross-AI visibility
AI_MODELS = [
    {"client": _gemini, "model": os.getenv("GEMINI_MODEL", "models/gemini-2.5-flash"), "name": "Gemini"},
    {"client": _groq,   "model": "llama-3.1-8b-instant",                               "name": "LLaMA 3.1"},
    {"client": _groq,   "model": "mixtral-8x7b-32768",                                 "name": "Mixtral"},
]

# Groq is very fast; Gemini free tier = 15 RPM
GEMINI_SEMAPHORE = asyncio.Semaphore(4)
GROQ_SEMAPHORE   = asyncio.Semaphore(8)


def _detect_mention(response_text: str, brand_name: str, domain: str) -> dict:
    text_lower = response_text.lower()
    brand_lower = brand_name.lower()
    domain_lower = domain.lower().replace("www.", "").split(".")[0]

    mentioned = brand_lower in text_lower or domain_lower in text_lower

    position = None
    context = ""

    if mentioned:
        lines = [l.strip() for l in response_text.split("\n") if l.strip()]
        for i, line in enumerate(lines):
            if brand_lower in line.lower() or domain_lower in line.lower():
                num_match = re.match(r"^(\d+)[.\)]\s", line)
                position = int(num_match.group(1)) if num_match else (i + 1)
                context = line[:200]
                break

    return {"mentioned": mentioned, "position": position, "context": context}


def _extract_competitors(response_text: str, brand_name: str) -> list[str]:
    competitors = []
    for line in response_text.split("\n"):
        match = re.match(r"^\d+[.\)]\s+([A-Z][^\s,\n]+(?:\s[A-Z][^\s,\n]+)?)", line.strip())
        if match:
            name = match.group(1).strip()
            if name.lower() != brand_name.lower() and len(name) > 2:
                competitors.append(name)
    return list(dict.fromkeys(competitors))[:6]


async def _query_one_model(
    prompt: str,
    brand_name: str,
    domain: str,
    client: AsyncOpenAI,
    model: str,
    model_name: str,
    semaphore: asyncio.Semaphore,
) -> dict:
    async with semaphore:
        try:
            response = await client.chat.completions.create(
                model=model,
                messages=[{"role": "user", "content": prompt}],
                temperature=0.3,
                max_tokens=500,
            )
            text = response.choices[0].message.content.strip()
            mention = _detect_mention(text, brand_name, domain)
            return {
                "model": model_name,
                "response": text,
                "mentioned": mention["mentioned"],
                "position": mention["position"],
                "context": mention["context"],
                "competitors_mentioned": _extract_competitors(text, brand_name),
                "error": None,
            }
        except Exception as e:
            return {
                "model": model_name,
                "response": "",
                "mentioned": False,
                "position": None,
                "context": "",
                "competitors_mentioned": [],
                "error": str(e),
            }


async def _query_all_models(prompt: str, brand_name: str, domain: str) -> dict:
    """Query all 3 models with the same prompt concurrently."""
    tasks = []
    for m in AI_MODELS:
        sem = GEMINI_SEMAPHORE if m["name"] == "Gemini" else GROQ_SEMAPHORE
        tasks.append(_query_one_model(
            prompt, brand_name, domain,
            m["client"], m["model"], m["name"], sem,
        ))

    model_results = await asyncio.gather(*tasks)

    # Aggregate: brand is "mentioned" if ANY model mentions it
    any_mentioned = any(r["mentioned"] for r in model_results)

    # Best position = lowest position number across models
    positions = [r["position"] for r in model_results if r.get("position")]
    best_position = min(positions) if positions else None

    # Merge all competitor mentions
    all_competitors = []
    for r in model_results:
        all_competitors.extend(r.get("competitors_mentioned", []))
    unique_competitors = list(dict.fromkeys(all_competitors))[:6]

    # Which models mentioned the brand
    models_mentioned = [r["model"] for r in model_results if r["mentioned"]]

    return {
        "prompt": prompt,
        "mentioned": any_mentioned,
        "position": best_position,
        "models_mentioned": models_mentioned,
        "models_tested": [m["name"] for m in AI_MODELS],
        "competitors_mentioned": unique_competitors,
        "model_results": model_results,
        "error": None,
    }


async def run_prompt_queries(
    prompts: list[str],
    brand_name: str,
    domain: str,
) -> list[dict]:
    """
    Run all prompts against all AI models concurrently with rate limiting.
    """
    # Process in batches to stay under Gemini's 15 RPM limit
    results = []
    batch_size = 5

    for i in range(0, len(prompts), batch_size):
        batch = prompts[i:i + batch_size]
        batch_results = await asyncio.gather(*[
            _query_all_models(p, brand_name, domain) for p in batch
        ])
        results.extend(batch_results)

        # Small delay between batches for Gemini rate limit
        if i + batch_size < len(prompts):
            await asyncio.sleep(3.0)

    return results
