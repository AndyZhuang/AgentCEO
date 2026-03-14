"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

interface Website {
  id: string;
  prompt: string;
  status: string;
  subdomain: string | null;
  pageViewCount: number;
  createdAt: string;
  updatedAt: string;
}

interface DashboardData {
  websites: Website[];
  analytics: {
    totalPageViews: number;
    websiteCount: number;
  };
  subscription: {
    tier: string;
    name: string;
    price: number;
    maxWebsites: number;
    features: string[];
    details: {
      id: string;
      status: string;
      currentPeriodEnd: string | null;
    } | null;
  };
  limits: {
    canGenerate: boolean;
    currentCount: number;
    maxAllowed: number;
    remaining: number;
  };
}

// Status badge component
function StatusBadge({ status }: { status: string }) {
  const statusConfig: Record<string, { bg: string; text: string; dot: string }> = {
    draft: { bg: "bg-zinc-500/20", text: "text-zinc-400", dot: "bg-zinc-500" },
    generating: { bg: "bg-amber-500/20", text: "text-amber-400", dot: "bg-amber-500 animate-pulse" },
    generated: { bg: "bg-[#00d4ff]/20", text: "text-[#00d4ff]", dot: "bg-[#00d4ff]" },
    deploying: { bg: "bg-purple-500/20", text: "text-purple-400", dot: "bg-purple-500 animate-pulse" },
    deployed: { bg: "bg-emerald-500/20", text: "text-emerald-400", dot: "bg-emerald-500" },
    failed: { bg: "bg-red-500/20", text: "text-red-400", dot: "bg-red-500" },
  };

  const config = statusConfig[status] || statusConfig.draft;

  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${config.bg} ${config.text}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}

