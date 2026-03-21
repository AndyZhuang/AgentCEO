// Template exports
export { default as Hero, type HeroSchema } from "./Hero";
export { default as Features, type FeaturesSchema } from "./Features";
export { default as Contact, type ContactSchema } from "./Contact";
export { default as Pricing, type PricingSchema, type PricingTier } from "./Pricing";
export { default as FAQ, type FAQSchema, type FAQItem } from "./FAQ";
export { default as Testimonials, type TestimonialsSchema, type Testimonial } from "./Testimonials";

// Template registry for AI generation
export const TEMPLATE_REGISTRY = {
  hero: {
    name: "Hero",
    description: "Landing page hero section with headline, CTA, and optional background",
    requiredProps: ["title"],
  },
  features: {
    name: "Features",
    description: "Grid of feature cards with icons and descriptions",
    requiredProps: ["features"],
  },
  contact: {
    name: "Contact",
    description: "Contact form with name, email, and message fields",
    requiredProps: [],
  },
  pricing: {
    name: "Pricing",
    description: "Pricing tier cards with features and monthly/yearly toggle",
    requiredProps: ["tiers"],
  },
  faq: {
    name: "FAQ",
    description: "Accordion-style frequently asked questions",
    requiredProps: ["items"],
  },
  testimonials: {
    name: "Testimonials",
    description: "Customer testimonial cards with quotes and ratings",
    requiredProps: ["testimonials"],
  },
} as const;

export type TemplateName = keyof typeof TEMPLATE_REGISTRY;