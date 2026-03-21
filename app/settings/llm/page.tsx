"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import type { LLMProviderId } from "@/lib/ai/providers/types";
import { TIER_LIMITS, type TierName } from "@/lib/subscription/tiers";

// Provider model configurations
const PROVIDER_CONFIG = {
  openai: {
    id: "openai" as LLMProviderId,
    name: "OpenAI",
    icon: "🤖",
    description: "GPT models for general-purpose AI tasks",
    models: [
      { id: "gpt-4o-mini", name: "GPT-4o Mini", pricing: { input: 0.15, output: 0.60 } },
      { id: "gpt-4o", name: "GPT-4o", pricing: { input: 2.50, output: 10.00 } },
      { id: "gpt-4-turbo", name: "GPT-4 Turbo", pricing: { input: 10.00, output: 30.00 } },
      { id: "gpt-3.5-turbo", name: "GPT-3.5 Turbo", pricing: { input: 0.50, output: 1.50 } },
    ],
    color: "#10a37f",
  },
  claude: {
    id: "claude" as LLMProviderId,
    name: "Claude",
    icon: "🧠",
    description: "Anthropic's Claude models for complex reasoning",
    models: [
      { id: "claude-3-5-sonnet-20241022", name: "Claude 3.5 Sonnet", pricing: { input: 3.00, output: 15.00 } },
      { id: "claude-3-opus-20240229", name: "Claude 3 Opus", pricing: { input: 15.00, output: 75.00 } },
      { id: "claude-3-haiku-20240307", name: "Claude 3 Haiku", pricing: { input: 0.25, output: 1.25 } },
      { id: "claude-3-5-haiku-20241022", name: "Claude 3.5 Haiku", pricing: { input: 0.80, output: 4.00 } },
    ],
    color: "#d97706",
  },
  alibaba: {
    id: "alibaba" as LLMProviderId,
    name: "Alibaba Qwen",
    icon: "🌐",
    description: "Tongyi Qianwen models for multilingual tasks",
    models: [
      { id: "qwen-max", name: "Qwen Max", pricing: { input: 0.04, output: 0.12 } },
      { id: "qwen-plus", name: "Qwen Plus", pricing: { input: 0.004, output: 0.012 } },
      { id: "qwen-turbo", name: "Qwen Turbo", pricing: { input: 0.002, output: 0.006 } },
    ],
    color: "#ff6a00",
  },
  minimax: {
    id: "minimax" as LLMProviderId,
    name: "Minimax",
    icon: "💬",
    description: "ABAB models for conversational AI",
    models: [
      { id: "abab6.5-chat", name: "ABAB 6.5 Chat", pricing: { input: 0.03, output: 0.03 } },
      { id: "abab5.5-chat", name: "ABAB 5.5 Chat", pricing: { input: 0.015, output: 0.015 } },
    ],
    color: "#6366f1",
  },
  google: {
    id: "google" as LLMProviderId,
    name: "Google Gemini",
    icon: "✨",
    description: "Google's Gemini models with large context",
    models: [
      { id: "gemini-1.5-pro", name: "Gemini 1.5 Pro", pricing: { input: 1.25, output: 5.00 } },
      { id: "gemini-1.5-flash", name: "Gemini 1.5 Flash", pricing: { input: 0.075, output: 0.30 } },
      { id: "gemini-1.0-pro", name: "Gemini 1.0 Pro", pricing: { input: 0.50, output: 1.50 } },
    ],
    color: "#4285f4",
  },
};

type ProviderId = keyof typeof PROVIDER_CONFIG;

// Check if tier has access to a provider
function hasLLMAccess(tier: TierName, providerId: LLMProviderId): boolean {
  const tierConfig = TIER_LIMITS[tier];
  return tierConfig.llmProviders.includes(providerId);
}

