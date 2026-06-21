import asyncio
from crawl4ai import AsyncWebCrawler, BrowserConfig, CrawlerRunConfig, CacheMode

# Domains that are known anti-bot gateways, trackers, or junk redirect targets
_BLOCKED_PATTERNS = [
    "tq.ztr8", "ztr8.uk", "antibot", "captcha", "cloudflare.com/cdn-cgi",
    "recaptcha", "hcaptcha", "imperva", "datadome", "px.ads",
]

_CRAWL_TIMEOUT = 15  # seconds per site


def _is_blocked_url(url: str) -> bool:
    url_lower = url.lower()
    return any(p in url_lower for p in _BLOCKED_PATTERNS)


async def crawl_website(url: str) -> dict:
    """Crawl a website and return clean markdown content + metadata."""
    if _is_blocked_url(url):
        return {"url": url, "content": "", "title": "", "links": [], "error": "Blocked URL pattern"}

    browser_config = BrowserConfig(headless=True, verbose=False)
    run_config = CrawlerRunConfig(
        cache_mode=CacheMode.BYPASS,
        page_timeout=_CRAWL_TIMEOUT * 1000,  # ms
    )

    try:
        async with AsyncWebCrawler(config=browser_config) as crawler:
            result = await asyncio.wait_for(
                crawler.arun(url=url, config=run_config),
                timeout=_CRAWL_TIMEOUT + 5,
            )

            if not result.success:
                return {"url": url, "content": "", "title": "", "links": [], "error": result.error_message}

            internal_links = [
                link["href"]
                for link in result.links.get("internal", [])
                if link.get("href")
            ][:10]

            return {
                "url": url,
                "content": result.markdown[:8000],
                "title": result.metadata.get("title", ""),
                "description": result.metadata.get("description", ""),
                "links": internal_links,
                "error": None,
            }

    except asyncio.TimeoutError:
        return {"url": url, "content": "", "title": "", "links": [], "error": "Crawl timed out"}
    except Exception as e:
        return {"url": url, "content": "", "title": "", "links": [], "error": str(e)[:200]}


async def crawl_multiple(urls: list[str]) -> list[dict]:
    """Crawl multiple URLs concurrently, skipping failures silently."""
    valid_urls = [u for u in urls if u and not _is_blocked_url(u)]
    if not valid_urls:
        return []

    tasks = [crawl_website(url) for url in valid_urls]
    results = await asyncio.gather(*tasks, return_exceptions=True)

    cleaned = []
    for r in results:
        if isinstance(r, Exception):
            cleaned.append({"url": "", "content": "", "error": str(r)[:200]})
        else:
            cleaned.append(r)
    return cleaned
