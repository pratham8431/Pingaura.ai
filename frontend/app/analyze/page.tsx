"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import LoadingSimulation from "@/components/LoadingSimulation";
import Dashboard from "@/components/Dashboard";
import { analyzeWebsite, type AnalyzeResponse } from "@/lib/api";

type State = "loading" | "done" | "error";

export default function AnalyzePage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const url = searchParams.get("url") || "";

  const [state, setState] = useState<State>("loading");
  const [data, setData] = useState<AnalyzeResponse | null>(null);
  const [error, setError] = useState("");
  const [animationDone, setAnimationDone] = useState(false);
  const [fetchDone, setFetchDone] = useState(false);
  const [fetchResult, setFetchResult] = useState<AnalyzeResponse | null>(null);
  const [fetchError, setFetchError] = useState("");

  // Redirect if no URL
  useEffect(() => {
    if (!url) router.replace("/");
  }, [url, router]);

  // Start fetching immediately in background
  useEffect(() => {
    if (!url) return;
    analyzeWebsite(url)
      .then((result) => {
        setFetchResult(result);
        setFetchDone(true);
      })
      .catch((e: unknown) => {
        setFetchError(e instanceof Error ? e.message : "Analysis failed");
        setFetchDone(true);
      });
  }, [url]);

  // Transition to done/error only when BOTH animation and fetch are complete
  const handleAnimationComplete = useCallback(() => {
    setAnimationDone(true);
  }, []);

  useEffect(() => {
    if (!animationDone || !fetchDone) return;
    if (fetchError) {
      setError(fetchError);
      setState("error");
    } else if (fetchResult) {
      setData(fetchResult);
      setState("done");
    }
  }, [animationDone, fetchDone, fetchResult, fetchError]);

  if (!url) return null;

  if (state === "loading") {
    return <LoadingSimulation onComplete={handleAnimationComplete} />;
  }

  if (state === "error") {
    return (
      <div className="min-h-screen bg-[#050810] flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <div className="w-12 h-12 rounded-full bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-4">
            <svg className="w-6 h-6 text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </div>
          <h2 className="text-xl font-bold text-white mb-2">Analysis Failed</h2>
          <p className="text-sm text-gray-400 mb-6">{error}</p>
          <button
            onClick={() => router.push("/")}
            className="px-5 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-blue-600 to-purple-600 text-white"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return data ? <Dashboard data={data} /> : null;
}
