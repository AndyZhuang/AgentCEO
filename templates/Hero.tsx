"use client";

import Link from "next/link";
import { useMounted } from "@/lib/hooks/useMounted";

/**
 * Hero Template Schema for AI Generation
 * 
 * @example
 * {
 *   title: "Build the Future",
 *   subtitle: "Transform your workflow with AI-powered automation",
 *   ctaText: "Get Started",
 *   ctaLink: "/signup",
 *   secondaryCtaText: "Learn More",
 *   secondaryCtaLink: "/about",
 *   backgroundImage: "/images/hero-bg.jpg",
 *   backgroundOverlay: "dark",
 *   variant: "default" | "centered" | "split",
 *   accentColor: "#00d4ff"
 * }
 */
export interface HeroSchema {
  /** Main headline - keep it punchy (3-6 words ideal) */
  title: string;
  /** Supporting text - one compelling sentence */
  subtitle?: string;
  /** Primary CTA button text */
  ctaText?: string;
  /** Primary CTA link destination */
  ctaLink?: string;
  /** Secondary CTA button text */
  secondaryCtaText?: string;
  /** Secondary CTA link destination */
  secondaryCtaLink?: string;
  /** Background image URL (optional) */
  backgroundImage?: string;
  /** Overlay style for background image */
  backgroundOverlay?: "dark" | "gradient" | "none";
  /** Layout variant */
  variant?: "default" | "centered" | "split";
  /** Custom accent color (hex) */
  accentColor?: string;
  /** Optional badge/announcement text */
  badge?: string;
  /** Optional badge link */
  badgeLink?: string;
}

interface HeroProps extends HeroSchema {
  className?: string;
}

