"use client";

import { useState } from "react";
import Link from "next/link";
import { TIER_LIMITS, type TierName } from "@/lib/subscription/tiers";

// Tier display configuration
const TIERS: Array<{
  id: TierName;
  name: string;
  price: number;
  description: string;
  features: string[];
  highlight: boolean;
  cta: string;
  ctaHref: string;
}> = [
  {
    id: "FREE",
    name: "Free",
    price: 0,
    description: "Perfect for trying out AgentCEO",
    features: [
      "1 website",
      "Basic templates",
      "OpenAI only",
      "Community support",
    ],
    highlight: false,
    cta: "Get Started",
    ctaHref: "/auth/signup",
  },
  {
    id: "BASIC",
    name: "Basic",
    price: 19,
    description: "Great for small businesses",
    features: [
      "5 websites",
      "All templates",
      "OpenAI + Claude",
      "Email support",
    ],
    highlight: false,
    cta: "Subscribe",
    ctaHref: "#",
  },
  {
    id: "PRO",
    name: "Pro",
    price: 49,
    description: "Best for growing teams",
    features: [
      "20 websites",
      "All LLM providers",
      "AI Email Agent",
      "Priority support",
      "Advanced analytics",
    ],
    highlight: true,
    cta: "Subscribe",
    ctaHref: "#",
  },
  {
    id: "ENTERPRISE",
    name: "Enterprise",
    price: 199,
    description: "For large organizations",
    features: [
      "Unlimited websites",
      "All features included",
      "Custom domain",
      "Dedicated support",
      "Custom integrations",
      "SLA guarantee",
    ],
    highlight: false,
    cta: "Contact Sales",
    ctaHref: "mailto:sales@agentceo.dev",
  },
];

// Pricing card component
function PricingCard({
  tier,
  onSelect,
}: {
  tier: (typeof TIERS)[0];
  onSelect: (tierId: TierName) => void;
}) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <div
      className={`group relative rounded-2xl transition-all duration-500 ${
        tier.highlight
          ? "bg-gradient-to-b from-[#00d4ff]/10 via-[#0f0f0f] to-[#0f0f0f]"
          : "bg-[#0f0f0f]"
      }`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Border glow effect */}
      <div
        className={`absolute inset-0 rounded-2xl transition-all duration-500 ${
          tier.highlight
            ? "border-2 border-[#00d4ff]/50 shadow-[0_0_40px_rgba(0,212,255,0.2)]"
            : "border border-[#1a1a1a]"
        } ${isHovered && !tier.highlight ? "border-[#00d4ff]/30" : ""}`}
      />

      {/* Popular badge */}
      {tier.highlight && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 z-10">
          <div className="relative">
            <div className="absolute inset-0 bg-[#00d4ff] blur-md opacity-50" />
            <span className="relative block px-4 py-1 bg-[#00d4ff] text-[#0a0a0a] text-xs font-bold tracking-wider uppercase rounded-full">
              Most Popular
            </span>
          </div>
        </div>
      )}

      {/* Card content */}
      <div className="relative p-6 lg:p-8">
        {/* Tier name */}
        <div className="mb-6">
          <h3
            className={`text-xl font-bold tracking-tight ${
              tier.highlight ? "text-[#00d4ff]" : "text-white"
            }`}
          >
            {tier.name}
          </h3>
          <p className="mt-2 text-sm text-zinc-500">{tier.description}</p>
        </div>

        {/* Price */}
        <div className="mb-8">
          <div className="flex items-baseline gap-1">
            <span
              className={`text-5xl font-bold tracking-tight ${
                tier.highlight ? "text-white" : "text-white"
              }`}
            >
              ${tier.price}
            </span>
            <span className="text-zinc-500 text-lg">/month</span>
          </div>
          {tier.price > 0 && (
            <p className="mt-2 text-xs text-zinc-600">
              Billed monthly, cancel anytime
            </p>
          )}
        </div>

        {/* Features */}
        <ul className="space-y-3 mb-8">
          {tier.features.map((feature, index) => (
            <li key={index} className="flex items-start gap-3">
              <div
                className={`mt-0.5 flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center ${
                  tier.highlight
                    ? "bg-[#00d4ff]/20 text-[#00d4ff]"
                    : "bg-zinc-800 text-zinc-400"
                }`}
              >
                <svg
                  className="w-3 h-3"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={3}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </div>
              <span className="text-sm text-zinc-300">{feature}</span>
            </li>
          ))}
        </ul>

        {/* CTA Button */}
        {tier.id === "FREE" ? (
          <Link
            href={tier.ctaHref}
            className={`block w-full text-center py-3.5 px-6 rounded-xl font-semibold transition-all duration-300 ${
              tier.highlight
                ? "bg-[#00d4ff] text-[#0a0a0a] hover:bg-[#00ffea] hover:shadow-[0_0_30px_rgba(0,212,255,0.5)]"
                : "bg-zinc-800 text-white hover:bg-zinc-700"
            }`}
          >
            {tier.cta}
          </Link>
        ) : tier.id === "ENTERPRISE" ? (
          <a
            href={tier.ctaHref}
            className={`block w-full text-center py-3.5 px-6 rounded-xl font-semibold transition-all duration-300 ${
              tier.highlight
                ? "bg-[#00d4ff] text-[#0a0a0a] hover:bg-[#00ffea] hover:shadow-[0_0_30px_rgba(0,212,255,0.5)]"
                : "bg-zinc-800 text-white hover:bg-zinc-700"
            }`}
          >
            {tier.cta}
          </a>
        ) : (
          <button
            onClick={() => onSelect(tier.id)}
            className={`w-full py-3.5 px-6 rounded-xl font-semibold transition-all duration-300 ${
              tier.highlight
                ? "bg-[#00d4ff] text-[#0a0a0a] hover:bg-[#00ffea] hover:shadow-[0_0_30px_rgba(0,212,255,0.5)]"
                : "bg-zinc-800 text-white hover:bg-zinc-700"
            }`}
          >
            {tier.cta}
          </button>
        )}
      </div>
    </div>
  );
}

