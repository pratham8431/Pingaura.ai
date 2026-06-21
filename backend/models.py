from pydantic import BaseModel
from typing import List, Optional


class AnalyzeRequest(BaseModel):
    url: str


class ScoreCard(BaseModel):
    visibility_score: int
    citation_score: int
    content_score: int
    entity_score: int
    ai_readiness_score: int


class Competitor(BaseModel):
    name: str
    url: str
    visibility: int
    citations: int
    ai_mentions: int
    strength: str


class GapAnalysis(BaseModel):
    content_gap: List[str]
    citation_gap: List[str]
    entity_gap: List[str]
    schema_gap: List[str]
    prompt_coverage_gap: List[str]


class Recommendation(BaseModel):
    priority: int
    title: str
    impact: str
    description: str


class AnalyzeResponse(BaseModel):
    company: str
    url: str
    industry: str
    scores: ScoreCard
    competitors: List[Competitor]
    gap_analysis: GapAnalysis
    root_cause: str
    recommendations: List[Recommendation]
    prompts_tested: int = 0
    prompts_mentioned: int = 0
    covered_prompts: List[str] = []
    missed_prompts: List[str] = []
    models_tested: List[str] = []
    per_model_mentions: dict = {}
    query_results: List[dict] = []


class FixesRequest(BaseModel):
    url: str
    industry: str
    gap_analysis: GapAnalysis


class GeneratedFixes(BaseModel):
    faqs: List[dict]
    schema_markup: dict
    blog_ideas: List[str]
    comparison_page_template: str
