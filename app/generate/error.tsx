"use client";

import { useEffect } from "react";
import Link from "next/link";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

/**
 * Generate Page Error Component
 * Catches errors in the /generate route and displays a user-friendly error page.
 * This is a Next.js error boundary for the generate route segment.
 */
export default function GenerateError({ error, reset }: ErrorProps) {
  useEffect(() => {
    // Log the error to console (later: send to Sentry or other error tracking service)
    console.error("Generate page error caught:", error);
  }, [error]);

  const handleReload = (): void => {
    window.location.reload();
  };

  return (
    <main className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      {/* Background grid pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,212,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,212,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px]" />
      
      {/* Gradient orbs for depth */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#00d4ff]/10 rounded-full blur-[128px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#00ffea]/5 rounded-full blur-[128px] pointer-events-none" />

      <div className="relative z-10 flex items-center justify-center min-h-screen p-8">
        <div className="max-w-lg w-full text-center">
          {/* Error Icon */}
          <div className="w-24 h-24 mx-auto mb-8 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center">
            <svg
              className="w-12 h-12 text-red-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z"
              />
            </svg>
          </div>

          {/* Error Title */}
          <h1 className="text-4xl font-bold text-white mb-3 tracking-tight">
            <span className="text-[#00d4ff]">Generation</span> Error
          </h1>

          {/* Error Message */}
          <p className="text-zinc-400 text-lg mb-8 leading-relaxed">
            Something went wrong while generating your website. Please try again or start fresh.
          </p>

          {/* Error Details (Development) */}
          {process.env.NODE_ENV === "development" && (
            <div className="mb-8 p-4 bg-[#0f0f0f] border border-[#1a1a1a] rounded-lg text-left overflow-auto max-h-48">
              <p className="text-xs font-mono text-zinc-500 mb-2">Error Details:</p>
              <p className="text-sm font-mono text-red-400 break-all">
                {error.message}
              </p>
              {error.digest && (
                <p className="text-xs font-mono text-zinc-600 mt-2">
                  Error ID: {error.digest}
                </p>
              )}
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            <button
              onClick={reset}
              className="px-8 py-4 bg-[#00d4ff] text-[#0a0a0a] font-semibold rounded-lg transition-all duration-300 hover:shadow-[0_0_30px_rgba(0,212,255,0.5)] relative overflow-hidden group"
            >
              <span className="relative z-10">Try Again</span>
              <div className="absolute inset-0 bg-[#00ffea] transform translate-y-full group-hover:translate-y-0 transition-transform duration-300" />
            </button>
            <button
              onClick={handleReload}
              className="px-8 py-4 bg-transparent text-white font-semibold rounded-lg border border-[#2a2a2a] transition-all duration-300 hover:border-[#00d4ff]/30 hover:text-[#00d4ff]"
            >
              Refresh Page
            </button>
          </div>

          {/* Navigation Links */}
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href="/"
              className="text-zinc-400 hover:text-[#00d4ff] transition-colors duration-300 text-sm"
            >
              ← Back to Home
            </Link>
            <span className="hidden sm:inline text-zinc-600">|</span>
            <Link
              href="/dashboard"
              className="text-zinc-400 hover:text-[#00d4ff] transition-colors duration-300 text-sm"
            >
              View Dashboard →
            </Link>
          </div>

          {/* Help Text */}
          <p className="mt-8 text-sm text-zinc-600">
            If this problem persists, please contact support.
          </p>
        </div>
      </div>
    </main>
  );
}