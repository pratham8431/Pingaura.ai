"use client";

import { useEffect, useRef } from "react";
import UrlInput from "./UrlInput";

// Animated network canvas background
function NetworkCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationId: number;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    // Nodes
    const NODE_COUNT = 60;
    const nodes = Array.from({ length: NODE_COUNT }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      r: Math.random() * 2 + 1,
      pulse: Math.random() * Math.PI * 2,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      // Update positions
      for (const n of nodes) {
        n.x += n.vx;
        n.y += n.vy;
        n.pulse += 0.02;
        if (n.x < 0 || n.x > canvas.width) n.vx *= -1;
        if (n.y < 0 || n.y > canvas.height) n.vy *= -1;
      }

      // Draw connections
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[i].x - nodes[j].x;
          const dy = nodes[i].y - nodes[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 150) {
            const alpha = (1 - dist / 150) * 0.25;
            ctx.beginPath();
            ctx.strokeStyle = `rgba(251, 146, 60, ${alpha})`;
            ctx.lineWidth = 0.6;
            ctx.moveTo(nodes[i].x, nodes[i].y);
            ctx.lineTo(nodes[j].x, nodes[j].y);
            ctx.stroke();
          }
        }
      }

      // Draw nodes
      for (const n of nodes) {
        const glow = Math.sin(n.pulse) * 0.3 + 0.7;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * glow, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(251, 146, 60, ${glow * 0.8})`;
        ctx.fill();

        // Outer glow
        const grad = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r * 6);
        grad.addColorStop(0, `rgba(251, 146, 60, ${glow * 0.15})`);
        grad.addColorStop(1, "rgba(251, 146, 60, 0)");
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * 6, 0, Math.PI * 2);
        ctx.fillStyle = grad;
        ctx.fill();
      }

      animationId = requestAnimationFrame(draw);
    };

    draw();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener("resize", resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full opacity-60"
    />
  );
}

export default function HeroSection() {
  return (
    <div className="min-h-screen bg-[#080808] text-white flex flex-col overflow-hidden">

      {/* Announcement banner */}
      <div className="relative z-20 bg-[#1a0f00] border-b border-orange-900/40 px-4 py-2.5 flex items-center justify-center gap-3">
        <span className="text-xs text-orange-200/80">
          Now querying <strong>Gemini, LLaMA & Mixtral</strong> simultaneously for real AI visibility scores.
        </span>
        <button className="text-xs text-orange-400 font-medium hover:text-orange-300 transition-colors whitespace-nowrap">
          See how it works →
        </button>
      </div>

      {/* Nav */}
      <nav className="relative z-20 flex items-center justify-between px-8 py-4 border-b border-white/5">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-orange-500 rounded-lg flex items-center justify-center">
            <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span className="font-bold text-lg tracking-tight">
            Ping<span className="text-orange-400">aura</span><span className="text-gray-500">.ai</span>
          </span>
        </div>

        <div className="hidden md:flex items-center gap-8 text-sm text-gray-400">
          <a href="#" className="hover:text-white transition-colors">Home</a>
          <a href="#" className="hover:text-white transition-colors flex items-center gap-1">
            Solutions
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </a>
          <a href="#" className="hover:text-white transition-colors">Pricing</a>
          <a href="#" className="hover:text-white transition-colors">Blog</a>
        </div>

        <button className="px-4 py-2 rounded-lg bg-orange-500 hover:bg-orange-400 transition-colors text-sm font-semibold text-white">
          Get Started
        </button>
      </nav>

      {/* Hero */}
      <section className="relative flex-1 flex flex-col items-center justify-center px-4 py-20">
        {/* Network animation */}
        <NetworkCanvas />

        {/* Radial glow */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-orange-600/8 rounded-full blur-3xl" />
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[400px] h-[300px] bg-amber-500/6 rounded-full blur-3xl" />
        </div>

        {/* Content */}
        <div className="relative z-10 text-center max-w-4xl mx-auto">

          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-400 text-xs font-semibold mb-8">
            <span className="w-1.5 h-1.5 rounded-full bg-orange-400 animate-pulse" />
            NEW &nbsp;·&nbsp; AI Visibility Intelligence Platform
          </div>

          {/* Headline */}
          <h1 className="text-6xl md:text-7xl font-black text-white leading-[1.05] tracking-tight mb-6">
            AI Discovery
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 via-amber-400 to-orange-300">
              Gap Analyzer
            </span>
          </h1>

          {/* Subheadline */}
          <p className="text-lg text-gray-400 max-w-2xl mx-auto mb-4 leading-relaxed">
            Find out why ChatGPT, Gemini, Claude and Perplexity recommend
            your competitors instead of you. Get real scores, real gaps, real fixes.
          </p>

          {/* AI models badge row */}
          <div className="flex flex-wrap justify-center gap-2 mb-10">
            {[
              { name: "Gemini", color: "text-blue-400 border-blue-500/20 bg-blue-500/5" },
              { name: "LLaMA 3.1", color: "text-purple-400 border-purple-500/20 bg-purple-500/5" },
              { name: "Mixtral", color: "text-green-400 border-green-500/20 bg-green-500/5" },
              { name: "+ ChatGPT soon", color: "text-gray-500 border-gray-700 bg-gray-800/30" },
            ].map((ai) => (
              <span
                key={ai.name}
                className={`px-3 py-1.5 rounded-full border text-xs font-medium ${ai.color}`}
              >
                {ai.name}
              </span>
            ))}
          </div>

          {/* URL Input */}
          <UrlInput />

          <p className="mt-4 text-xs text-gray-600">
            No signup · Free analysis · Real AI query results
          </p>

          {/* Backed by */}
          <div className="mt-14 flex flex-col items-center gap-3">
            <p className="text-xs text-gray-600 uppercase tracking-widest font-medium">Powered by</p>
            <div className="flex items-center gap-8 opacity-40">
              <span className="text-sm font-semibold text-gray-300">Google AI</span>
              <span className="w-px h-4 bg-gray-700" />
              <span className="text-sm font-semibold text-gray-300">Groq</span>
              <span className="w-px h-4 bg-gray-700" />
              <span className="text-sm font-semibold text-gray-300">Crawl4AI</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
