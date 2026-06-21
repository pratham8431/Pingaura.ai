"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function UrlInput() {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const router = useRouter();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    const trimmed = url.trim();
    if (!trimmed) {
      setError("Please enter a website URL");
      return;
    }

    const withProtocol = trimmed.startsWith("http") ? trimmed : `https://${trimmed}`;
    try {
      new URL(withProtocol);
    } catch {
      setError("Please enter a valid URL (e.g. stripe.com)");
      return;
    }

    router.push(`/analyze?url=${encodeURIComponent(trimmed)}`);
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-2xl mx-auto">
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
            <svg className="w-4 h-4 text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9" />
            </svg>
          </div>
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Enter your website URL (e.g. stripe.com)"
            className="w-full pl-10 pr-4 py-3.5 rounded-xl bg-gray-900/80 border border-gray-700 text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 focus:ring-1 focus:ring-orange-500 transition-all text-sm"
          />
        </div>
        <button
          type="submit"
          className="px-6 py-3.5 rounded-xl font-semibold text-sm text-white bg-orange-500 hover:bg-orange-400 transition-all shadow-lg shadow-orange-900/30 whitespace-nowrap"
        >
          Analyze Website
        </button>
      </div>
      {error && (
        <p className="mt-2 text-sm text-red-400 text-left">{error}</p>
      )}
    </form>
  );
}
