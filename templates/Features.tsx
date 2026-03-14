"use client";

import { useMounted } from "@/lib/hooks/useMounted";
import {
  LucideIcon,
  Zap,
  Shield,
  Rocket,
  Sparkles,
  Globe,
  Heart,
  Star,
  Users,
  Clock,
  Lock,
  Layers,
  MessageSquare,
  BarChart,
  Code,
  Database,
  Cloud,
  Cpu,
  Settings,
  Award,
  Target,
  CheckCircle
} from "lucide-react";

// Icon mapping for AI-generated schemas
const iconMap: Record<string, LucideIcon> = {
  zap: Zap,
  shield: Shield,
  rocket: Rocket,
  sparkles: Sparkles,
  globe: Globe,
  heart: Heart,
  star: Star,
  users: Users,
  clock: Clock,
  lock: Lock,
  layers: Layers,
  message: MessageSquare,
  chart: BarChart,
  code: Code,
  database: Database,
  cloud: Cloud,
  cpu: Cpu,
  settings: Settings,
  award: Award,
  target: Target,
  check: CheckCircle,
};

/**
 * Features Template Schema for AI Generation
 * 
 * @example
 * {
 *   title: "Why Choose Us",
 *   subtitle: "Powerful features designed for modern teams",
 *   variant: "default" | "cards" | "minimal" | "gradient",
 *   columns: 3,
 *   accentColor: "#00d4ff",
 *   features: [
 *     { icon: "zap", title: "Lightning Fast", description: "Optimized for speed" },
 *     { icon: "shield", title: "Secure", description: "Enterprise-grade security" },
 *     { icon: "rocket", title: "Scalable", description: "Grows with your business" }
 *   ]
 * }
 */
export interface FeatureItem {
  /** Icon name from lucide-react (zap, shield, rocket, etc.) */
  icon: string;
  /** Feature headline - keep it punchy (2-4 words) */
  title: string;
  /** Feature description - one compelling sentence */
  description: string;
  /** Optional custom icon color (hex) */
  iconColor?: string;
}

export interface FeaturesSchema {
  /** Section headline */
  title?: string;
  /** Section subtitle */
  subtitle?: string;
  /** Array of features (3-6 recommended) */
  features: FeatureItem[];
  /** Layout variant */
  variant?: "default" | "cards" | "minimal" | "gradient";
  /** Number of columns on desktop (2-4) */
  columns?: 2 | 3 | 4;
  /** Custom accent color (hex) */
  accentColor?: string;
  /** Enable hover animations */
  animated?: boolean;
  /** Show connecting lines between cards */
  connected?: boolean;
}

interface FeaturesProps extends FeaturesSchema {
  className?: string;
}

