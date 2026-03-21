/**
 * Zod Schemas for AI-Generated Template Content
 * 
 * These schemas validate AI-generated content before rendering.
 * Each schema corresponds to a template component's props interface.
 */

import { z } from "zod";

// ============================================================================
// Hero Template Schema
// ============================================================================

/**
 * Validates hero section content from AI generation
 * 
 * @example
 * const result = heroSchema.parse({
 *   title: "Build the Future",
 *   subtitle: "Transform your workflow",
 *   ctaText: "Get Started",
 *   ctaLink: "/signup"
 * });
 */
export const heroSchema = z.object({
  /** Main headline - required, 3-6 words ideal */
  title: z.string().min(1, "Title is required").max(100, "Title too long"),
  
  /** Supporting text - one compelling sentence */
  subtitle: z.string().max(200, "Subtitle too long").optional(),
  
  /** Primary CTA button text */
  ctaText: z.string().max(50, "CTA text too long").optional(),
  
  /** Primary CTA link destination */
  ctaLink: z.string().max(200, "CTA link too long").optional(),
  
  /** Secondary CTA button text */
  secondaryCtaText: z.string().max(50, "Secondary CTA text too long").optional(),
  
  /** Secondary CTA link destination */
  secondaryCtaLink: z.string().max(200, "Secondary CTA link too long").optional(),
  
  /** Background image URL */
  backgroundImage: z.string().url("Invalid background image URL").optional(),
  
  /** Overlay style for background image */
  backgroundOverlay: z.enum(["dark", "gradient", "none"]).optional(),
  
  /** Layout variant */
  variant: z.enum(["default", "centered", "split"]).optional(),
  
  /** Custom accent color (hex format) */
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid hex color").optional(),
  
  /** Optional badge/announcement text */
  badge: z.string().max(50, "Badge text too long").optional(),
  
  /** Optional badge link */
  badgeLink: z.string().max(200, "Badge link too long").optional(),
});

export type HeroSchemaType = z.infer<typeof heroSchema>;

// ============================================================================
// Features Template Schema
// ============================================================================

/**
 * Valid icon names from lucide-react
 */
export const validIcons = [
  "zap", "shield", "rocket", "sparkles", "globe", "heart", "star",
  "users", "clock", "lock", "layers", "message", "chart", "code",
  "database", "cloud", "cpu", "settings", "award", "target", "check"
] as const;

/**
 * Single feature item schema
 */
export const featureItemSchema = z.object({
  /** Icon name from lucide-react */
  icon: z.enum(validIcons, {
    message: `Invalid icon. Must be one of: ${validIcons.join(", ")}`
  }),
  
  /** Feature headline - 2-4 words */
  title: z.string().min(1, "Feature title is required").max(50, "Feature title too long"),
  
  /** Feature description - one compelling sentence */
  description: z.string().min(1, "Feature description is required").max(200, "Feature description too long"),
  
  /** Optional custom icon color (hex format) */
  iconColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid hex color").optional(),
});

export type FeatureItemType = z.infer<typeof featureItemSchema>;

/**
 * Validates features section content from AI generation
 * 
 * @example
 * const result = featuresSchema.parse({
 *   title: "Why Choose Us",
 *   features: [
 *     { icon: "zap", title: "Fast", description: "Lightning quick" }
 *   ]
 * });
 */
export const featuresSchema = z.object({
  /** Section headline */
  title: z.string().max(100, "Title too long").optional(),
  
  /** Section subtitle */
  subtitle: z.string().max(200, "Subtitle too long").optional(),
  
  /** Array of features (3-6 recommended) */
  features: z.array(featureItemSchema)
    .min(1, "At least one feature is required")
    .max(6, "Maximum 6 features allowed"),
  
  /** Layout variant */
  variant: z.enum(["default", "cards", "minimal", "gradient"]).optional(),
  
  /** Number of columns on desktop (2-4) */
  columns: z.union([z.literal(2), z.literal(3), z.literal(4)]).optional(),
  
  /** Custom accent color (hex format) */
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid hex color").optional(),
  
  /** Enable hover animations */
  animated: z.boolean().optional(),
  
  /** Show connecting lines between cards */
  connected: z.boolean().optional(),
});

export type FeaturesSchemaType = z.infer<typeof featuresSchema>;

