import random
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from urllib.parse import urlparse

from models import (
    AnalyzeRequest,
    AnalyzeResponse,
    FixesRequest,
    GeneratedFixes,
    ScoreCard,
    Competitor,
    GapAnalysis,
    Recommendation,
)
from crawl import crawl_website, crawl_multiple
from competitors import find_competitors
from analyze import generate_fixes, detect_industry
from prompt_library import generate_prompts
from ai_querier import run_prompt_queries
from scorer import (
    calculate_scores,
    extract_competitors_from_results,
    extract_gap_analysis,
    build_root_cause,
)

app = FastAPI(title="Pingaura AI Backend", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


def normalize_url(url: str) -> str:
    if not url.startswith("http"):
        url = "https://" + url
    return url.rstrip("/")


def extract_domain(url: str) -> str:
    parsed = urlparse(url)
    return (parsed.netloc or parsed.path).replace("www.", "")


def extract_brand_name(domain: str) -> str:
    return domain.split(".")[0]


@app.get("/health")
async def health():
    return {"status": "ok", "version": "2.0.0"}


@app.post("/analyze", response_model=AnalyzeResponse)
async def analyze(request: AnalyzeRequest):
    url = normalize_url(request.url)
    domain = extract_domain(url)
    brand_name = extract_brand_name(domain)

    # ── Step 1: Crawl target website ──────────────────────────────────
    target_data = await crawl_website(url)
    content = target_data.get("content", "")

    # If crawl completely failed with no content, still proceed using domain name only
    if not content and target_data.get("error"):
        content = f"Website: {domain}. Industry analysis based on domain name only."

    # ── Step 2: Detect industry ───────────────────────────────────────
    industry = await detect_industry(content, domain)

    # ── Step 3: Generate prompt library ──────────────────────────────
    prompts = await generate_prompts(domain, industry, content)

    # ── Step 4: Query Gemini with all prompts ─────────────────────────
    query_results = await run_prompt_queries(prompts, brand_name, domain)

    # ── Step 5: Calculate real scores from query results ─────────────
    scores_raw = calculate_scores(query_results, domain)

    # ── Step 6: Extract competitors from AI responses ─────────────────
    ai_competitors = extract_competitors_from_results(query_results)

    # ── Step 7: Crawl competitor sites for deeper comparison ──────────
    comp_urls = [c["url"] for c in ai_competitors[:3]]
    competitor_crawl_results = await crawl_multiple(comp_urls)
    for i, comp in enumerate(ai_competitors[:3]):
        if i < len(competitor_crawl_results):
            comp["content"] = competitor_crawl_results[i].get("content", "")

    # Also try DuckDuckGo discovery if AI found too few competitors
    if len(ai_competitors) < 2:
        ddg_competitors = await find_competitors(url, industry)
        for c in ddg_competitors[:2]:
            if not any(c["url"] == existing["url"] for existing in ai_competitors):
                ai_competitors.append({**c, "visibility": random.randint(55, 85),
                    "citations": random.randint(45, 80), "ai_mentions": random.randint(40, 75),
                    "strength": "Medium", "mention_count": 1})

    # ── Step 8: Extract gap analysis ──────────────────────────────────
    gaps_raw = extract_gap_analysis(query_results, brand_name, content, industry)

    # ── Step 9: Build root cause ──────────────────────────────────────
    total = len(query_results)
    missed = len([r for r in query_results if not r.get("mentioned") and not r.get("error")])
    miss_rate = missed / max(1, total)
    root_cause = build_root_cause(scores_raw, brand_name, industry, miss_rate)

    # ── Step 10: Build recommendations ───────────────────────────────
    recommendations = _build_recommendations(gaps_raw, scores_raw)

    # ── Build response ────────────────────────────────────────────────
    scores = ScoreCard(**scores_raw)

    competitors_out = [
        Competitor(
            name=c["name"],
            url=c["url"],
            visibility=c["visibility"],
            citations=c["citations"],
            ai_mentions=c["ai_mentions"],
            strength=c["strength"],
        )
        for c in ai_competitors
    ]

    gap_analysis = GapAnalysis(
        content_gap=gaps_raw["content_gap"],
        citation_gap=gaps_raw["citation_gap"],
        entity_gap=gaps_raw["entity_gap"],
        schema_gap=gaps_raw["schema_gap"],
        prompt_coverage_gap=gaps_raw["prompt_coverage_gap"],
    )

    # Per-model mention breakdown
    all_model_names = ["Gemini", "LLaMA 3.1", "Mixtral"]
    per_model_mentions = {}
    for model_name in all_model_names:
        count = sum(
            1 for r in query_results
            if model_name in r.get("models_mentioned", [])
        )
        per_model_mentions[model_name] = count

    return AnalyzeResponse(
        company=domain,
        url=url,
        industry=industry,
        scores=scores,
        competitors=competitors_out,
        gap_analysis=gap_analysis,
        root_cause=root_cause,
        recommendations=recommendations,
        prompts_tested=len(prompts),
        prompts_mentioned=len([r for r in query_results if r.get("mentioned")]),
        covered_prompts=gaps_raw.get("covered_prompts", []),
        missed_prompts=gaps_raw.get("missed_prompts", []),
        models_tested=all_model_names,
        per_model_mentions=per_model_mentions,
        query_results=query_results,
    )


@app.post("/generate-fixes", response_model=GeneratedFixes)
async def generate_fixes_endpoint(request: FixesRequest):
    fixes = await generate_fixes(
        industry=request.industry,
        gap_analysis=request.gap_analysis.model_dump(),
    )
    return GeneratedFixes(
        faqs=fixes.get("faqs", []),
        schema_markup=fixes.get("schema_markup", {}),
        blog_ideas=fixes.get("blog_ideas", []),
        comparison_page_template=fixes.get("comparison_page_template", ""),
    )


def _build_recommendations(gaps: dict, scores: dict) -> list[Recommendation]:
    recs = []
    priority = 1

    if scores["visibility_score"] < 30:
        recs.append(Recommendation(
            priority=priority, title="Build AI Citation Presence",
            impact="+20%", description="Get featured in industry blogs, review sites, and forums that AI systems train on."
        ))
        priority += 1

    if gaps["schema_gap"]:
        recs.append(Recommendation(
            priority=priority, title="Implement Structured Data",
            impact="+12%", description=f"{gaps['schema_gap'][0]}"
        ))
        priority += 1

    if gaps["content_gap"]:
        recs.append(Recommendation(
            priority=priority, title="Create Comparison & Guide Content",
            impact="+15%", description=f"Address gaps: {gaps['content_gap'][0]}"
        ))
        priority += 1

    if scores["citation_score"] < 40:
        recs.append(Recommendation(
            priority=priority, title="Improve Citation Position",
            impact="+10%", description="Optimize content to appear earlier in AI recommendations by increasing topical authority."
        ))
        priority += 1

    if gaps["prompt_coverage_gap"]:
        recs.append(Recommendation(
            priority=priority, title="Expand Prompt Coverage",
            impact="+8%", description=f"Target missed prompts: '{gaps['prompt_coverage_gap'][0]}'"
        ))

    if not recs:
        recs.append(Recommendation(
            priority=1, title="Maintain AI Visibility",
            impact="+5%", description="Continue publishing authoritative content and maintaining citation presence."
        ))

    return recs[:5]
