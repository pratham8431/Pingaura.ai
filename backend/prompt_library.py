import json
import os
from openai import AsyncOpenAI
from dotenv import load_dotenv

load_dotenv()

_client = AsyncOpenAI(
    api_key=os.getenv("GEMINI_API_KEY"),
    base_url="https://generativelanguage.googleapis.com/v1beta/openai/",
)
MODEL = os.getenv("GEMINI_MODEL", "models/gemini-2.5-flash")


# Template-based fallback prompts per industry
_TEMPLATE_PROMPTS = {
    "e-commerce": [
        "best online shopping sites in India",
        "top fashion brands India",
        "affordable clothing brands India",
        "best skincare brands India",
        "top beauty brands India",
        "best cosmetics brands India",
        "affordable skincare routine India",
        "best D2C brands India",
    ],
    "skincare": [
        "best skincare brands in India",
        "affordable skincare brands India",
        "best vitamin C serum India",
        "best niacinamide serum India",
        "best sunscreen India",
        "skincare routine for acne India",
        "best retinol products India",
        "top dermatologist recommended brands India",
        "best budget skincare India",
        "Korean skincare alternatives India",
    ],
    "fintech": [
        "best fintech companies India",
        "top payment apps India",
        "best digital banking India",
        "top UPI apps India",
        "best investment apps India",
        "top BNPL services India",
    ],
    "cybersecurity": [
        "best cybersecurity companies",
        "top SOC monitoring platforms",
        "cloud security vendors",
        "best endpoint protection software",
        "top zero trust solutions",
        "best SIEM tools",
        "top compliance software",
    ],
    "saas": [
        "best SaaS tools for startups",
        "top project management software",
        "best CRM software",
        "top business automation tools",
        "best productivity software",
    ],
    "healthcare": [
        "best health tech companies India",
        "top telemedicine platforms India",
        "best online pharmacy India",
        "top digital health apps India",
    ],
    "education": [
        "best edtech platforms India",
        "top online learning platforms",
        "best coding bootcamps India",
        "top upskilling platforms India",
    ],
}


def _get_template_prompts(industry: str, brand_name: str) -> list[str]:
    industry_lower = industry.lower()
    prompts = []

    for key, templates in _TEMPLATE_PROMPTS.items():
        if key in industry_lower or industry_lower in key:
            prompts = templates.copy()
            break

    if not prompts:
        prompts = [
            f"best {industry} companies",
            f"top {industry} tools",
            f"leading {industry} brands",
            f"best {industry} software",
            f"{industry} recommendations",
            f"top rated {industry} services",
        ]

    # Add brand-specific comparison prompts
    prompts += [
        f"{brand_name} alternatives",
        f"{brand_name} competitors",
        f"is {brand_name} good",
        f"{brand_name} vs competitors",
    ]

    return prompts[:25]


async def generate_prompts(domain: str, industry: str, content_snippet: str) -> list[str]:
    """
    Generate a list of prompts real buyers use when searching in this industry.
    Falls back to templates if Gemini fails.
    """
    brand_name = domain.split(".")[0]

    try:
        response = await _client.chat.completions.create(
            model=MODEL,
            messages=[
                {
                    "role": "system",
                    "content": "You are an SEO and AI search expert. Generate search prompts that real buyers type into ChatGPT, Gemini, and Perplexity. Return ONLY a JSON array of strings.",
                },
                {
                    "role": "user",
                    "content": f"""Generate 20 prompts that real users type into AI chatbots when looking for products/services in the {industry} space.
Brand: {brand_name} ({domain})
Content hint: {content_snippet[:300]}

Rules:
- Mix broad queries ("best {industry} brands") with specific ones ("affordable {industry} for beginners")
- Include comparison queries ("{brand_name} vs competitors")
- Include problem-based queries ("best solution for X in {industry}")
- All prompts should be natural conversational questions

Return ONLY a JSON array of 20 strings, no extra text.""",
                },
            ],
            temperature=0.7,
            max_tokens=800,
        )

        raw = response.choices[0].message.content.strip()

        # Extract JSON array
        import re
        match = re.search(r"\[[\s\S]+\]", raw)
        if match:
            prompts = json.loads(match.group())
            if isinstance(prompts, list) and len(prompts) >= 5:
                return [str(p) for p in prompts[:25]]

    except Exception:
        pass

    return _get_template_prompts(industry, brand_name)
