const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

export interface ScoreCard {
  visibility_score: number;
  citation_score: number;
  content_score: number;
  entity_score: number;
  ai_readiness_score: number;
}

export interface Competitor {
  name: string;
  url: string;
  visibility: number;
  citations: number;
  ai_mentions: number;
  strength: string;
}

export interface GapAnalysis {
  content_gap: string[];
  citation_gap: string[];
  entity_gap: string[];
  schema_gap: string[];
  prompt_coverage_gap: string[];
}

export interface Recommendation {
  priority: number;
  title: string;
  impact: string;
  description: string;
}

export interface AnalyzeResponse {
  company: string;
  url: string;
  industry: string;
  scores: ScoreCard;
  competitors: Competitor[];
  gap_analysis: GapAnalysis;
  root_cause: string;
  recommendations: Recommendation[];
  prompts_tested: number;
  prompts_mentioned: number;
  covered_prompts: string[];
  missed_prompts: string[];
  models_tested: string[];
  per_model_mentions: Record<string, number>;
  query_results: QueryResult[];
}

export interface ModelResult {
  model: string;
  response: string;
  mentioned: boolean;
  position: number | null;
  context: string;
  error: string | null;
}

export interface QueryResult {
  prompt: string;
  mentioned: boolean;
  position: number | null;
  models_mentioned: string[];
  models_tested: string[];
  competitors_mentioned: string[];
  model_results: ModelResult[];
}

export interface GeneratedFixes {
  faqs: { question: string; answer: string }[];
  schema_markup: Record<string, unknown>;
  blog_ideas: string[];
  comparison_page_template: string;
}

export async function analyzeWebsite(url: string): Promise<AnalyzeResponse> {
  const res = await fetch(`${API_URL}/analyze`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Analysis failed");
  }

  return res.json();
}

export async function generateFixes(
  url: string,
  industry: string,
  gap_analysis: GapAnalysis
): Promise<GeneratedFixes> {
  const res = await fetch(`${API_URL}/generate-fixes`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ url, industry, gap_analysis }),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "Fix generation failed");
  }

  return res.json();
}