export default function Hero({
  title,
  subtitle,
  ctaText = "Get Started",
  ctaLink = "#",
  secondaryCtaText,
  secondaryCtaLink = "#",
  backgroundImage,
  backgroundOverlay = "dark",
  variant = "default",
  accentColor = "#00d4ff",
  badge,
  badgeLink,
  className = "",
}: HeroProps) {
  const mounted = useMounted();

  const overlayStyles = {
    dark: "bg-black/70",
    gradient: "bg-gradient-to-b from-black/50 via-black/70 to-[#0a0a0a]",
    none: "",
  };

  const baseClasses = `
    relative min-h-[90vh] flex items-center overflow-hidden
    ${className}
  `;

  const renderContent = () => (
    <>
      {/* Atmospheric Background Elements */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Gradient mesh - top right */}
        <div 
          className="absolute -top-1/4 -right-1/4 w-[600px] h-[600px] rounded-full opacity-20 blur-[100px]"
          style={{ background: `radial-gradient(circle, ${accentColor}40 0%, transparent 70%)` }}
        />
        
        {/* Gradient mesh - bottom left */}
        <div 
          className="absolute -bottom-1/4 -left-1/4 w-[500px] h-[500px] rounded-full opacity-15 blur-[80px]"
          style={{ background: `radial-gradient(circle, ${accentColor}30 0%, transparent 70%)` }}
        />

        {/* Grid pattern overlay */}
        <div 
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `
              linear-gradient(${accentColor}20 1px, transparent 1px),
              linear-gradient(90deg, ${accentColor}20 1px, transparent 1px)
            `,
            backgroundSize: '60px 60px'
          }}
        />

        {/* Noise texture */}
        <div className="absolute inset-0 opacity-[0.15] mix-blend-overlay" 
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`
          }}
        />
      </div>

      {/* Background Image Layer */}
      {backgroundImage && (
        <div className="absolute inset-0">
          <div 
            className="absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: `url(${backgroundImage})` }}
          />
          <div className={`absolute inset-0 ${overlayStyles[backgroundOverlay]}`} />
        </div>
      )}

      {/* Main Content Container */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32">
        <div className={`
          ${variant === "centered" ? "text-center max-w-4xl mx-auto" : ""}
          ${variant === "split" ? "grid lg:grid-cols-2 gap-12 lg:gap-20 items-center" : ""}
        `}>
          {/* Badge */}
          {badge && (
            <div 
              className={`
                mb-6 transition-all duration-700 ease-out
                ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4"}
              `}
              style={{ transitionDelay: "100ms" }}
            >
              {badgeLink ? (
                <Link 
                  href={badgeLink}
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-sm font-medium tracking-wide backdrop-blur-sm transition-all duration-300 hover:scale-105"
                  style={{ 
                    borderColor: `${accentColor}40`,
                    color: accentColor,
                    background: `${accentColor}10`
                  }}
                >
                  <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: accentColor }} />
                  {badge}
                  <span className="text-xs opacity-60">→</span>
                </Link>
              ) : (
                <span 
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border text-sm font-medium tracking-wide backdrop-blur-sm"
                  style={{ 
                    borderColor: `${accentColor}40`,
                    color: accentColor,
                    background: `${accentColor}10`
                  }}
                >
                  <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: accentColor }} />
                  {badge}
                </span>
              )}
            </div>
          )}

          {/* Title */}
          <h1 
            className={`
              text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight leading-[1.1]
              transition-all duration-700 ease-out
              ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}
              ${variant === "centered" ? "text-center" : ""}
            `}
            style={{ transitionDelay: "200ms" }}
          >
            <span className="block text-white">{title}</span>
          </h1>

          {/* Subtitle */}
          {subtitle && (
            <p 
              className={`
                mt-6 text-lg sm:text-xl lg:text-2xl text-zinc-400 max-w-2xl
                leading-relaxed font-light
                transition-all duration-700 ease-out
                ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}
                ${variant === "centered" ? "mx-auto text-center" : ""}
              `}
              style={{ transitionDelay: "400ms" }}
            >
              {subtitle}
            </p>
          )}

          {/* CTA Buttons */}
          <div 
            className={`
              mt-10 flex flex-col sm:flex-row gap-4
              transition-all duration-700 ease-out
              ${mounted ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"}
              ${variant === "centered" ? "justify-center" : ""}
            `}
            style={{ transitionDelay: "600ms" }}
          >
            {/* Primary CTA */}
            {ctaText && (
              <Link
                href={ctaLink}
                className="group relative inline-flex items-center justify-center px-8 py-4 text-base font-semibold tracking-wide overflow-hidden rounded-lg transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
                style={{ 
                  background: `linear-gradient(135deg, ${accentColor} 0%, ${accentColor}dd 100%)`,
                  color: "#0a0a0a"
                }}
              >
                {/* Animated background shimmer */}
                <span 
                  className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500"
                  style={{
                    background: `linear-gradient(90deg, transparent, rgba(255,255,255,0.3), transparent)`,
                    transform: "translateX(-100%)",
                    animation: "shimmer 2s infinite"
                  }}
                />
                <span className="relative z-10 flex items-center gap-2">
                  {ctaText}
                  <svg 
                    className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" 
                    fill="none" 
                    viewBox="0 0 24 24" 
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </span>
              </Link>
            )}

            {/* Secondary CTA */}
            {secondaryCtaText && (
              <Link
                href={secondaryCtaLink}
                className="group inline-flex items-center justify-center px-8 py-4 text-base font-semibold tracking-wide rounded-lg border transition-all duration-300 hover:scale-[1.02] active:scale-[0.98]"
                style={{ 
                  borderColor: `${accentColor}40`,
                  color: accentColor
                }}
              >
                <span className="flex items-center gap-2">
                  {secondaryCtaText}
                  <svg 
                    className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" 
                    fill="none" 
                    viewBox="0 0 24 24" 
                    stroke="currentColor"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </span>
              </Link>
            )}
          </div>

          {/* Decorative accent line */}
          <div 
            className={`
              mt-16 h-px w-full max-w-md
              transition-all duration-1000 ease-out
              ${mounted ? "opacity-100" : "opacity-0"}
              ${variant === "centered" ? "mx-auto" : ""}
            `}
            style={{ 
              transitionDelay: "800ms",
              background: `linear-gradient(90deg, transparent, ${accentColor}60, transparent)`
            }}
          />
        </div>
      </div>

      {/* Bottom gradient fade */}
      <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-[#0a0a0a] to-transparent pointer-events-none" />

      {/* CSS Keyframes for shimmer animation */}
      <style jsx>{`
        @keyframes shimmer {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(100%); }
        }
      `}</style>
    </>
  );

  return <section className={baseClasses}>{renderContent()}</section>;
}