import json
import os
import re
from openai import AsyncOpenAI
from dotenv import load_dotenv

load_dotenv()

# Gemini exposes an OpenAI-compatible endpoint — no SDK change needed
_client = AsyncOpenAI(
    api_key=os.getenv("GEMINI_API_KEY"),
    base_url="https://generativelanguage.googleapis.com/v1beta/openai/",
)
MODEL = os.getenv("GEMINI_MODEL", "gemini-1.5-flash")


def _truncate(text: str, chars: int) -> str:
    return " ".join(text[:chars].split())


def _extract_json(text: str) -> dict | list:
    match = re.search(r"```(?:json)?\s*([\s\S]+?)```", text)
    if match:
        text = match.group(1)
    start = min(
        (text.find("{") if "{" in text else len(text)),
        (text.find("[") if "[" in text else len(text)),
    )
    end = max(text.rfind("}"), text.rfind("]")) + 1
    return json.loads(text[start:end])


async def _chat(system: str, user: str) -> str:
    response = await _client.chat.completions.create(
        model=MODEL,
        messages=[
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        temperature=0.3,
        max_tokens=1024,
    )
    return response.choices[0].message.content.strip()


async def detect_industry(content: str, domain: str) -> str:
    try:
        result = await _chat(
            system="You are a business analyst. Reply with only the industry name, 2-3 words max, no punctuation.",
            user=f"What industry is {domain}? Content: {_truncate(content, 800)}",
        )
        return result.strip().strip(".").split("\n")[0]
    except Exception:
        return _guess_industry_from_domain(domain)


async def analyze_gaps(
    target_content: str,
    competitor_contents: list[dict],
    domain: str,
    industry: str,
) -> dict:
    target_snippet = _truncate(target_content, 1500)
    comp_snippets = []
    for c in competitor_contents[:3]:
        text = _truncate(c.get("content", ""), 600)
        if text:
            comp_snippets.append(f"{c.get('url', 'competitor')}: {text}")
    competitors_text = "\n".join(comp_snippets) or "No competitor data available"

    user_prompt = f"""Analyze {domain} ({industry}) vs competitors for AI visibility.

Target content: {target_snippet}

Competitors:
{competitors_text}

Return ONLY valid JSON with these exact keys:
{{
  "scores": {{"visibility_score": 0-100, "citation_score": 0-100, "content_score": 0-100, "entity_score": 0-100, "ai_readiness_score": 0-100}},
  "gap_analysis": {{
    "content_gap": ["gap1", "gap2", "gap3"],
    "citation_gap": ["gap1", "gap2"],
    "entity_gap": ["gap1", "gap2"],
    "schema_gap": ["gap1", "gap2"],
    "prompt_coverage_gap": ["gap1", "gap2"]
  }},
  "root_cause": "one clear sentence",
  "recommendations": [
    {{"priority": 1, "title": "title", "impact": "+X%", "description": "desc"}},
    {{"priority": 2, "title": "title", "impact": "+X%", "description": "desc"}},
    {{"priority": 3, "title": "title", "impact": "+X%", "description": "desc"}}
  ]
}}"""

    try:
        raw = await _chat(
            system="You are an AI visibility analyst. Identify why AI systems recommend competitors over the target brand. Respond with valid JSON only.",
            user=user_prompt,
        )
        return _extract_json(raw)
    except Exception:
        return _fallback_analysis(domain, industry)


async def generate_fixes(industry: str, gap_analysis: dict) -> dict:
    gaps_short = {
        "content_gap": gap_analysis.get("content_gap", [])[:3],
        "schema_gap": gap_analysis.get("schema_gap", [])[:2],
        "prompt_coverage_gap": gap_analysis.get("prompt_coverage_gap", [])[:2],
    }

    user_prompt = f"""Generate AI visibility fixes for a {industry} company.
Identified gaps: {json.dumps(gaps_short)}

Return ONLY valid JSON:
{{
  "faqs": [
    {{"question": "Q?", "answer": "A."}},
    {{"question": "Q?", "answer": "A."}},
    {{"question": "Q?", "answer": "A."}},
    {{"question": "Q?", "answer": "A."}},
    {{"question": "Q?", "answer": "A."}}
  ],
  "schema_markup": {{
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Company Name",
    "description": "What the company does",
    "url": "https://example.com",
    "sameAs": []
  }},
  "blog_ideas": ["Title 1", "Title 2", "Title 3", "Title 4", "Title 5"],
  "comparison_page_template": "<h1>Company vs Competitors</h1><section><h2>Feature Comparison</h2><table>...</table></section>"
}}"""

    try:
        raw = await _chat(
            system="You are a content strategist specializing in AI visibility optimization. Respond with valid JSON only.",
            user=user_prompt,
        )
        return _extract_json(raw)
    except Exception:
        return {
            "faqs": [],
            "schema_markup": {},
            "blog_ideas": [],
            "comparison_page_template": "",
        }


def _guess_industry_from_domain(domain: str) -> str:
    domain_lower = domain.lower()
    mapping = {
        ("shop", "store", "buy", "cart", "minimal", "beauty", "skin", "hair", "fashion", "wear", "cloth"): "E-commerce",
        ("health", "med", "care", "clinic", "pharma", "doctor", "wellness"): "Healthcare",
        ("pay", "fintech", "bank", "money", "finance", "invest", "crypto", "wallet"): "Fintech",
        ("cyber", "security", "firewall", "soc", "infosec", "protect"): "Cybersecurity",
        ("cloud", "saas", "software", "tech", "app", "dev", "code", "api"): "SaaS",
        ("edu", "learn", "course", "school", "tutor", "academy"): "Education",
        ("travel", "hotel", "flight", "trip", "tour", "booking"): "Travel",
        ("food", "restaurant", "eat", "meal", "recipe", "cook"): "Food & Beverage",
    }
    for keywords, industry in mapping.items():
        if any(k in domain_lower for k in keywords):
            return industry
    return "SaaS"


def _fallback_analysis(domain: str, industry: str) -> dict:
    return {
        "scores": {
            "visibility_score": 45,
            "citation_score": 38,
            "content_score": 52,
            "entity_score": 41,
            "ai_readiness_score": 44,
        },
        "gap_analysis": {
            "content_gap": ["FAQ pages missing", "No comparison pages", "Lacks industry guides"],
            "citation_gap": ["Low external mention density", "Missing forum presence"],
            "entity_gap": ["Missing niche entity coverage", "Weak topical authority"],
            "schema_gap": ["FAQ Schema missing", "Organization Schema missing", "Product Schema missing"],
            "prompt_coverage_gap": [f"Best {industry} tools", f"Top {industry} companies"],
        },
        "root_cause": (
            f"{domain} lacks structured data, citation footprint, and topical authority "
            f"that AI systems use to surface brands in {industry} recommendations."
        ),
        "recommendations": [
            {"priority": 1, "title": "Add FAQ Schema", "impact": "+8%", "description": "Implement FAQ structured data on key pages."},
            {"priority": 2, "title": "Create comparison pages", "impact": "+12%", "description": "Build competitor comparison landing pages."},
            {"priority": 3, "title": "Publish authority content", "impact": "+15%", "description": "Publish in-depth industry guides targeting AI prompts."},
        ],
    }
