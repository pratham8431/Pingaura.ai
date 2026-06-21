"use client";

import { useState } from "react";
import {
  RadarChart, Radar, PolarGrid, PolarAngleAxis, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, Tooltip, Cell,
} from "recharts";
import type { AnalyzeResponse } from "@/lib/api";
import GenerateFixes from "./GenerateFixes";
import PromptResultsTable from "./PromptResultsTable";

interface Props {
  data: AnalyzeResponse;
}

const SCORE_COLOR = (val: number) =>
  val >= 70 ? "#22c55e" : val >= 50 ? "#f59e0b" : "#ef4444";

function ScoreCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5 flex flex-col gap-2">
      <p className="text-xs text-gray-400 uppercase tracking-wide">{label}</p>
      <p className="text-4xl font-bold" style={{ color: SCORE_COLOR(value) }}>
        {value}
      </p>
      <div className="w-full h-1 bg-gray-800 rounded-full">
        <div
          className="h-full rounded-full transition-all"
          style={{ width: `${value}%`, backgroundColor: SCORE_COLOR(value) }}
        />
      </div>
    </div>
  );
}

const GAP_TABS = ["content", "citation", "entity", "schema", "prompt"] as const;
type GapTab = typeof GAP_TABS[number];

export default function Dashboard({ data }: Props) {
  const [activeTab, setActiveTab] = useState<GapTab>("content");
  const [showFixes, setShowFixes] = useState(false);

  const { scores, competitors, gap_analysis, root_cause, recommendations } = data;

  const radarData = competitors.map((c) => ({
    subject: c.name.split(" ")[0],
    visibility: c.visibility,
    citations: c.citations,
    ai_mentions: c.ai_mentions,
  }));

  const barData = [
    { name: "Visibility", value: scores.visibility_score },
    { name: "Citation", value: scores.citation_score },
    { name: "Content", value: scores.content_score },
    { name: "Entity", value: scores.entity_score },
    { name: "AI Ready", value: scores.ai_readiness_score },
  ];

  const gapMap: Record<GapTab, string[]> = {
    content: gap_analysis.content_gap,
    citation: gap_analysis.citation_gap,
    entity: gap_analysis.entity_gap,
    schema: gap_analysis.schema_gap,
    prompt: gap_analysis.prompt_coverage_gap,
  };

  return (
    <div className="min-h-screen bg-[#080808] text-white px-4 py-10">
      <div className="max-w-6xl mx-auto space-y-8">

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">AI Visibility Report</h1>
            <p className="text-sm text-gray-400 mt-1">
              <span className="text-orange-400">{data.company}</span> · {data.industry}
            </p>
          </div>
          <button
            onClick={() => setShowFixes(true)}
            className="px-5 py-2.5 rounded-xl font-semibold text-sm bg-orange-500 hover:bg-orange-400 transition-all text-white"
          >
            Generate AI Fixes
          </button>
        </div>

        {/* Score Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <ScoreCard label="AI Visibility" value={scores.visibility_score} />
          <ScoreCard label="Citation" value={scores.citation_score} />
          <ScoreCard label="Content" value={scores.content_score} />
          <ScoreCard label="Entity" value={scores.entity_score} />
          <ScoreCard label="AI Readiness" value={scores.ai_readiness_score} />
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5">
            <h2 className="text-sm font-semibold text-gray-300 mb-4">Your Score Breakdown</h2>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={barData}>
                <XAxis dataKey="name" tick={{ fill: "#6b7280", fontSize: 11 }} />
                <YAxis domain={[0, 100]} tick={{ fill: "#6b7280", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{ background: "#111827", border: "1px solid #1f2937", borderRadius: 8 }}
                  labelStyle={{ color: "#9ca3af" }}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {barData.map((entry, i) => (
                    <Cell key={i} fill={SCORE_COLOR(entry.value)} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5">
            <h2 className="text-sm font-semibold text-gray-300 mb-4">Competitor Comparison</h2>
            <ResponsiveContainer width="100%" height={220}>
              <RadarChart data={radarData}>
                <PolarGrid stroke="#1f2937" />
                <PolarAngleAxis dataKey="subject" tick={{ fill: "#6b7280", fontSize: 11 }} />
                <Radar name="Visibility" dataKey="visibility" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.2} />
                <Radar name="Citations" dataKey="citations" stroke="#a855f7" fill="#a855f7" fillOpacity={0.2} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Competitor Table */}
        <div className="rounded-xl border border-gray-800 bg-gray-900/60 overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-800">
            <h2 className="text-sm font-semibold text-gray-300">Competitor Analysis</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs text-gray-500 uppercase tracking-wide border-b border-gray-800">
                  <th className="px-5 py-3 text-left">Company</th>
                  <th className="px-5 py-3 text-right">Visibility</th>
                  <th className="px-5 py-3 text-right">Citations</th>
                  <th className="px-5 py-3 text-right">AI Mentions</th>
                  <th className="px-5 py-3 text-right">Strength</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {/* Target row */}
                <tr className="bg-orange-500/5">
                  <td className="px-5 py-3 font-medium text-orange-400">{data.company} (You)</td>
                  <td className="px-5 py-3 text-right" style={{ color: SCORE_COLOR(scores.visibility_score) }}>{scores.visibility_score}</td>
                  <td className="px-5 py-3 text-right" style={{ color: SCORE_COLOR(scores.citation_score) }}>{scores.citation_score}</td>
                  <td className="px-5 py-3 text-right" style={{ color: SCORE_COLOR(scores.entity_score) }}>{scores.entity_score}</td>
                  <td className="px-5 py-3 text-right text-gray-400">—</td>
                </tr>
                {competitors.map((c, i) => (
                  <tr key={i} className="hover:bg-gray-800/30 transition-colors">
                    <td className="px-5 py-3 font-medium text-gray-200">{c.name}</td>
                    <td className="px-5 py-3 text-right" style={{ color: SCORE_COLOR(c.visibility) }}>{c.visibility}</td>
                    <td className="px-5 py-3 text-right" style={{ color: SCORE_COLOR(c.citations) }}>{c.citations}</td>
                    <td className="px-5 py-3 text-right" style={{ color: SCORE_COLOR(c.ai_mentions) }}>{c.ai_mentions}</td>
                    <td className="px-5 py-3 text-right">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        c.strength === "High" ? "bg-red-500/10 text-red-400" : "bg-yellow-500/10 text-yellow-400"
                      }`}>{c.strength}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Gap Analysis */}
        <div className="rounded-xl border border-gray-800 bg-gray-900/60">
          <div className="px-5 py-4 border-b border-gray-800 flex gap-2 flex-wrap">
            {GAP_TABS.map((tab) => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${
                  activeTab === tab
                    ? "bg-orange-500/20 text-orange-400 border border-orange-500/30"
                    : "text-gray-500 hover:text-gray-300"
                }`}
              >
                {tab} Gap
              </button>
            ))}
          </div>
          <div className="p-5">
            <ul className="space-y-2">
              {(gapMap[activeTab] || []).map((item, i) => (
                <li key={i} className="flex items-start gap-3 text-sm text-gray-300">
                  <span className="mt-1 w-1.5 h-1.5 rounded-full bg-red-400 flex-shrink-0" />
                  {item}
                </li>
              ))}
              {(gapMap[activeTab] || []).length === 0 && (
                <p className="text-sm text-gray-500">No gaps identified in this category.</p>
              )}
            </ul>
          </div>
        </div>

        {/* Prompt Results Table — real evidence */}
        {data.query_results?.length > 0 && (
          <PromptResultsTable
            results={data.query_results}
            brandName={data.company}
          />
        )}

        {/* Per-model breakdown */}
        {data.models_tested?.length > 0 && (
          <div className="rounded-xl border border-gray-800 bg-gray-900/60 p-5">
            <h2 className="text-sm font-semibold text-gray-300 mb-4">Visibility by AI Model</h2>
            <div className="grid grid-cols-3 gap-3">
              {data.models_tested.map((model) => {
                const mentions = data.per_model_mentions?.[model] ?? 0;
                const pct = data.prompts_tested > 0 ? Math.round((mentions / data.prompts_tested) * 100) : 0;
                return (
                  <div key={model} className="rounded-xl bg-gray-800/50 border border-gray-700 p-4 text-center">
                    <p className="text-xs text-gray-400 mb-1">{model}</p>
                    <p className="text-2xl font-bold" style={{ color: SCORE_COLOR(pct) }}>{pct}%</p>
                    <p className="text-xs text-gray-500 mt-1">{mentions}/{data.prompts_tested} prompts</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Prompt Coverage — real data */}
        {(data.prompts_tested > 0) && (
          <div className="rounded-xl border border-gray-800 bg-gray-900/60 overflow-hidden">
            <div className="px-5 py-4 border-b border-gray-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-gray-300">AI Prompt Coverage</h2>
              <span className="text-xs text-gray-500">
                {data.prompts_mentioned} / {data.prompts_tested} prompts
              </span>
            </div>
            <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-xs text-green-400 font-medium mb-2">✓ Appearing in these prompts</p>
                <ul className="space-y-1.5">
                  {data.covered_prompts.slice(0, 5).map((p, i) => (
                    <li key={i} className="text-xs text-gray-300 bg-green-500/5 border border-green-500/10 rounded-lg px-3 py-1.5">
                      "{p}"
                    </li>
                  ))}
                  {data.covered_prompts.length === 0 && (
                    <li className="text-xs text-gray-500">No prompts covered yet</li>
                  )}
                </ul>
              </div>
              <div>
                <p className="text-xs text-red-400 font-medium mb-2">✗ Missing from these prompts</p>
                <ul className="space-y-1.5">
                  {data.missed_prompts.slice(0, 5).map((p, i) => (
                    <li key={i} className="text-xs text-gray-300 bg-red-500/5 border border-red-500/10 rounded-lg px-3 py-1.5">
                      "{p}"
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* Root Cause */}
        <div className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-5">
          <h2 className="text-sm font-semibold text-orange-400 mb-2">Root Cause Analysis</h2>
          <p className="text-sm text-gray-300 leading-relaxed">{root_cause}</p>
        </div>

        {/* Recommendations */}
        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-gray-300">Recommended Actions</h2>
          {recommendations.map((r, i) => (
            <div key={i} className="flex items-start gap-4 p-4 rounded-xl border border-gray-800 bg-gray-900/60">
              <span className="flex-shrink-0 w-7 h-7 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-bold flex items-center justify-center">
                {r.priority}
              </span>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <p className="text-sm font-medium text-white">{r.title}</p>
                  <span className="text-xs text-green-400 font-medium">{r.impact}</span>
                </div>
                <p className="text-xs text-gray-400">{r.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {showFixes && (
        <GenerateFixes data={data} onClose={() => setShowFixes(false)} />
      )}
    </div>
  );
}
