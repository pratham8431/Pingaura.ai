from collections import Counter


def calculate_scores(query_results: list[dict], target_domain: str) -> dict:
    """
    Calculate real visibility scores from multi-model query results.
    Brand is scored across Gemini + LLaMA + Mixtral combined.
    """
    if not query_results:
        return _empty_scores()

    successful = [r for r in query_results if not r.get("error")]
    mentioned = [r for r in successful if r.get("mentioned")]

    if not successful:
        return _empty_scores()

    # --- Visibility Score ---
    # % of prompts where ANY model mentioned the brand
    presence_rate = len(mentioned) / len(successful)
    visibility_score = round(presence_rate * 100)

    # --- Citation Score ---
    # Based on best position across all models + how many models agree
    positions = [r["position"] for r in mentioned if r.get("position")]
    models_mentioned_counts = [len(r.get("models_mentioned", [])) for r in mentioned]
    avg_models = sum(models_mentioned_counts) / max(1, len(mentioned))

    if positions:
        avg_position = sum(positions) / len(positions)
        position_score = max(20, round(100 - (avg_position - 1) * 8))
        # Bonus if multiple models agree
        consensus_bonus = round((avg_models - 1) * 10)
        citation_score = min(100, position_score + consensus_bonus)
    else:
        citation_score = 0

    # --- Content Score ---
    total_categories = max(1, len(successful) // 3)
    covered = min(len(mentioned), total_categories)
    content_score = round((covered / total_categories) * 100)

    # --- Entity Score ---
    with_competitors = [r for r in mentioned if r.get("competitors_mentioned")]
    entity_rate = len(with_competitors) / max(1, len(mentioned))
    entity_score = round(entity_rate * 100)

    # --- AI Readiness Score ---
    ai_readiness_score = round(
        visibility_score * 0.35
        + citation_score * 0.25
        + content_score * 0.20
        + entity_score * 0.20
    )

    return {
        "visibility_score": min(100, visibility_score),
        "citation_score": min(100, citation_score),
        "content_score": min(100, content_score),
        "entity_score": min(100, entity_score),
        "ai_readiness_score": min(100, ai_readiness_score),
    }


def extract_competitors_from_results(query_results: list[dict]) -> list[dict]:
    """
    Aggregate competitor mentions across all query results into ranked list.
    """
    counter = Counter()
    comp_positions: dict[str, list[int]] = {}

    for result in query_results:
        for i, comp in enumerate(result.get("competitors_mentioned", [])):
            comp_lower = comp.lower()
            counter[comp_lower] += 1
            if comp_lower not in comp_positions:
                comp_positions[comp_lower] = []
            comp_positions[comp_lower].append(i + 1)

    competitors = []
    for name, count in counter.most_common(5):
        positions = comp_positions[name]
        avg_pos = sum(positions) / len(positions)
        visibility = min(95, round((count / max(1, len(query_results))) * 100 + 30))
        citations = min(95, round(visibility * 0.85))
        ai_mentions = min(95, round(visibility * 0.78))

        competitors.append({
            "name": name.title(),
            "url": f"https://{name.lower().replace(' ', '')}.com",
            "visibility": visibility,
            "citations": citations,
            "ai_mentions": ai_mentions,
            "strength": "High" if avg_pos <= 2 else "Medium",
            "mention_count": count,
        })

    return competitors


def extract_gap_analysis(
    query_results: list[dict],
    brand_name: str,
    website_content: str,
    industry: str,
) -> dict:
    """
    Find prompts where competitors appear but brand does NOT — these are the gaps.
    """
    # Prompts where brand was NOT mentioned
    missed_prompts = [
        r["prompt"] for r in query_results
        if not r.get("mentioned") and not r.get("error")
    ]

    # Prompts where brand WAS mentioned
    covered_prompts = [
        r["prompt"] for r in query_results
        if r.get("mentioned")
    ]

    # Categorize missed prompts
    content_gap = []
    prompt_coverage_gap = []

    for prompt in missed_prompts[:10]:
        prompt_lower = prompt.lower()
        if any(w in prompt_lower for w in ["vs", "alternative", "compare", "comparison"]):
            content_gap.append(f"Missing comparison content for: '{prompt}'")
        elif any(w in prompt_lower for w in ["how", "what", "why", "guide", "best way"]):
            content_gap.append(f"Missing educational content for: '{prompt}'")
        else:
            prompt_coverage_gap.append(f"Not appearing for: '{prompt}'")

    # Schema gaps from website content analysis
    schema_gap = []
    content_lower = website_content.lower()
    if "faq" not in content_lower and "frequently asked" not in content_lower:
        schema_gap.append("FAQ Schema missing — competitors using it gain AI citations")
    if '"@type"' not in content_lower and "schema.org" not in content_lower:
        schema_gap.append("Organization/Product Schema not detected")
    if "review" not in content_lower and "testimonial" not in content_lower:
        schema_gap.append("Review Schema missing — AI systems prefer brands with social proof markup")

    # Citation gap — based on how many prompts missed
    miss_rate = len(missed_prompts) / max(1, len(query_results))
    citation_gap = []
    if miss_rate > 0.7:
        citation_gap.append("Brand has very low presence in AI-generated recommendations")
        citation_gap.append("Competitors dominate AI responses — higher citation density elsewhere")
    elif miss_rate > 0.4:
        citation_gap.append("Brand appears in some AI responses but not consistently")
        citation_gap.append("Needs more authoritative backlinks and press mentions")
    else:
        citation_gap.append("Good AI presence but citation quality can improve")

    # Entity gap
    all_competitors = []
    for r in query_results:
        all_competitors.extend(r.get("competitors_mentioned", []))
    top_competitors = [c for c, _ in Counter(all_competitors).most_common(3)]

    entity_gap = [
        f"Competitors ({', '.join(top_competitors[:2]) or 'others'}) have broader topical coverage",
        f"Missing entity associations in {industry} knowledge graph",
    ]

    return {
        "content_gap": content_gap[:5] or [f"Missing comparison and guide content for {industry}"],
        "citation_gap": citation_gap[:4],
        "entity_gap": entity_gap[:4],
        "schema_gap": schema_gap[:4] or ["Structured data coverage needs improvement"],
        "prompt_coverage_gap": prompt_coverage_gap[:5] or [f"Low coverage for key {industry} prompts"],
        "covered_prompts": covered_prompts[:5],
        "missed_prompts": missed_prompts[:10],
    }


def build_root_cause(scores: dict, brand_name: str, industry: str, miss_rate: float) -> str:
    visibility = scores["visibility_score"]

    if visibility < 20:
        return (
            f"{brand_name} is largely invisible to AI systems in the {industry} space. "
            f"It appears in fewer than 1 in 5 relevant AI responses, suggesting extremely low "
            f"citation density, missing structured data, and weak topical authority compared to competitors."
        )
    elif visibility < 50:
        return (
            f"{brand_name} has limited AI visibility in {industry}. "
            f"Competitors dominate most AI-generated recommendations due to stronger content depth, "
            f"higher citation presence, and broader entity coverage across industry topics."
        )
    else:
        return (
            f"{brand_name} has moderate AI visibility in {industry}. "
            f"While present in some AI responses, improving structured data, "
            f"comparison content, and citation authority would push visibility significantly higher."
        )


def _empty_scores() -> dict:
    return {
        "visibility_score": 0,
        "citation_score": 0,
        "content_score": 0,
        "entity_score": 0,
        "ai_readiness_score": 0,
    }