// Stat card component
function StatCard({ 
  label, 
  value, 
  icon, 
  accent = false 
}: { 
  label: string; 
  value: string | number; 
  icon: React.ReactNode;
  accent?: boolean;
}) {
  return (
    <div className="group relative bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg p-6 hover:border-[#00d4ff]/30 transition-all duration-300">
      <div className="absolute inset-0 bg-gradient-to-br from-[#00d4ff]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-lg" />
      <div className="relative">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-mono text-zinc-500 tracking-wider uppercase">{label}</h3>
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${accent ? "bg-[#00d4ff]/20 text-[#00d4ff]" : "bg-zinc-800 text-zinc-400"}`}>
            {icon}
          </div>
        </div>
        <p className={`text-3xl font-bold ${accent ? "text-[#00d4ff]" : "text-white"}`}>{value}</p>
      </div>
    </div>
  );
}

// Website card component
function WebsiteCard({ website }: { website: Website }) {
  const truncatedPrompt = website.prompt.length > 80 
    ? website.prompt.substring(0, 80) + "..." 
    : website.prompt;

  return (
    <div className="group relative bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg overflow-hidden hover:border-[#00d4ff]/30 transition-all duration-300">
      <div className="absolute inset-0 bg-gradient-to-br from-[#00d4ff]/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      
      <div className="relative p-5">
        {/* Header */}
        <div className="flex items-start justify-between mb-3">
          <StatusBadge status={website.status} />
          <div className="flex items-center gap-1 text-xs text-zinc-500">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
            </svg>
            <span>{website.pageViewCount.toLocaleString()}</span>
          </div>
        </div>

        {/* Prompt */}
        <p className="text-sm text-zinc-300 mb-4 line-clamp-2">{truncatedPrompt}</p>

        {/* Footer */}
        <div className="flex items-center justify-between text-xs text-zinc-500">
          <div className="flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <span>{new Date(website.createdAt).toLocaleDateString()}</span>
          </div>
          
          {website.subdomain && (
            <a 
              href={`https://${website.subdomain}.agentceo.dev`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 text-[#00d4ff] hover:text-[#00ffea] transition-colors"
            >
              <span>View Site</span>
              <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

// Upgrade prompt component
function UpgradePrompt() {
  return (
    <div className="relative overflow-hidden rounded-lg border border-[#00d4ff]/30 bg-gradient-to-br from-[#00d4ff]/10 via-[#0f0f0f] to-[#00ffea]/5">
      {/* Animated background */}
      <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(0,212,255,0.05)_50%,transparent_75%)] bg-[length:250%_250%] animate-[shimmer_3s_ease-in-out_infinite]" />
      
      <div className="relative p-6 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#00d4ff]/20 flex items-center justify-center">
            <svg className="w-6 h-6 text-[#00d4ff]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-white">Upgrade to Pro</h3>
            <p className="text-sm text-zinc-400">Unlock unlimited websites & premium features</p>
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

export default function DashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchDashboard = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const response = await fetch("/api/dashboard");
      
      if (!response.ok) {
        throw new Error("Failed to fetch dashboard data");
      }
      
      const dashboardData = await response.json();
      setData(dashboardData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  // Loading state
  if (isLoading) {
    return (
      <main className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,212,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,212,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px]" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#00d4ff]/10 rounded-full blur-[128px] pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#00ffea]/5 rounded-full blur-[128px] pointer-events-none" />
        
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="flex flex-col items-center gap-4">
              <div className="w-12 h-12 border-2 border-[#00d4ff]/30 border-t-[#00d4ff] rounded-full animate-spin" />
              <p className="text-zinc-500 font-mono text-sm">Loading dashboard...</p>
            </div>
          </div>
        </div>
      </main>
    );
  }

  // Error state
  if (error || !data) {
    return (
      <main className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(0,212,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,212,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px]" />
        
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-500/20 flex items-center justify-center">
                <svg className="w-8 h-8 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
              </div>
              <h2 className="text-xl font-semibold text-white mb-2">Unable to Load Dashboard</h2>
              <p className="text-zinc-400 mb-6">{error || "Please try again later"}</p>
              <button
                onClick={fetchDashboard}
                className="px-6 py-3 bg-[#00d4ff] text-[#0a0a0a] font-semibold rounded-lg hover:bg-[#00ffea] transition-all duration-300"
              >
                Retry
              </button>
            </div>
          </div>
        </div>
      </main>
    );
  }

  const isFreeTier = data.subscription.tier === "FREE";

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
              Dashboard
            </span>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
                <span className="text-white">Your</span>
                <span className="text-[#00d4ff]"> Websites</span>
              </h1>
              <p className="mt-2 text-zinc-400">
                Manage and monitor your AI-generated websites
              </p>
            </div>
            
            {/* Create New Website Button */}
            <Link
              href="/generate"
              className={`inline-flex items-center gap-2 px-6 py-3 rounded-lg font-semibold transition-all duration-300 ${
                data.limits.canGenerate
                  ? "bg-[#00d4ff] text-[#0a0a0a] hover:shadow-[0_0_30px_rgba(0,212,255,0.5)]"
                  : "bg-zinc-800 text-zinc-500 cursor-not-allowed"
              }`}
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Create New Website
            </Link>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
          <StatCard
            label="Websites"
            value={data.analytics.websiteCount}
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
              </svg>
            }
          />
          <StatCard
            label="Total Views"
            value={data.analytics.totalPageViews.toLocaleString()}
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
            }
            accent
          />
          <StatCard
            label="Plan"
            value={data.subscription.name}
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z" />
              </svg>
            }
          />
          <StatCard
            label="Remaining"
            value={data.limits.remaining === Infinity ? "∞" : data.limits.remaining}
            icon={
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
              </svg>
            }
          />
        </div>

        {/* Upgrade Prompt for Free Users */}
        {isFreeTier && (
          <div className="mb-10">
            <UpgradePrompt />
          </div>
        )}

        {/* Subscription Status Banner for Paid Users */}
        {!isFreeTier && data.subscription.details && (
          <div className="mb-10 p-4 rounded-lg border border-emerald-500/30 bg-emerald-500/10">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 flex items-center justify-center">
                <svg className="w-4 h-4 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <p className="text-sm font-medium text-emerald-400">
                  Pro Plan Active
                </p>
                <p className="text-xs text-zinc-400">
                  {data.subscription.details.currentPeriodEnd 
                    ? `Renews ${new Date(data.subscription.details.currentPeriodEnd).toLocaleDateString()}`
                    : "Unlimited websites"}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Websites Section */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-semibold text-white">Your Websites</h2>
            {data.websites.length > 0 && (
              <span className="text-sm text-zinc-500">
                {data.websites.length} website{data.websites.length !== 1 ? "s" : ""}
              </span>
            )}
          </div>

          {data.websites.length === 0 ? (
            /* Empty State */
            <div className="relative rounded-lg border border-[#1a1a1a] bg-[#0f0f0f] p-12 text-center">
              <div className="absolute inset-0 bg-gradient-to-br from-[#00d4ff]/5 to-transparent rounded-lg" />
              <div className="relative">
                <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-[#1a1a1a] flex items-center justify-center">
                  <svg className="w-10 h-10 text-zinc-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M21 12a9 9 0 01-9 9m9-9a9 9 0 00-9-9m9 9H3m9 9a9 9 0 01-9-9m9 9c1.657 0 3-4.03 3-9s-1.343-9-3-9m0 18c-1.657 0-3-4.03-3-9s1.343-9 3-9m-9 9a9 9 0 019-9" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-white mb-2">No websites yet</h3>
                <p className="text-zinc-400 mb-6 max-w-md mx-auto">
                  Create your first AI-generated website and watch your ideas come to life.
                </p>
                <Link
                  href="/generate"
                  className="inline-flex items-center gap-2 px-6 py-3 bg-[#00d4ff] text-[#0a0a0a] font-semibold rounded-lg hover:shadow-[0_0_30px_rgba(0,212,255,0.5)] transition-all duration-300"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Create Your First Website
                </Link>
              </div>
            </div>
          ) : (
            /* Websites Grid */
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {data.websites.map((website) => (
                <WebsiteCard key={website.id} website={website} />
              ))}
            </div>
          )}
        </div>

        {/* Limit Warning */}
        {!data.limits.canGenerate && (
          <div className="mt-8 p-4 rounded-lg border border-amber-500/30 bg-amber-500/10">
            <div className="flex items-start gap-3">
              <svg className="w-5 h-5 text-amber-400 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <p className="text-sm font-medium text-amber-400">
                  Generation Limit Reached
                </p>
                <p className="text-xs text-zinc-400 mt-1">
                  You&apos;ve reached the maximum of {data.limits.maxAllowed} website{data.limits.maxAllowed !== 1 ? "s" : ""} on the {data.subscription.name} plan. 
                  <Link href="/pricing" className="text-[#00d4ff] hover:text-[#00ffea] ml-1">
                    Upgrade to Pro
                  </Link> for unlimited generations.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}