// ============================================================================
// Contact Template Schema
// ============================================================================

/**
 * Validates contact section content from AI generation
 * 
 * @example
 * const result = contactSchema.parse({
 *   title: "Get in Touch",
 *   submitText: "Send Message",
 *   contactEmail: "hello@example.com"
 * });
 */
export const contactSchema = z.object({
  /** Section headline */
  title: z.string().max(100, "Title too long").optional(),
  
  /** Section subtitle */
  subtitle: z.string().max(200, "Subtitle too long").optional(),
  
  /** Layout variant */
  variant: z.enum(["default", "split", "minimal"]).optional(),
  
  /** Custom accent color (hex format) */
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid hex color").optional(),
  
  /** Submit button text */
  submitText: z.string().max(50, "Submit text too long").optional(),
  
  /** Success message after submission */
  successMessage: z.string().max(200, "Success message too long").optional(),
  
  /** Show social/contact info sidebar */
  showContactInfo: z.boolean().optional(),
  
  /** Contact email to display */
  contactEmail: z.string().email("Invalid email address").optional(),
  
  /** Contact phone to display */
  contactPhone: z.string().max(50, "Phone number too long").optional(),
  
  /** Company address */
  address: z.string().max(200, "Address too long").optional(),
});

export type ContactSchemaType = z.infer<typeof contactSchema>;

// ============================================================================
// Pricing Template Schema
// ============================================================================

const pricingTierSchema = z.object({
  name: z.string().min(1).max(50),
  price: z.number().min(0),
  features: z.array(z.string()).min(1).max(10),
  ctaText: z.string().max(50).optional(),
  ctaLink: z.string().max(200).optional(),
  highlighted: z.boolean().optional(),
  badge: z.string().max(30).optional(),
});

export const pricingSchema = z.object({
  title: z.string().max(100).optional(),
  subtitle: z.string().max(200).optional(),
  tiers: z.array(pricingTierSchema).min(1).max(4),
  showYearlyToggle: z.boolean().optional(),
  yearlyDiscount: z.number().min(0).max(0.5).optional(),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

export type PricingSchemaType = z.infer<typeof pricingSchema>;

// ============================================================================
// FAQ Template Schema
// ============================================================================

const faqItemSchema = z.object({
  question: z.string().min(1).max(200),
  answer: z.string().min(1).max(1000),
});

export const faqSchema = z.object({
  title: z.string().max(100).optional(),
  subtitle: z.string().max(200).optional(),
  items: z.array(faqItemSchema).min(1).max(20),
  columns: z.union([z.literal(1), z.literal(2)]).optional(),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

export type FAQSchemaType = z.infer<typeof faqSchema>;

// ============================================================================
// Testimonials Template Schema
// ============================================================================

const testimonialSchema = z.object({
  quote: z.string().min(1).max(500),
  author: z.string().min(1).max(100),
  role: z.string().max(50).optional(),
  company: z.string().max(100).optional(),
  avatar: z.string().url().optional(),
  rating: z.number().min(1).max(5).optional(),
});

export const testimonialsSchema = z.object({
  title: z.string().max(100).optional(),
  subtitle: z.string().max(200).optional(),
  testimonials: z.array(testimonialSchema).min(1).max(6),
  variant: z.enum(["cards", "carousel"]).optional(),
  accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
});

export type TestimonialsSchemaType = z.infer<typeof testimonialsSchema>;

// ============================================================================
// Combined Schema for Full Page Generation
// ============================================================================

export const pageSchema = z.object({
  hero: heroSchema.optional(),
  features: featuresSchema.optional(),
  contact: contactSchema.optional(),
  pricing: pricingSchema.optional(),
  faq: faqSchema.optional(),
  testimonials: testimonialsSchema.optional(),
});

export type PageSchemaType = z.infer<typeof pageSchema>;

// ============================================================================
// Schema Registry for Dynamic Lookup
// ============================================================================

export const templateSchemas = {
  hero: heroSchema,
  features: featuresSchema,
  contact: contactSchema,
  pricing: pricingSchema,
  faq: faqSchema,
  testimonials: testimonialsSchema,
} as const;

export type TemplateName = keyof typeof templateSchemas;

export function getSchema(name: TemplateName) {
  return templateSchemas[name];
}
