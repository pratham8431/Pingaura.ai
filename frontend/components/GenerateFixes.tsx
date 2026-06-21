"use client";

import { useState } from "react";
import { generateFixes, type AnalyzeResponse, type GeneratedFixes } from "@/lib/api";

interface Props {
  data: AnalyzeResponse;
  onClose: () => void;
}

export default function GenerateFixes({ data, onClose }: Props) {
  const [loading, setLoading] = useState(false);
  const [fixes, setFixes] = useState<GeneratedFixes | null>(null);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"faqs" | "schema" | "blog" | "page">("faqs");

  const handleGenerate = async () => {
    setLoading(true);
    setError("");
    try {
      const result = await generateFixes(data.url, data.industry, data.gap_analysis);
      setFixes(result);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Generation failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl bg-[#0d1117] border border-gray-800 rounded-2xl shadow-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
          <h2 className="text-lg font-semibold text-white">Generate AI Fixes</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-white transition-colors">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          {!fixes && !loading && (
            <div className="text-center py-8">
              <p className="text-gray-400 text-sm mb-6">
                Generate tailored content fixes, schema markup, blog ideas, and page templates
                based on your gap analysis.
              </p>
              <button
                onClick={handleGenerate}
                className="px-6 py-3 rounded-xl font-semibold text-sm bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-500 hover:to-purple-500 transition-all"
              >
                Generate AI Fixes
              </button>
              {error && <p className="mt-4 text-sm text-red-400">{error}</p>}
            </div>
          )}

          {loading && (
            <div className="text-center py-12">
              <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
              <p className="text-gray-400 text-sm">Ollama is generating your fixes...</p>
            </div>
          )}

          {fixes && (
            <div className="space-y-4">
              {/* Tabs */}
              <div className="flex gap-2 flex-wrap">
                {(["faqs", "schema", "blog", "page"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-all ${
                      activeTab === tab
                        ? "bg-blue-500/20 text-blue-400 border border-blue-500/30"
                        : "text-gray-500 hover:text-gray-300"
                    }`}
                  >
                    {tab === "faqs" ? "FAQ Content" : tab === "schema" ? "Schema Markup" : tab === "blog" ? "Blog Ideas" : "Page Template"}
                  </button>
                ))}
              </div>

              {activeTab === "faqs" && (
                <div className="space-y-3">
                  {fixes.faqs.map((faq, i) => (
                    <div key={i} className="p-4 rounded-xl bg-gray-900/60 border border-gray-800">
                      <p className="text-sm font-medium text-white mb-1">{faq.question}</p>
                      <p className="text-xs text-gray-400 leading-relaxed">{faq.answer}</p>
                    </div>
                  ))}
                </div>
              )}

              {activeTab === "schema" && (
                <pre className="text-xs text-green-400 bg-gray-950 rounded-xl p-4 overflow-x-auto border border-gray-800">
                  {JSON.stringify(fixes.schema_markup, null, 2)}
                </pre>
              )}

              {activeTab === "blog" && (
                <ul className="space-y-2">
                  {fixes.blog_ideas.map((idea, i) => (
                    <li key={i} className="flex items-start gap-3 text-sm text-gray-300 p-3 rounded-xl bg-gray-900/60 border border-gray-800">
                      <span className="text-blue-400 font-bold">{i + 1}.</span>
                      {idea}
                    </li>
                  ))}
                </ul>
              )}

              {activeTab === "page" && (
                <pre className="text-xs text-gray-300 bg-gray-950 rounded-xl p-4 overflow-x-auto border border-gray-800 whitespace-pre-wrap">
                  {fixes.comparison_page_template}
                </pre>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