// Provider Card Component
function ProviderCard({
  config,
  isSelected,
  isLocked,
  onSelect,
}: {
  config: typeof PROVIDER_CONFIG[ProviderId];
  isSelected: boolean;
  isLocked: boolean;
  onSelect: (id: LLMProviderId) => void;
}) {
  return (
    <div
      className={`group relative bg-[#0f0f0f] border rounded-lg overflow-hidden transition-all duration-300 ${
        isSelected
          ? "border-[#00d4ff] shadow-[0_0_20px_rgba(0,212,255,0.2)]"
          : isLocked
          ? "border-[#1a1a1a] opacity-60"
          : "border-[#1a1a1a] hover:border-[#00d4ff]/30"
      }`}
      onClick={() => !isLocked && onSelect(config.id)}
    >
      {/* Selection indicator */}
      {isSelected && (
        <div className="absolute top-3 right-3 z-10">
          <div className="w-6 h-6 rounded-full bg-[#00d4ff] flex items-center justify-center">
            <svg className="w-4 h-4 text-[#0a0a0a]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          </div>
        </div>
      )}

      {/* Lock indicator */}
      {isLocked && (
        <div className="absolute top-3 right-3 z-10">
          <div className="w-6 h-6 rounded-full bg-zinc-700 flex items-center justify-center">
            <svg className="w-3.5 h-3.5 text-zinc-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
            </svg>
          </div>
        </div>
      )}

      <div className="p-5">
        {/* Header */}
        <div className="flex items-start gap-4 mb-4">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
            style={{ backgroundColor: `${config.color}20` }}
          >
            {config.icon}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-semibold text-white">{config.name}</h3>
            <p className="text-sm text-zinc-400 truncate">{config.description}</p>
          </div>
        </div>

        {/* Models */}
        <div className="space-y-2">
          <p className="text-xs font-mono text-zinc-500 uppercase tracking-wider">
            {config.models.length} Models Available
          </p>
          <div className="grid gap-1.5">
            {config.models.slice(0, 3).map((model) => (
              <div key={model.id} className="flex items-center justify-between text-sm">
                <span className="text-zinc-300 truncate">{model.name}</span>
                <span className="text-zinc-500 text-xs font-mono">
                  ${model.pricing.input}/{model.pricing.output}
                </span>
              </div>
            ))}
            {config.models.length > 3 && (
              <p className="text-xs text-zinc-500">+{config.models.length - 3} more models</p>
            )}
          </div>
        </div>

        {/* Pricing note */}
        <div className="mt-4 pt-3 border-t border-[#1a1a1a]">
          <p className="text-xs text-zinc-500">
            Pricing: <span className="text-zinc-400">$X.XX / $X.XX</span> per 1M tokens (input/output)
          </p>
        </div>
      </div>

      {/* Locked overlay */}
      {isLocked && (
        <div className="absolute inset-0 bg-[#0a0a0a]/60 backdrop-blur-[1px] flex items-center justify-center">
          <div className="text-center px-4">
            <p className="text-sm font-medium text-zinc-300 mb-1">Upgrade Required</p>
            <p className="text-xs text-zinc-500">Available on Pro plan</p>
          </div>
        </div>
      )}
    </div>
  );
}

// Model Detail Card
function ModelDetailCard({
  model,
  providerColor,
}: {
  model: { id: string; name: string; pricing: { input: number; output: number } };
  providerColor: string;
}) {
  return (
    <div className="flex items-center justify-between p-3 rounded-lg bg-[#0a0a0a] border border-[#1a1a1a]">
      <div className="flex items-center gap-3">
        <div
          className="w-2 h-2 rounded-full"
          style={{ backgroundColor: providerColor }}
        />
        <span className="text-sm text-zinc-300">{model.name}</span>
      </div>
      <div className="text-right">
        <p className="text-xs text-zinc-500">per 1M tokens</p>
        <p className="text-sm font-mono text-zinc-300">
          <span className="text-zinc-500">in:</span> ${model.pricing.input.toFixed(2)}{" "}
          <span className="text-zinc-500 ml-2">out:</span> ${model.pricing.output.toFixed(2)}
        </p>
      </div>
    </div>
  );
}

// Upgrade Prompt Component
function UpgradePrompt() {
  return (
    <div className="relative overflow-hidden rounded-lg border border-[#00d4ff]/30 bg-gradient-to-br from-[#00d4ff]/10 via-[#0f0f0f] to-[#00ffea]/5">
      <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(0,212,255,0.05)_50%,transparent_75%)] bg-[length:250%_250%] animate-[shimmer_3s_ease-in-out_infinite]" />
      
      <div className="relative p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#00d4ff]/20 flex items-center justify-center">
            <svg className="w-6 h-6 text-[#00d4ff]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Unlock All Providers</h3>
            <p className="text-sm text-zinc-400">Get access to Claude, Alibaba, Minimax & Google Gemini</p>
          </div>
        </div>
        
        <Link
          href="/pricing"
          className="flex-shrink-0 px-6 py-3 bg-[#00d4ff] text-[#0a0a0a] font-semibold rounded-lg hover:bg-[#00ffea] transition-all duration-300 hover:shadow-[0_0_30px_rgba(0,212,255,0.5)]"
        >
          View Plans
        </Link>
      </div>
    </div>
  );
}

