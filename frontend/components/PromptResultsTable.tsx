"use client";

import { useState } from "react";
import type { QueryResult } from "@/lib/api";

interface Props {
  results: QueryResult[];
  brandName: string;
}

const MODEL_COLORS: Record<string, string> = {
  "Gemini":    "text-blue-400 bg-blue-500/10 border-blue-500/20",
  "LLaMA 3.1": "text-purple-400 bg-purple-500/10 border-purple-500/20",
  "Mixtral":   "text-green-400 bg-green-500/10 border-green-500/20",
};

function ResponseModal({ result, onClose }: { result: QueryResult; onClose: () => void }) {
  const [activeModel, setActiveModel] = useState(result.model_results[0]?.model || "");

  const activeResult = result.model_results.find(r => r.model === activeModel);

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={onClose}>
      <div className="w-full max-w-2xl bg-[#111] border border-gray-800 rounded-2xl shadow-2xl max-h-[80vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="flex items-start justify-between px-5 py-4 border-b border-gray-800">
          <div>
            <p className="text-xs text-gray-500 mb-1">Prompt tested</p>
            <p className="text-sm font-medium text-white">"{result.prompt}"</p>
          </div>
          <button onClick={onClose} className="text-gray-600 hover:text-white ml-4 flex-shrink-0">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Model tabs */}
        <div className="flex gap-2 px-5 pt-4">
          {result.model_results.map(mr => (
            <button
              key={mr.model}
              onClick={() => setActiveModel(mr.model)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                activeModel === mr.model
                  ? MODEL_COLORS[mr.model] || "text-orange-400 bg-orange-500/10 border-orange-500/20"
                  : "text-gray-500 border-gray-800 hover:text-gray-300"
              }`}
            >
              {mr.model}
              {mr.mentioned
                ? <span className="ml-1.5 text-green-400">✓</span>
                : <span className="ml-1.5 text-red-400">✗</span>}
            </button>
          ))}
        </div>

        {/* Response */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeResult && (
            <>
              <div className="flex items-center gap-3 mb-3">
                <span className={`px-2 py-0.5 rounded-full text-xs font-medium border ${
                  activeResult.mentioned
                    ? "text-green-400 bg-green-500/10 border-green-500/20"
                    : "text-red-400 bg-red-500/10 border-red-500/20"
                }`}>
                  {activeResult.mentioned ? `✓ Brand mentioned at position #${activeResult.position ?? "?"}` : "✗ Brand not mentioned"}
                </span>
              </div>

              {activeResult.context && (
                <div className="mb-3 px-3 py-2 rounded-lg bg-orange-500/5 border border-orange-500/20 text-xs text-orange-300 italic">
                  "{activeResult.context}"
                </div>
              )}

              <div className="text-xs text-gray-400 leading-relaxed whitespace-pre-wrap bg-gray-900/60 rounded-xl p-4 border border-gray-800">
                {activeResult.error
                  ? <span className="text-red-400">Error: {activeResult.error}</span>
                  : activeResult.response || "No response captured"}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function PromptResultsTable({ results, brandName }: Props) {
  const [selectedResult, setSelectedResult] = useState<QueryResult | null>(null);
  const [filter, setFilter] = useState<"all" | "mentioned" | "missing">("all");

  const filtered = results.filter(r => {
    if (filter === "mentioned") return r.mentioned;
    if (filter === "missing") return !r.mentioned;
    return true;
  });

  const allModels = results[0]?.model_results.map(m => m.model) || [];

  return (
    <>
      <div className="rounded-xl border border-gray-800 bg-gray-900/60 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-semibold text-gray-300">Prompt Test Results</h2>
            <p className="text-xs text-gray-500 mt-0.5">
              Real AI responses — click any row to see the full response
            </p>
          </div>
          <div className="flex gap-2">
            {(["all", "mentioned", "missing"] as const).map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-lg text-xs font-medium capitalize transition-all ${
                  filter === f
                    ? "bg-orange-500/20 text-orange-400 border border-orange-500/30"
                    : "text-gray-500 hover:text-gray-300 border border-transparent"
                }`}
              >
                {f === "all" ? `All (${results.length})` : f === "mentioned" ? `✓ Found (${results.filter(r => r.mentioned).length})` : `✗ Missing (${results.filter(r => !r.mentioned).length})`}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-xs text-gray-500 uppercase tracking-wide border-b border-gray-800">
                <th className="px-5 py-3 text-left">Prompt</th>
                {allModels.map(m => (
                  <th key={m} className="px-4 py-3 text-center whitespace-nowrap">{m}</th>
                ))}
                <th className="px-4 py-3 text-left">Top Competitors</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800/60">
              {filtered.map((result, i) => (
                <tr
                  key={i}
                  onClick={() => setSelectedResult(result)}
                  className="hover:bg-gray-800/40 cursor-pointer transition-colors group"
                >
                  <td className="px-5 py-3 max-w-xs">
                    <p className="text-xs text-gray-300 leading-relaxed group-hover:text-white transition-colors line-clamp-2">
                      "{result.prompt}"
                    </p>
                  </td>
                  {allModels.map(model => {
                    const mr = result.model_results.find(r => r.model === model);
                    return (
                      <td key={model} className="px-4 py-3 text-center">
                        {!mr || mr.error ? (
                          <span className="text-gray-600 text-xs">—</span>
                        ) : mr.mentioned ? (
                          <div className="flex flex-col items-center gap-0.5">
                            <span className="text-green-400 text-base">✓</span>
                            {mr.position && (
                              <span className="text-xs text-gray-500">#{mr.position}</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-red-400/60 text-base">✗</span>
                        )}
                      </td>
                    );
                  })}
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {result.competitors_mentioned.slice(0, 3).map((c, ci) => (
                        <span key={ci} className="text-xs text-gray-500 bg-gray-800 px-1.5 py-0.5 rounded">
                          {c}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedResult && (
        <ResponseModal result={selectedResult} onClose={() => setSelectedResult(null)} />
      )}
    </>
  );
}