// Feature comparison row
function FeatureRow({
  feature,
  values,
}: {
  feature: string;
  values: (string | boolean)[];
}) {
  return (
    <tr className="border-b border-[#1a1a1a]/50">
      <td className="py-4 text-sm text-zinc-300">{feature}</td>
      {values.map((value, index) => (
        <td key={index} className="py-4 text-center">
          {typeof value === "boolean" ? (
            value ? (
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#00d4ff]/20 text-[#00d4ff]">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 13l4 4L19 7"
                  />
                </svg>
              </span>
            ) : (
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-zinc-800 text-zinc-600">
                <svg
                  className="w-4 h-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </span>
            )
          ) : (
            <span className="text-sm text-zinc-400">{value}</span>
          )}
        </td>
      ))}
    </tr>
  );
}

export default function PricingPage() {
  const [isLoading, setIsLoading] = useState<TierName | null>(null);

  const handleSelect = async (tierId: TierName) => {
    if (tierId === "FREE") return;

    setIsLoading(tierId);

    try {
      // TODO: Implement Stripe checkout
      // const response = await fetch('/api/checkout', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify({ tier: tierId }),
      // });
      // const { url } = await response.json();
      // window.location.href = url;

      console.log("Selected tier:", tierId);
      alert(
        `Stripe checkout for ${tierId} tier will be implemented. Price ID: ${TIER_LIMITS[tierId].price}`
      );
    } catch (error) {
      console.error("Checkout error:", error);
    } finally {
      setIsLoading(null);
    }
  };

  return (
    <main className="min-h-screen bg-[#0a0a0a] relative overflow-hidden">
      {/* Background grid pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(0,212,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(0,212,255,0.03)_1px,transparent_1px)] bg-[size:64px_64px]" />

      {/* Gradient orbs for depth */}
      <div className="absolute top-1/4 left-1/4 w-[600px] h-[600px] bg-[#00d4ff]/10 rounded-full blur-[150px] pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-[500px] h-[500px] bg-[#00ffea]/5 rounded-full blur-[128px] pointer-events-none" />

      {/* Content */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        {/* Header */}
        <div className="text-center mb-16">
          {/* Status indicator */}
          <div className="flex items-center justify-center gap-3 mb-6">
            <div className="w-2 h-2 rounded-full bg-[#00d4ff] shadow-[0_0_10px_#00d4ff] animate-pulse" />
            <span className="text-xs font-mono text-zinc-500 tracking-widest uppercase">
              Pricing Plans
            </span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-6">
            <span className="text-white">Simple, </span>
            <span className="text-[#00d4ff]">Transparent</span>
            <span className="text-white"> Pricing</span>
          </h1>

          <p className="text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto leading-relaxed">
            Choose the plan that fits your needs. All plans include core
            features with no hidden fees.
          </p>
        </div>

        {/* Pricing Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8 mb-20">
          {TIERS.map((tier) => (
            <PricingCard
              key={tier.id}
              tier={tier}
              onSelect={handleSelect}
            />
          ))}
        </div>

        {/* Feature Comparison Table */}
        <div className="mt-20">
          <h2 className="text-2xl sm:text-3xl font-bold text-white text-center mb-10">
            Compare <span className="text-[#00d4ff]">Features</span>
          </h2>

          <div className="relative overflow-x-auto rounded-2xl border border-[#1a1a1a] bg-[#0f0f0f]">
            <table className="w-full min-w-[640px]">
              <thead>
                <tr className="border-b border-[#1a1a1a]">
                  <th className="py-5 px-6 text-left text-sm font-semibold text-zinc-400">
                    Feature
                  </th>
                  {TIERS.map((tier) => (
                    <th
                      key={tier.id}
                      className={`py-5 px-4 text-center text-sm font-semibold ${
                        tier.highlight ? "text-[#00d4ff]" : "text-white"
                      }`}
                    >
                      {tier.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <FeatureRow
                  feature="Websites"
                  values={["1", "5", "20", "Unlimited"]}
                />
                <FeatureRow
                  feature="Templates"
                  values={["Basic", "All", "All", "All + Custom"]}
                />
                <FeatureRow
                  feature="OpenAI"
                  values={[true, true, true, true]}
                />
                <FeatureRow
                  feature="Claude"
                  values={[false, true, true, true]}
                />
                <FeatureRow
                  feature="Alibaba Qwen"
                  values={[false, false, true, true]}
                />
                <FeatureRow
                  feature="MiniMax"
                  values={[false, false, true, true]}
                />
                <FeatureRow
                  feature="Google Gemini"
                  values={[false, false, true, true]}
                />
                <FeatureRow
                  feature="AI Email Agent"
                  values={[false, false, true, true]}
                />
                <FeatureRow
                  feature="Custom Domain"
                  values={[false, false, false, true]}
                />
                <FeatureRow
                  feature="Priority Support"
                  values={[false, false, true, true]}
                />
                <FeatureRow
                  feature="Dedicated Support"
                  values={[false, false, false, true]}
                />
              </tbody>
            </table>
          </div>
        </div>

        {/* FAQ Section */}
        <div className="mt-20 max-w-3xl mx-auto">
          <h2 className="text-2xl sm:text-3xl font-bold text-white text-center mb-10">
            Frequently Asked <span className="text-[#00d4ff]">Questions</span>
          </h2>

          <div className="space-y-4">
            {[
              {
                q: "Can I change plans at any time?",
                a: "Yes, you can upgrade or downgrade your plan at any time. Upgrades take effect immediately with prorated billing, while downgrades take effect at the end of your billing cycle.",
              },
              {
                q: "What happens if I exceed my website limit?",
                a: "You won't be able to create new websites until you upgrade your plan or delete existing ones. Your existing websites will continue to work normally.",
              },
              {
                q: "Do you offer refunds?",
                a: "We offer a 14-day money-back guarantee for all paid plans. If you're not satisfied, contact our support team for a full refund.",
              },
              {
                q: "What payment methods do you accept?",
                a: "We accept all major credit cards (Visa, MasterCard, American Express) through Stripe. Enterprise customers can also pay via invoice.",
              },
            ].map((faq, index) => (
              <div
                key={index}
                className="p-6 rounded-xl border border-[#1a1a1a] bg-[#0f0f0f]"
              >
                <h3 className="text-lg font-semibold text-white mb-2">
                  {faq.q}
                </h3>
                <p className="text-zinc-400 text-sm leading-relaxed">
                  {faq.a}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* CTA Section */}
        <div className="mt-20 text-center">
          <div className="relative inline-block">
            <div className="absolute inset-0 bg-[#00d4ff]/20 blur-3xl" />
            <Link
              href="/dashboard"
              className="relative inline-flex items-center gap-2 px-8 py-4 bg-[#00d4ff] text-[#0a0a0a] font-semibold rounded-xl hover:bg-[#00ffea] transition-all duration-300 hover:shadow-[0_0_40px_rgba(0,212,255,0.5)]"
            >
              Get Started Now
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 7l5 5m0 0l-5 5m5-5H6"
                />
              </svg>
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom gradient fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#0a0a0a] to-transparent pointer-events-none" />
    </main>
  );
}