export default function LLMSettingsPage() {
  const [selectedProvider, setSelectedProvider] = useState<LLMProviderId>("openai");
  const [userTier, setUserTier] = useState<TierName>("FREE");
  const [isLoading, setIsLoading] = useState(true);

  // Load saved preference and user tier
  useEffect(() => {
    const loadSettings = async () => {
      try {
        // Load saved provider from localStorage
        const savedProvider = localStorage.getItem("llm_provider") as LLMProviderId | null;
        if (savedProvider && PROVIDER_CONFIG[savedProvider as ProviderId]) {
          setSelectedProvider(savedProvider);
        }

        // Fetch user tier from API
        const response = await fetch("/api/dashboard");
        if (response.ok) {
          const data = await response.json();
          setUserTier(data.subscription?.tier || "FREE");
        }
      } catch (error) {
        console.error("Failed to load settings:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadSettings();
  }, []);

  // Handle provider selection
  const handleSelectProvider = useCallback((providerId: LLMProviderId) => {
    const hasAccess = hasLLMAccess(userTier, providerId);
    if (!hasAccess) return;

    setSelectedProvider(providerId);
    localStorage.setItem("llm_provider", providerId);
  }, [userTier]);

  // Get selected provider config
  const selectedConfig = PROVIDER_CONFIG[selectedProvider as ProviderId];

  // Loading state
  if (isLoading) {
    return (
      <main className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,212,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,212,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px]" />
        
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="flex flex-col items-center gap-4">
              <div className="w-12 h-12 border-2 border-[#00d4ff]/30 border-t-[#00d4ff] rounded-full animate-spin" />
              <p className="text-zinc-500 font-mono text-sm">Loading settings...</p>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const isFreeTier = userTier === "FREE";
  const isBasicTier = userTier === "BASIC";

  return (
    <main className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      {/* Background grid pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,212,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,212,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px]" />
      
      {/* Gradient orbs for depth */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#00d4ff]/10 rounded-full blur-[128px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#00ffea]/5 rounded-full blur-[128px] pointer-events-none" />

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        {/* Header */}
        <div className="mb-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-2 h-2 rounded-full bg-[#00d4ff] shadow-[0_0_10px_#00d4ff] animate-pulse" />
            <span className="text-xs font-mono text-zinc-500 tracking-widest uppercase">
              Settings
            </span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
                <span className="text-white">LLM</span>
                <span className="text-[#00d4ff]"> Provider</span>
              </h1>
              <p className="mt-2 text-zinc-400">
                Select your preferred AI provider for content generation
              </p>
            </div>
            
            {/* Current tier badge */}
            <div className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0f0f0f] border border-[#1a1a1a]">
              <span className="text-sm text-zinc-400">Current Plan:</span>
              <span className="text-sm font-semibold text-[#00d4ff]">
                {TIER_LIMITS[userTier].name}
              </span>
            </div>
          </div>
        </div>

        {/* Upgrade Prompt for Free/Basic Users */}
        {(isFreeTier || isBasicTier) && (
          <div className="mb-8">
            <UpgradePrompt />
          </div>
        )}

        {/* Provider Grid */}
        <div className="mb-10">
          <h2 className="text-xl font-semibold text-white mb-6">Available Providers</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {(Object.entries(PROVIDER_CONFIG) as [ProviderId, typeof PROVIDER_CONFIG[ProviderId]][]).map(
              ([id, config]) => {
                const isLocked = !hasLLMAccess(userTier, config.id);
                const isSelected = selectedProvider === config.id;

                return (
                  <ProviderCard
                    key={id}
                    config={config}
                    isSelected={isSelected}
                    isLocked={isLocked}
                    onSelect={handleSelectProvider}
                  />
                );
              }
            )}
          </div>
        </div>

        {/* Selected Provider Details */}
        {selectedConfig && (
          <div className="bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg overflow-hidden">
            <div className="p-6 border-b border-[#1a1a1a]">
              <div className="flex items-center gap-4">
                <div
                  className="w-14 h-14 rounded-xl flex items-center justify-center text-3xl"
                  style={{ backgroundColor: `${selectedConfig.color}20` }}
                >
                  {selectedConfig.icon}
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-white">{selectedConfig.name}</h2>
                  <p className="text-sm text-zinc-400">{selectedConfig.description}</p>
                </div>
              </div>
            </div>

            <div className="p-6">
              <h3 className="text-sm font-mono text-zinc-500 uppercase tracking-wider mb-4">
                Available Models
              </h3>
              <div className="space-y-2">
                {selectedConfig.models.map((model) => (
                  <ModelDetailCard
                    key={model.id}
                    model={model}
                    providerColor={selectedConfig.color}
                  />
                ))}
              </div>

              <div className="mt-6 p-4 rounded-lg bg-[#0a0a0a] border border-[#1a1a1a]">
                <div className="flex items-start gap-3">
                  <svg className="w-5 h-5 text-[#00d4ff] flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                  <div>
                    <p className="text-sm text-zinc-300">
                      This provider will be used for all AI-powered features including website generation, 
                      content creation, and AI Email Agent.
                    </p>
                    <p className="text-xs text-zinc-500 mt-2">
                      Pricing is calculated per 1 million tokens. Actual costs depend on usage.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tier Access Info */}
        <div className="mt-8 p-4 rounded-lg border border-[#1a1a1a] bg-[#0f0f0f]">
          <h3 className="text-sm font-semibold text-white mb-3">Provider Access by Plan</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-zinc-500 mb-1">Free</p>
              <p className="text-zinc-300">OpenAI only</p>
            </div>
            <div>
              <p className="text-zinc-500 mb-1">Basic ($19/mo)</p>
              <p className="text-zinc-300">OpenAI + Claude</p>
            </div>
            <div>
              <p className="text-zinc-500 mb-1">Pro ($49/mo)</p>
              <p className="text-[#00d4ff]">All 5 providers</p>
            </div>
            <div>
              <p className="text-zinc-500 mb-1">Enterprise</p>
              <p className="text-[#00d4ff]">All 5 providers</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}