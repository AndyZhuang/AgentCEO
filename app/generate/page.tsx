"use client";

import { useState, useCallback } from "react";
import WebsitePreview from "@/app/components/WebsitePreview";
import type { PageSchemaType } from "@/lib/ai/schemas";

interface GenerationResponse {
  success: boolean;
  data?: PageSchemaType;
  error?: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  model?: string;
  partial?: boolean;
  failedSections?: string[];
}

// Simple HTML renderer for generated content
function renderPageToHTML(data: PageSchemaType): string {
  const sections: string[] = [];

  // Hero section
  if (data.hero) {
    const hero = data.hero;
    const accentColor = hero.accentColor || "#00d4ff";
    sections.push(`
      <section style="
        min-height: 80vh;
        display: flex;
        align-items: center;
        justify-content: center;
        background: linear-gradient(135deg, #0a0a0a 0%, #1a1a1a 100%);
        padding: 4rem 2rem;
        text-align: center;
      ">
        <div style="max-width: 800px;">
          ${hero.badge ? `
            <div style="
              display: inline-block;
              padding: 0.5rem 1rem;
              background: ${accentColor}15;
              border: 1px solid ${accentColor}30;
              border-radius: 9999px;
              margin-bottom: 1.5rem;
              font-size: 0.875rem;
              color: ${accentColor};
            ">${hero.badge}</div>
          ` : ""}
          <h1 style="
            font-size: 3.5rem;
            font-weight: 700;
            color: #ffffff;
            margin-bottom: 1.5rem;
            line-height: 1.1;
          ">${hero.title}</h1>
          ${hero.subtitle ? `
            <p style="
              font-size: 1.25rem;
              color: #a1a1aa;
              margin-bottom: 2rem;
              max-width: 600px;
              margin-left: auto;
              margin-right: auto;
            ">${hero.subtitle}</p>
          ` : ""}
          <div style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;">
            ${hero.ctaText ? `
              <a href="${hero.ctaLink || "#"}" style="
                display: inline-block;
                padding: 1rem 2rem;
                background: ${accentColor};
                color: #0a0a0a;
                font-weight: 600;
                border-radius: 0.5rem;
                text-decoration: none;
                transition: all 0.3s;
              ">${hero.ctaText}</a>
            ` : ""}
            ${hero.secondaryCtaText ? `
              <a href="${hero.secondaryCtaLink || "#"}" style="
                display: inline-block;
                padding: 1rem 2rem;
                background: transparent;
                color: #ffffff;
                font-weight: 600;
                border: 1px solid #2a2a2a;
                border-radius: 0.5rem;
                text-decoration: none;
                transition: all 0.3s;
              ">${hero.secondaryCtaText}</a>
            ` : ""}
          </div>
        </div>
      </section>
    `);
  }

  // Features section
  if (data.features && data.features.features.length > 0) {
    const features = data.features;
    const accentColor = features.accentColor || "#00d4ff";
    
    sections.push(`
      <section style="
        padding: 6rem 2rem;
        background: #0f0f0f;
      ">
        <div style="max-width: 1200px; margin: 0 auto;">
          ${features.title ? `
            <h2 style="
              font-size: 2.5rem;
              font-weight: 700;
              color: #ffffff;
              text-align: center;
              margin-bottom: 1rem;
            ">${features.title}</h2>
          ` : ""}
          ${features.subtitle ? `
            <p style="
              font-size: 1.125rem;
              color: #71717a;
              text-align: center;
              margin-bottom: 3rem;
              max-width: 600px;
              margin-left: auto;
              margin-right: auto;
            ">${features.subtitle}</p>
          ` : ""}
          <div style="
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
            gap: 2rem;
          ">
            ${features.features.map((feature) => `
              <div style="
                padding: 2rem;
                background: #1a1a1a;
                border: 1px solid #2a2a2a;
                border-radius: 0.75rem;
                transition: all 0.3s;
              ">
                <div style="
                  width: 3rem;
                  height: 3rem;
                  background: ${feature.iconColor || accentColor}15;
                  border-radius: 0.5rem;
                  display: flex;
                  align-items: center;
                  justify-content: center;
                  margin-bottom: 1rem;
                  color: ${feature.iconColor || accentColor};
                  font-size: 1.5rem;
                ">${getIconSVG(feature.icon)}</div>
                <h3 style="
                  font-size: 1.25rem;
                  font-weight: 600;
                  color: #ffffff;
                  margin-bottom: 0.5rem;
                ">${feature.title}</h3>
                <p style="
                  font-size: 0.875rem;
                  color: #a1a1aa;
                  line-height: 1.6;
                ">${feature.description}</p>
              </div>
            `).join("")}
          </div>
        </div>
      </section>
    `);
  }

  // Contact section
  if (data.contact) {
    const contact = data.contact;
    const accentColor = contact.accentColor || "#00d4ff";
    
    sections.push(`
      <section style="
        padding: 6rem 2rem;
        background: #0a0a0a;
      ">
        <div style="max-width: 600px; margin: 0 auto;">
          ${contact.title ? `
            <h2 style="
              font-size: 2.5rem;
              font-weight: 700;
              color: #ffffff;
              text-align: center;
              margin-bottom: 1rem;
            ">${contact.title}</h2>
          ` : ""}
          ${contact.subtitle ? `
            <p style="
              font-size: 1.125rem;
              color: #71717a;
              text-align: center;
              margin-bottom: 2rem;
            ">${contact.subtitle}</p>
          ` : ""}
          <form style="
            display: flex;
            flex-direction: column;
            gap: 1rem;
          ">
            <input type="text" placeholder="Name" style="
              padding: 1rem;
              background: #1a1a1a;
              border: 1px solid #2a2a2a;
              border-radius: 0.5rem;
              color: #ffffff;
              font-size: 1rem;
            " />
            <input type="email" placeholder="Email" style="
              padding: 1rem;
              background: #1a1a1a;
              border: 1px solid #2a2a2a;
              border-radius: 0.5rem;
              color: #ffffff;
              font-size: 1rem;
            " />
            <textarea placeholder="Message" rows="4" style="
              padding: 1rem;
              background: #1a1a1a;
              border: 1px solid #2a2a2a;
              border-radius: 0.5rem;
              color: #ffffff;
              font-size: 1rem;
              resize: vertical;
            "></textarea>
            <button type="submit" style="
              padding: 1rem 2rem;
              background: ${accentColor};
              color: #0a0a0a;
              font-weight: 600;
              border: none;
              border-radius: 0.5rem;
              cursor: pointer;
              font-size: 1rem;
            ">${contact.submitText || "Send Message"}</button>
          </form>
        </div>
      </section>
    `);
  }

  return sections.join("");
}

