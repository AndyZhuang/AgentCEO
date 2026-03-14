/**
 * Template Validation Utilities
 * 
 * Provides validation functions for AI-generated template content.
 * Returns typed data or detailed error information.
 */

import { z } from "zod";
import {
  heroSchema,
  featuresSchema,
  contactSchema,
  pageSchema,
  templateSchemas,
  type HeroSchemaType,
  type FeaturesSchemaType,
  type ContactSchemaType,
  type PageSchemaType,
  type TemplateName,
} from "./schemas";

// ============================================================================
// Validation Result Types
// ============================================================================

/**
 * Success result from validation
 */
export interface ValidationSuccess<T> {
  success: true;
  data: T;
}

/**
 * Error result from validation
 */
export interface ValidationError {
  success: false;
  errors: ValidationErrorItem[];
}

/**
 * Individual validation error
 */
export interface ValidationErrorItem {
  path: string;
  message: string;
  code: string;
}

export type ValidationResult<T> = ValidationSuccess<T> | ValidationError;

// ============================================================================
// Core Validation Functions
// ============================================================================

/**
 * Validate hero template content
 * 
 * @example
 * const result = validateHero(aiGeneratedContent);
 * if (result.success) {
 *   // result.data is typed as HeroSchemaType
 * } else {
 *   // result.errors contains validation errors
 * }
 */
export function validateHero(data: unknown): ValidationResult<HeroSchemaType> {
  return validateWithSchema(heroSchema, data);
}

/**
 * Validate features template content
 * 
 * @example
 * const result = validateFeatures(aiGeneratedContent);
 * if (result.success) {
 *   // result.data is typed as FeaturesSchemaType
 * } else {
 *   // result.errors contains validation errors
 * }
 */
export function validateFeatures(data: unknown): ValidationResult<FeaturesSchemaType> {
  return validateWithSchema(featuresSchema, data);
}

/**
 * Validate contact template content
 * 
 * @example
 * const result = validateContact(aiGeneratedContent);
 * if (result.success) {
 *   // result.data is typed as ContactSchemaType
 * } else {
 *   // result.errors contains validation errors
 * }
 */
export function validateContact(data: unknown): ValidationResult<ContactSchemaType> {
  return validateWithSchema(contactSchema, data);
}

/**
 * Validate a complete page with multiple sections
 * 
 * @example
 * const result = validatePage({
 *   hero: { title: "Welcome" },
 *   features: { features: [...] }
 * });
 */
export function validatePage(data: unknown): ValidationResult<PageSchemaType> {
  return validateWithSchema(pageSchema, data);
}

/**
 * Validate any template by name
 * 
 * @example
 * const result = validateTemplate("hero", aiGeneratedContent);
 */
export function validateTemplate(
  name: TemplateName,
  data: unknown
): ValidationResult<HeroSchemaType | FeaturesSchemaType | ContactSchemaType> {
  const schema = templateSchemas[name];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return validateWithSchema(schema as any, data);
}

// ============================================================================
// Internal Validation Helper
// ============================================================================

/**
 * Generic validation function that transforms Zod errors into a friendly format
 */
function validateWithSchema<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): ValidationResult<T> {
  const result = schema.safeParse(data);
  
  if (result.success) {
    return {
      success: true,
      data: result.data,
    };
  }
  
  // Transform Zod errors into a more friendly format
  const errors: ValidationErrorItem[] = result.error.issues.map((issue) => ({
    path: issue.path.join(".") || "root",
    message: issue.message,
    code: issue.code,
  }));
  
  return {
    success: false,
    errors,
  };
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Check if a validation result is successful
 */
export function isValid<T>(result: ValidationResult<T>): result is ValidationSuccess<T> {
  return result.success === true;
}

/**
 * Check if a validation result has errors
 */
export function hasErrors<T>(result: ValidationResult<T>): result is ValidationError {
  return result.success === false;
}

/**
 * Get error messages as a flat array
 */
export function getErrorMessages(result: ValidationError): string[] {
  return result.errors.map((e) => `${e.path}: ${e.message}`);
}

/**
 * Get errors formatted as a single string
 */
export function formatErrors(result: ValidationError, separator = "\n"): string {
  return getErrorMessages(result).join(separator);
}

/**
 * Validate and throw on error (useful for critical paths)
 * 
 * @throws Error with formatted validation errors
 */
export function validateOrThrow<T>(
  schema: z.ZodSchema<T>,
  data: unknown
): T {
  const result = validateWithSchema(schema, data);
  
  if (result.success) {
    return result.data;
  }
  
  // At this point, result is ValidationError
  const errorMessages = (result as ValidationError).errors.map((e) => `${e.path}: ${e.message}`);
  throw new Error(
    `Validation failed:\n${errorMessages.join("\n")}`
  );
}

// ============================================================================
// Partial Validation for AI Streaming
// ============================================================================

/**
 * Validate partial data (useful during AI streaming)
 * Returns valid fields and errors for invalid/missing fields
 */
export function validatePartial(
  name: TemplateName,
  data: unknown
): { valid: Partial<HeroSchemaType | FeaturesSchemaType | ContactSchemaType>; errors: ValidationErrorItem[] } {
  const schema = templateSchemas[name];
  const shape = schema._def.shape || {};
  
  const valid: Record<string, unknown> = {};
  const errors: ValidationErrorItem[] = [];
  
  if (typeof data !== "object" || data === null) {
    return { valid: {}, errors: [{ path: "root", message: "Expected an object", code: "invalid_type" }] };
  }
  
  const inputData = data as Record<string, unknown>;
  
  for (const [key, fieldSchema] of Object.entries(shape)) {
    if (key in inputData) {
      const fieldResult = (fieldSchema as z.ZodSchema).safeParse(inputData[key]);
      if (fieldResult.success) {
        valid[key] = fieldResult.data;
      } else {
        const fieldErrors = fieldResult.error.issues.map((issue) => ({
          path: `${key}.${issue.path.join(".")}`,
          message: issue.message,
          code: issue.code,
        }));
        errors.push(...fieldErrors);
      }
    }
  }
  
  return { valid, errors };
}

// ============================================================================
// Default Values
// ============================================================================

/**
 * Default values for hero template
 */
export const heroDefaults: HeroSchemaType = {
  title: "Welcome",
  ctaText: "Get Started",
  ctaLink: "#",
  backgroundOverlay: "dark",
  variant: "default",
  accentColor: "#00d4ff",
};

/**
 * Default values for features template
 */
export const featuresDefaults: FeaturesSchemaType = {
  features: [],
  variant: "default",
  columns: 3,
  accentColor: "#00d4ff",
  animated: true,
  connected: false,
};

/**
 * Default values for contact template
 */
export const contactDefaults: ContactSchemaType = {
  title: "Get in Touch",
  variant: "default",
  accentColor: "#00d4ff",
  submitText: "Send Message",
  successMessage: "Thank you for your message! We'll get back to you soon.",
  showContactInfo: true,
};

/**
 * Merge defaults with validated data
 */
export function mergeWithDefaults<T extends object>(
  defaults: T,
  data: Partial<T>
): T {
  return { ...defaults, ...data };
}