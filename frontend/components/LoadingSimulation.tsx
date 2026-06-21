"use client";

import { useEffect, useState } from "react";

const STEPS = [
  { label: "Crawling website", detail: "Fetching pages and content..." },
  { label: "Extracting entities", detail: "Identifying topics, keywords, and brand signals..." },
  { label: "Mapping competitors", detail: "Discovering who AI systems recommend instead..." },
  { label: "Simulating AI retrieval", detail: "Checking citation density across AI engines..." },
  { label: "Generating insights", detail: "Building your AI visibility report..." },
];

const STEP_DURATION = 3500; // ms per step

interface LoadingSimulationProps {
  onComplete: () => void;
}

export default function LoadingSimulation({ onComplete }: LoadingSimulationProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [completed, setCompleted] = useState<number[]>([]);

  useEffect(() => {
    if (currentStep >= STEPS.length) {
      const timeout = setTimeout(onComplete, 600);
      return () => clearTimeout(timeout);
    }

    const timer = setTimeout(() => {
      setCompleted((prev) => [...prev, currentStep]);
      setCurrentStep((s) => s + 1);
    }, STEP_DURATION);

    return () => clearTimeout(timer);
  }, [currentStep, onComplete]);

  const progress = Math.round((completed.length / STEPS.length) * 100);

  return (
    <div className="min-h-screen bg-[#080808] flex items-center justify-center px-4">
      <div className="w-full max-w-lg">
        <div className="text-center mb-10">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-orange-500/10 border border-orange-500/20 mb-4">
            <svg className="w-7 h-7 text-orange-400 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold text-white mb-1">Analyzing your website</h2>
          <p className="text-gray-400 text-sm">This takes about 20–30 seconds</p>
        </div>

        {/* Steps */}
        <div className="space-y-3 mb-8">
          {STEPS.map((step, i) => {
            const isDone = completed.includes(i);
            const isActive = currentStep === i;

            return (
              <div
                key={i}
                className={`flex items-start gap-4 p-4 rounded-xl border transition-all duration-500 ${
                  isDone
                    ? "border-green-500/20 bg-green-500/5"
                    : isActive
                    ? "border-orange-500/30 bg-orange-500/10"
                    : "border-gray-800 bg-gray-900/30 opacity-40"
                }`}
              >
                <div className="mt-0.5 flex-shrink-0">
                  {isDone ? (
                    <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center">
                      <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                  ) : isActive ? (
                    <div className="w-5 h-5 rounded-full border-2 border-orange-400 border-t-transparent animate-spin" />
                  ) : (
                    <div className="w-5 h-5 rounded-full border-2 border-gray-700" />
                  )}
                </div>
                <div>
                  <p className={`text-sm font-medium ${isDone ? "text-green-400" : isActive ? "text-white" : "text-gray-500"}`}>
                    {step.label}
                  </p>
                  {isActive && (
                    <p className="text-xs text-gray-400 mt-0.5">{step.detail}</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Progress bar */}
        <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-orange-500 to-amber-400 rounded-full transition-all duration-700"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p className="text-center text-xs text-gray-600 mt-2">{progress}% complete</p>
      </div>
    </div>
  );
}
