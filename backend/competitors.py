import httpx
import os
from urllib.parse import urlparse, quote_plus, unquote

# Domains that should never appear as competitors
_JUNK_DOMAINS = {
    "duckduckgo.com", "google.com", "youtube.com", "facebook.com",
    "twitter.com", "instagram.com", "linkedin.com", "reddit.com",
    "wikipedia.org", "amazon.com", "flipkart.com", "snapdeal.com",
    "ztr8.uk", "tq.ztr8.uk", "cloudflare.com", "imperva.com",
}

# Valid TLDs — filter out junk short domains
_VALID_TLDS = {".com", ".co", ".in", ".io", ".ai", ".net", ".org", ".co.in", ".store"}


def _is_valid_competitor(comp_domain: str, target_domain: str) -> bool:
    if not comp_domain or len(comp_domain) < 4:
        return False
    if target_domain in comp_domain:
        return False
    if comp_domain in _JUNK_DOMAINS:
        return False
    if any(junk in comp_domain for junk in ["ztr8", "antibot", "captcha", "tracker"]):
        return False
    # Must have a recognizable TLD
    has_valid_tld = any(comp_domain.endswith(tld) for tld in _VALID_TLDS)
    if not has_valid_tld:
        return False
    return True


def extract_domain(url: str) -> str:
    parsed = urlparse(url)
    domain = parsed.netloc or parsed.path
    return domain.replace("www.", "").split(".")[0]


async def find_competitors(url: str, industry: str) -> list[dict]:
    domain = extract_domain(url)
    serp_api_key = os.getenv("SERPAPI_KEY", "")

    if serp_api_key:
        return await _find_via_serpapi(domain, industry, serp_api_key)
    else:
        return await _find_via_duckduckgo(domain, industry)


async def _find_via_serpapi(domain: str, industry: str, api_key: str) -> list[dict]:
    query = f"best {industry} companies alternatives to {domain}"
    params = {"q": query, "api_key": api_key, "num": 10, "engine": "google"}

    try:
        async with httpx.AsyncClient(timeout=15) as client:
            resp = await client.get("https://serpapi.com/search", params=params)
            data = resp.json()
    except Exception:
        return []

    competitors = []
    for result in data.get("organic_results", [])[:5]:
        link = result.get("link", "")
        parsed = urlparse(link)
        comp_domain = parsed.netloc.replace("www.", "")
        if _is_valid_competitor(comp_domain, domain):
            comp_name = result.get("title", comp_domain).split(" - ")[0].split(" |")[0]
            competitors.append({"name": comp_name[:40], "url": f"https://{comp_domain}"})

    return competitors[:4]


async def _find_via_duckduckgo(domain: str, industry: str) -> list[dict]:
    query = quote_plus(f"top {industry} brands companies {domain} alternatives")
    url = f"https://html.duckduckgo.com/html/?q={query}"
    headers = {"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36"}

    try:
        async with httpx.AsyncClient(timeout=15, follow_redirects=True) as client:
            resp = await client.get(url, headers=headers)
    except Exception:
        return []

    from bs4 import BeautifulSoup
    soup = BeautifulSoup(resp.text, "html.parser")

    competitors = []
    for result in soup.select(".result__title a")[:10]:
        href = result.get("href", "")
        text = result.get_text(strip=True)

        if "uddg=" not in href:
            continue

        real_url = unquote(href.split("uddg=")[-1].split("&")[0])
        parsed = urlparse(real_url)
        comp_domain = parsed.netloc.replace("www.", "")

        if _is_valid_competitor(comp_domain, domain):
            competitors.append({"name": text[:40], "url": f"https://{comp_domain}"})

        if len(competitors) >= 4:
            break

    return competitors