export default function Features({
  title,
  subtitle,
  features,
  variant = "default",
  columns = 3,
  accentColor = "#00d4ff",
  animated = true,
  connected = false,
  className = "",
}: FeaturesProps) {
  const mounted = useMounted();

  const gridCols = {
    2: "grid-cols-1 sm:grid-cols-2",
    3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
  };

  const renderIcon = (iconName: string, iconColor?: string) => {
    const IconComponent = iconMap[iconName] || Sparkles;
    const color = iconColor || accentColor;
    return <IconComponent className="w-6 h-6" style={{ color }} />;
  };

  const cardVariants = {
    default: `
      relative p-8 rounded-2xl
      bg-zinc-900/50 backdrop-blur-sm
      border border-zinc-800/50
      transition-all duration-500 ease-out
      hover:border-zinc-700/50 hover:bg-zinc-900/70
      group
    `,
    cards: `
      relative p-8 rounded-2xl
      bg-gradient-to-br from-zinc-900/80 to-zinc-900/40
      backdrop-blur-md
      border border-zinc-700/30
      shadow-xl shadow-black/20
      transition-all duration-500 ease-out
      hover:border-zinc-600/50 hover:shadow-2xl hover:shadow-black/30
      hover:-translate-y-1
      group
    `,
    minimal: `
      relative p-6
      transition-all duration-300 ease-out
      hover:bg-zinc-900/30
      group
    `,
    gradient: `
      relative p-8 rounded-2xl
      bg-gradient-to-br from-zinc-900/60 via-zinc-900/40 to-zinc-900/60
      backdrop-blur-md
      border border-zinc-700/20
      transition-all duration-500 ease-out
      hover:border-zinc-600/40
      group
      overflow-hidden
    `,
  };

  const renderFeature = (feature: FeatureItem, index: number) => {
    const delay = 100 + index * 100;
    
    return (
      <div
        key={index}
        className={`
          ${cardVariants[variant]}
          ${animated && mounted ? "opacity-100 translate-y-0" : animated ? "opacity-0 translate-y-8" : ""}
        `}
        style={{ transitionDelay: animated ? `${delay}ms` : "0ms" }}
      >
        {/* Gradient glow effect for gradient variant */}
        {variant === "gradient" && (
          <div 
            className="absolute -inset-px rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 blur-xl -z-10"
            style={{ background: `radial-gradient(circle at center, ${accentColor}20 0%, transparent 70%)` }}
          />
        )}

        {/* Top accent line for cards variant */}
        {variant === "cards" && (
          <div 
            className="absolute top-0 left-1/2 -translate-x-1/2 w-1/2 h-px rounded-full"
            style={{ background: `linear-gradient(90deg, transparent, ${accentColor}60, transparent)` }}
          />
        )}

        {/* Icon container */}
        <div 
          className={`
            inline-flex items-center justify-center w-12 h-12 rounded-xl mb-5
            transition-transform duration-300 group-hover:scale-110
            ${variant === "minimal" ? "bg-transparent" : ""}
          `}
          style={{ 
            background: variant === "minimal" ? "transparent" : `linear-gradient(135deg, ${accentColor}20 0%, ${accentColor}10 100%)`,
            border: variant === "minimal" ? "none" : `1px solid ${accentColor}20`
          }}
        >
          {renderIcon(feature.icon, feature.iconColor)}
        </div>

        {/* Title */}
        <h3 
          className="text-lg font-semibold text-white mb-2 tracking-tight transition-colors duration-300 group-hover:text-white"
        >
          {feature.title}
        </h3>

        {/* Description */}
        <p className="text-sm text-zinc-400 leading-relaxed font-light">
          {feature.description}
        </p>

        {/* Hover accent */}
        <div 
          className="absolute bottom-0 left-0 right-0 h-px opacity-0 group-hover:opacity-100 transition-opacity duration-500"
          style={{ background: `linear-gradient(90deg, transparent, ${accentColor}40, transparent)` }}
        />
      </div>
    );
  };

  return (
    <section className={`relative py-24 lg:py-32 overflow-hidden ${className}`}>
      {/* Atmospheric Background Elements */}
      <div className="absolute inset-0 pointer-events-none">
        {/* Gradient mesh - center */}
        <div 
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] rounded-full opacity-10 blur-[120px]"
          style={{ background: `radial-gradient(circle, ${accentColor}30 0%, transparent 70%)` }}
        />

        {/* Grid pattern overlay */}
        <div 
          className="absolute inset-0 opacity-[0.02]"
          style={{
            backgroundImage: `
              linear-gradient(${accentColor}15 1px, transparent 1px),
              linear-gradient(90deg, ${accentColor}15 1px, transparent 1px)
            `,
            backgroundSize: '80px 80px'
          }}
        />

        {/* Noise texture */}
        <div 
          className="absolute inset-0 opacity-[0.12] mix-blend-overlay"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`
          }}
        />
      </div>

      {/* Main Content Container */}
      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        {(title || subtitle) && (
          <div className="text-center mb-16 lg:mb-20">
            {title && (
              <h2 
                className={`
                  text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-white
                  transition-all duration-700 ease-out
                  ${animated && mounted ? "opacity-100 translate-y-0" : animated ? "opacity-0 translate-y-8" : ""}
                `}
                style={{ transitionDelay: animated ? "0ms" : "0ms" }}
              >
                {title}
              </h2>
            )}
            {subtitle && (
              <p 
                className={`
                  mt-4 text-lg sm:text-xl text-zinc-400 max-w-2xl mx-auto font-light
                  transition-all duration-700 ease-out
                  ${animated && mounted ? "opacity-100 translate-y-0" : animated ? "opacity-0 translate-y-8" : ""}
                `}
                style={{ transitionDelay: animated ? "100ms" : "0ms" }}
              >
                {subtitle}
              </p>
            )}
          </div>
        )}

        {/* Features Grid */}
        <div className={`grid ${gridCols[columns]} gap-6 lg:gap-8`}>
          {features.map((feature, index) => renderFeature(feature, index))}
        </div>

        {/* Connecting lines (optional) */}
        {connected && features.length > 1 && (
          <svg 
            className="absolute inset-0 w-full h-full pointer-events-none z-0 hidden lg:block"
            style={{ opacity: 0.1 }}
          >
            {/* Lines would be drawn here based on feature positions */}
          </svg>
        )}

        {/* Bottom accent line */}
        <div 
          className={`
            mt-20 h-px w-full max-w-md mx-auto
            transition-all duration-1000 ease-out
            ${animated && mounted ? "opacity-100" : animated ? "opacity-0" : ""}
          `}
          style={{ 
            transitionDelay: animated ? "600ms" : "0ms",
            background: `linear-gradient(90deg, transparent, ${accentColor}40, transparent)`
          }}
        />
      </div>
    </section>
  );
}