// Simple icon SVG renderer
function getIconSVG(icon: string): string {
  const icons: Record<string, string> = {
    zap: "⚡",
    shield: "🛡",
    rocket: "🚀",
    sparkles: "✨",
    globe: "🌐",
    heart: "❤",
    star: "⭐",
    users: "👥",
    clock: "⏰",
    lock: "🔒",
    layers: "📚",
    message: "💬",
    chart: "📊",
    code: "💻",
    database: "🗄",
    cloud: "☁",
    cpu: "🖥",
    settings: "⚙",
    award: "🏆",
    target: "🎯",
    check: "✓",
  };
  return icons[icon] || "●";
}

export default function GeneratePage() {
  const [prompt, setPrompt] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<GenerationResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = useCallback(async () => {
    if (!prompt.trim() || prompt.trim().length < 10) {
      setError("Please enter a prompt with at least 10 characters");
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch("/api/websites/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ prompt }),
      });

      const data: GenerationResponse = await response.json();

      if (!response.ok) {
        setError(data.error || "Failed to generate website");
        return;
      }

      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An unexpected error occurred");
    } finally {
      setIsLoading(false);
    }
  }, [prompt]);

  const previewHTML = result?.data ? renderPageToHTML(result.data) : "";

  return (
    <main className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      {/* Background grid pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,212,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,212,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px]" />
      
      {/* Gradient orbs for depth */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#00d4ff]/10 rounded-full blur-[128px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#00ffea]/5 rounded-full blur-[128px] pointer-events-none" />

      <div className="relative z-10 flex flex-col lg:flex-row min-h-screen">
        {/* Left Panel - Input */}
        <div className="w-full lg:w-[420px] xl:w-[480px] flex-shrink-0 border-r border-[#1a1a1a] bg-[#0a0a0a]/80 backdrop-blur-sm">
          <div className="p-6 lg:p-8 h-full flex flex-col">
            {/* Header */}
            <div className="mb-8">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-2 h-2 rounded-full bg-[#00d4ff] shadow-[0_0_10px_#00d4ff] animate-pulse" />
                <span className="text-xs font-mono text-zinc-500 tracking-widest uppercase">
                  AI Generator
                </span>
              </div>
              <h1 className="text-3xl lg:text-4xl font-bold tracking-tight">
                <span className="text-white">Create Your</span>
                <br />
                <span className="text-[#00d4ff]">Website</span>
              </h1>
              <p className="mt-3 text-zinc-400 text-sm leading-relaxed">
                Describe your vision and watch AI transform it into a stunning website in seconds.
              </p>
            </div>

            {/* Prompt Input */}
            <div className="flex-1 flex flex-col">
              <label className="block text-sm font-mono text-zinc-500 tracking-wider uppercase mb-3">
                Your Vision
              </label>
              <div className="relative flex-1 min-h-[200px]">
                <textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Describe your website... e.g., 'A modern SaaS landing page for an AI-powered analytics platform with a dark theme, hero section with a bold headline, features grid showcasing real-time insights, and a contact form'"
                  className="w-full h-full p-4 bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg text-white placeholder-zinc-600 resize-none focus:outline-none focus:border-[#00d4ff]/50 focus:ring-1 focus:ring-[#00d4ff]/20 transition-all duration-300"
                  disabled={isLoading}
                />
                <div className="absolute bottom-3 right-3 text-xs font-mono text-zinc-600">
                  {prompt.length} / 5000
                </div>
              </div>

              {/* Error Message */}
              {error && (
                <div className="mt-4 p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                  <p className="text-sm text-red-400">{error}</p>
                </div>
              )}

              {/* Generation Stats */}
              {result && (
                <div className="mt-4 p-4 bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-zinc-500">Tokens Used</span>
                    <span className="text-[#00d4ff] font-mono">
                      {result.usage?.totalTokens || 0}
                    </span>
                  </div>
                  {result.partial && result.failedSections && result.failedSections.length > 0 && (
                    <div className="mt-2 text-xs text-amber-400">
                      Partial generation: {result.failedSections.join(", ")} sections had issues
                    </div>
                  )}
                </div>
              )}

              {/* Generate Button */}
              <button
                onClick={handleGenerate}
                disabled={isLoading || !prompt.trim()}
                className="mt-6 w-full py-4 bg-[#00d4ff] text-[#0a0a0a] font-semibold rounded-lg transition-all duration-300 hover:shadow-[0_0_30px_rgba(0,212,255,0.5)] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:shadow-none relative overflow-hidden group"
              >
                {isLoading ? (
                  <span className="flex items-center justify-center gap-3">
                    <svg className="w-5 h-5 animate-spin" viewBox="0 0 24 24">
                      <circle
                        className="opacity-25"
                        cx="12"
                        cy="12"
                        r="10"
                        stroke="currentColor"
                        strokeWidth="4"
                        fill="none"
                      />
                      <path
                        className="opacity-75"
                        fill="currentColor"
                        d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                      />
                    </svg>
                    <span>Generating...</span>
                  </span>
                ) : (
                  <>
                    <span className="relative z-10">Generate Website</span>
                    <div className="absolute inset-0 bg-[#00ffea] transform translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
                  </>
                )}
              </button>

              {/* Quick Prompts */}
              <div className="mt-6">
                <p className="text-xs font-mono text-zinc-600 mb-3">Quick Start</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    "SaaS Landing Page",
                    "Portfolio Site",
                    "Startup Homepage",
                    "Product Launch",
                  ].map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => setPrompt(`Create a ${suggestion.toLowerCase()} with a modern dark theme, compelling hero section, and clean design`)}
                      className="px-3 py-1.5 text-xs font-mono text-zinc-400 bg-[#0f0f0f] border border-[#1a1a1a] rounded-md hover:border-[#00d4ff]/30 hover:text-[#00d4ff] transition-all duration-300"
                      disabled={isLoading}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Panel - Preview */}
        <div className="flex-1 min-h-[50vh] lg:min-h-screen">
          {result?.data ? (
            <WebsitePreview
              content={previewHTML}
              title="Generated Website"
              showDeviceFrame={true}
            />
          ) : (
            <div className="h-full flex items-center justify-center p-8">
              <div className="text-center max-w-md">
                <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-[#0f0f0f] border border-[#1a1a1a] flex items-center justify-center">
                  <svg
                    className="w-10 h-10 text-zinc-600"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    strokeWidth={1}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">
                  Your Preview Awaits
                </h3>
                <p className="text-zinc-500 text-sm leading-relaxed">
                  Enter a prompt describing your ideal website and click generate to see it come to life.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}