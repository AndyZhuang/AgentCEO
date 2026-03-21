"use client";

import { useState } from "react";

/**
 * Pricing Template Schema for AI Generation
 * 
 * @example
 * {
 *   title: "Simple, Transparent Pricing",
 *   subtitle: "Choose the plan that works for you",
 *   tiers: [
 *     { name: "Starter", price: 0, features: ["Feature 1", "Feature 2"], ctaText: "Get Started" },
 *     { name: "Pro", price: 49, features: ["Feature 1", "Feature 2", "Feature 3"], ctaText: "Subscribe", highlighted: true }
 *   ],
 *   showYearlyToggle: true,
 *   yearlyDiscount: 0.2
 * }
 */
export interface PricingTier {
  name: string;
  price: number;
  features: string[];
  ctaText?: string;
  ctaLink?: string;
  highlighted?: boolean;
  badge?: string;
}

export interface PricingSchema {
  title?: string;
  subtitle?: string;
  tiers: PricingTier[];
  showYearlyToggle?: boolean;
  yearlyDiscount?: number;
  accentColor?: string;
}

interface PricingProps extends PricingSchema {}

export function Pricing({
  title = "Simple Pricing",
  subtitle,
  tiers,
  showYearlyToggle = true,
  yearlyDiscount = 0.2,
  accentColor = "#00d4ff",
}: PricingProps) {
  const [isYearly, setIsYearly] = useState(false);

  const formatPrice = (price: number) => {
    if (price === 0) return "Free";
    const finalPrice = isYearly ? price * (1 - yearlyDiscount) : price;
    return `$${Math.round(finalPrice)}`;
  };

  return (
    <section className="relative py-24 bg-[#0a0a0a] overflow-hidden">
      {/* Background effects */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(0,212,255,0.05),transparent_50%)]" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#1a1a1a_1px,transparent_1px),linear-gradient(to_bottom,#1a1a1a_1px,transparent_1px)] bg-[size:60px_60px] opacity-[0.03]" />

      <div className="relative max-w-7xl mx-auto px-6">
        {/* Header */}
        <div className="text-center mb-16">
          <h2 className="text-4xl md:text-5xl font-bold text-white mb-4 tracking-tight">
            {title}
          </h2>
          {subtitle && (
            <p className="text-zinc-400 text-lg max-w-2xl mx-auto">
              {subtitle}
            </p>
          )}

          {/* Yearly toggle */}
          {showYearlyToggle && (
            <div className="mt-8 flex items-center justify-center gap-4">
              <span className={`text-sm ${!isYearly ? "text-white" : "text-zinc-500"}`}>
                Monthly
              </span>
              <button
                onClick={() => setIsYearly(!isYearly)}
                className="relative w-14 h-7 rounded-full bg-zinc-800 transition-colors"
                style={{ backgroundColor: isYearly ? accentColor : "#27272a" }}
              >
                <span
                  className={`absolute top-1 w-5 h-5 rounded-full bg-white transition-transform ${
                    isYearly ? "translate-x-8" : "translate-x-1"
                  }`}
                />
              </button>
              <span className={`text-sm ${isYearly ? "text-white" : "text-zinc-500"}`}>
                Yearly
                <span className="ml-1 text-xs text-emerald-400">Save {Math.round(yearlyDiscount * 100)}%</span>
              </span>
            </div>
          )}
        </div>

        {/* Pricing cards */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {tiers.map((tier, index) => (
            <div
              key={index}
              className={`relative rounded-2xl p-8 transition-all duration-300 ${
                tier.highlighted
                  ? "bg-gradient-to-b from-zinc-800/50 to-zinc-900 border-2"
                  : "bg-zinc-900/50 border border-zinc-800"
              }`}
              style={tier.highlighted ? { borderColor: accentColor } : {}}
            >
              {/* Badge */}
              {tier.badge && (
                <div
                  className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full text-xs font-medium text-black"
                  style={{ backgroundColor: accentColor }}
                >
                  {tier.badge}
                </div>
              )}

              {/* Tier name */}
              <h3 className="text-xl font-semibold text-white mb-2">{tier.name}</h3>

              {/* Price */}
              <div className="mb-6">
                <span className="text-4xl font-bold text-white">{formatPrice(tier.price)}</span>
                {tier.price > 0 && (
                  <span className="text-zinc-500 ml-2">
                    /{isYearly ? "mo (billed yearly)" : "month"}
                  </span>
                )}
              </div>

              {/* Features */}
              <ul className="space-y-3 mb-8">
                {tier.features.map((feature, i) => (
                  <li key={i} className="flex items-center gap-3 text-zinc-300">
                    <svg className="w-5 h-5 text-emerald-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                    {feature}
                  </li>
                ))}
              </ul>

              {/* CTA */}
              <button
                className={`w-full py-3 px-6 rounded-lg font-medium transition-all ${
                  tier.highlighted
                    ? "text-black hover:opacity-90"
                    : "bg-zinc-800 text-white hover:bg-zinc-700"
                }`}
                style={tier.highlighted ? { backgroundColor: accentColor } : {}}
              >
                {tier.ctaText || "Get Started"}
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default Pricing;