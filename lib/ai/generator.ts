/**
 * Website Generation Engine
 * 
 * Connects user prompt input to AI generation to validated template data.
 * Pipeline: user prompt → OpenAI → schema validation → template data
 */

import {
  OpenAIClientError,
  getOpenAIClient,
  estimateTokensFromText,
  estimateCost,
  getDefaultModel,
  type OpenAIModel,
  type CompletionOptions,
  type UsageStats,
} from "./openai";
import {
  validateHero,
  validateFeatures,
  validateContact,
  validatePartial,
  mergeWithDefaults,
  heroDefaults,
  featuresDefaults,
  contactDefaults,
  type ValidationError,
} from "./validator";
import {
  type HeroSchemaType,
  type FeaturesSchemaType,
  type ContactSchemaType,
  type PageSchemaType,
  type TemplateName,
} from "./schemas";

// ============================================================================
// Types & Interfaces
// ============================================================================

/**
 * Result of a successful website generation
 */
export interface GenerationSuccess {
  success: true;
  data: PageSchemaType;
  usage: UsageStats;
  model: OpenAIModel;
}

/**
 * Result of a failed website generation
 */
export interface GenerationFailure {
  success: false;
  error: string;
  partialData?: Partial<PageSchemaType>;
  validationErrors?: ValidationError["errors"];
  usage?: UsageStats;
}

/**
 * Result of partial generation (some sections succeeded, some failed)
 */
export interface GenerationPartial {
  success: true;
  partial: true;
  data: PageSchemaType;
  failedSections: string[];
  usage: UsageStats;
  model: OpenAIModel;
}

export type GenerationResult = GenerationSuccess | GenerationFailure | GenerationPartial;

/**
 * Options for website generation
 */
export interface GenerationOptions {
  /** Override default model */
  model?: OpenAIModel;
  /** Temperature for generation (0-2) */
  temperature?: number;
  /** Maximum tokens for response */
  maxTokens?: number;
  /** Tenant ID for rate limiting */
  tenantId?: string;
  /** Include hero section */
  includeHero?: boolean;
  /** Include features section */
  includeFeatures?: boolean;
  /** Include contact section */
  includeContact?: boolean;
  /** Custom system prompt additions */
  customPrompt?: string;
  /** Retry configuration */
  retryConfig?: CompletionOptions["retryConfig"];
}

/**
 * Internal structure for parsed AI response
 */
interface ParsedAIResponse {
  hero?: unknown;
  features?: unknown;
  contact?: unknown;
}

// ============================================================================
// System Prompts
// ============================================================================

/**
 * Base system prompt for website generation
 */
const BASE_SYSTEM_PROMPT = `You are an expert website content generator. Your task is to generate structured, professional website content based on user descriptions.

IMPORTANT RULES:
1. Generate content that is concise, professional, and engaging
2. Use clear, action-oriented language
3. Keep titles short (3-6 words ideal)
4. Keep descriptions to one compelling sentence
5. Use valid hex colors for accentColor (e.g., "#00d4ff")
6. Only use icons from this list: zap, shield, rocket, sparkles, globe, heart, star, users, clock, lock, layers, message, chart, code, database, cloud, cpu, settings, award, target, check
7. Ensure all URLs are valid (use relative paths like "/signup" or full URLs)
8. Respond ONLY with valid JSON matching the schema exactly`;

/**
 * JSON schema description for the AI
 */
const OUTPUT_SCHEMA_DESCRIPTION = `
Your response must be a JSON object with the following structure:

{
  "hero": {
    "title": "string (required, 3-6 words, max 100 chars)",
    "subtitle": "string (optional, max 200 chars)",
    "ctaText": "string (optional, max 50 chars)",
    "ctaLink": "string (optional, max 200 chars)",
    "secondaryCtaText": "string (optional, max 50 chars)",
    "secondaryCtaLink": "string (optional, max 200 chars)",
    "backgroundImage": "string (optional, valid URL)",
    "backgroundOverlay": "dark | gradient | none (optional)",
    "variant": "default | centered | split (optional)",
    "accentColor": "string (optional, hex color like #00d4ff)",
    "badge": "string (optional, max 50 chars)",
    "badgeLink": "string (optional, max 200 chars)"
  },
  "features": {
    "title": "string (optional, max 100 chars)",
    "subtitle": "string (optional, max 200 chars)",
    "features": [
      {
        "icon": "zap | shield | rocket | sparkles | globe | heart | star | users | clock | lock | layers | message | chart | code | database | cloud | cpu | settings | award | target | check",
        "title": "string (required, max 50 chars)",
        "description": "string (required, max 200 chars)",
        "iconColor": "string (optional, hex color)"
      }
    ],
    "variant": "default | cards | minimal | gradient (optional)",
    "columns": 2 | 3 | 4 (optional)",
    "accentColor": "string (optional, hex color)",
    "animated": "boolean (optional)",
    "connected": "boolean (optional)"
  },
  "contact": {
    "title": "string (optional, max 100 chars)",
    "subtitle": "string (optional, max 200 chars)",
    "variant": "default | split | minimal (optional)",
    "accentColor": "string (optional, hex color)",
    "submitText": "string (optional, max 50 chars)",
    "successMessage": "string (optional, max 200 chars)",
    "showContactInfo": "boolean (optional)",
    "contactEmail": "string (optional, valid email)",
    "contactPhone": "string (optional, max 50 chars)",
    "address": "string (optional, max 200 chars)"
  }
}

All sections (hero, features, contact) are optional. Include only what makes sense for the user's request.`;

/**
 * Build the complete system prompt
 */
function buildSystemPrompt(options: GenerationOptions): string {
  let prompt = BASE_SYSTEM_PROMPT;
  
  prompt += "\n\n" + OUTPUT_SCHEMA_DESCRIPTION;
  
  const sections: string[] = [];

  if (options.includeHero !== false) sections.push("hero");
  if (options.includeFeatures !== false) sections.push("features");
  if (options.includeContact !== false) sections.push("contact");
  
  if (sections.length > 0) {
    prompt += `\n\nFocus on generating these sections: ${sections.join(", ")}.`;
  }
  
  if (options.customPrompt) {
    prompt += `\n\nAdditional instructions: ${options.customPrompt}`;
  }
  
  return prompt;
}

// ============================================================================
// Response Parsing
// ============================================================================

/**
 * Parse JSON from AI response, handling markdown code blocks
 */
function parseAIResponse(response: string): ParsedAIResponse | null {
  const jsonMatch = response.match(/```(?:json)?\s*([\s\S]*?)```/);
  const jsonStr = jsonMatch ? jsonMatch[1].trim() : response.trim();
  
  try {
    return JSON.parse(jsonStr);
  } catch {
    const objectMatch = response.match(/\{[\s\S]*\}/);
    if (objectMatch) {
      try {
        return JSON.parse(objectMatch[0]);
      } catch {
        return null;
      }
    }
    return null;
  }
}

/**
 * Validate each section of the parsed response
 */
function validateSections(
  parsed: ParsedAIResponse,
  options: GenerationOptions
): {
  validData: PageSchemaType;
  failedSections: string[];
  allErrors: ValidationError["errors"];
} {
  const validData: PageSchemaType = {};
  const failedSections: string[] = [];
  const allErrors: ValidationError["errors"] = [];

  if (options.includeHero !== false && parsed.hero) {
    const result = validateHero(parsed.hero);
    if (result.success) {
      validData.hero = mergeWithDefaults(heroDefaults, result.data);
    } else {
      failedSections.push("hero");
      allErrors.push(...(result as { success: false; errors: ValidationError["errors"] }).errors);
      const partial = validatePartial("hero", parsed.hero);
      if (Object.keys(partial.valid).length > 0) {
        validData.hero = mergeWithDefaults(heroDefaults, partial.valid as Partial<HeroSchemaType>);
      }
    }
  }

  if (options.includeFeatures !== false && parsed.features) {
    const result = validateFeatures(parsed.features);
    if (result.success) {
      validData.features = mergeWithDefaults(featuresDefaults, result.data);
    } else {
      failedSections.push("features");
      allErrors.push(...(result as { success: false; errors: ValidationError["errors"] }).errors);
      const partial = validatePartial("features", parsed.features);
      if (Object.keys(partial.valid).length > 0) {
        validData.features = mergeWithDefaults(featuresDefaults, partial.valid as Partial<FeaturesSchemaType>);
      }
    }
  }

  if (options.includeContact !== false && parsed.contact) {
    const result = validateContact(parsed.contact);
    if (result.success) {
      validData.contact = mergeWithDefaults(contactDefaults, result.data);
    } else {
      failedSections.push("contact");
      allErrors.push(...(result as { success: false; errors: ValidationError["errors"] }).errors);
      const partial = validatePartial("contact", parsed.contact);
      if (Object.keys(partial.valid).length > 0) {
        validData.contact = mergeWithDefaults(contactDefaults, partial.valid as Partial<ContactSchemaType>);
      }
    }
  }

  return { validData, failedSections, allErrors };
}

// ============================================================================
// Main Generation Functions
// ============================================================================

/**
 * Generate website content from a user prompt
 * 
 * @example
 * const result = await generateWebsite("Create a landing page for a SaaS startup");
 * if (result.success) {
 *   console.log(result.data.hero?.title);
 * }
 */
export async function generateWebsite(
  prompt: string,
  options: GenerationOptions = {}
): Promise<GenerationResult> {
  const client = getOpenAIClient();
  
  const {
    model,
    temperature = 0.7,
    maxTokens = 4096,
    tenantId,
    retryConfig,
  } = options;

  const systemPrompt = buildSystemPrompt(options);
  
  try {
    const result = await client.createCompletion(prompt, {
      model,
      temperature,
      maxTokens,
      systemPrompt,
      tenantId,
      retryConfig,
    });

    const parsed = parseAIResponse(result.content);
    
    if (!parsed) {
      return {
        success: false,
        error: "Failed to parse AI response as JSON",
        usage: result.usage,
      };
    }

    const { validData, failedSections, allErrors } = validateSections(parsed, options);

    const hasValidData = Object.keys(validData).length > 0;

    if (!hasValidData) {
      return {
        success: false,
        error: "AI response did not contain any valid sections",
        validationErrors: allErrors,
        usage: result.usage,
      };
    }

    if (failedSections.length > 0) {
      return {
        success: true,
        partial: true,
        data: validData,
        failedSections,
        usage: result.usage,
        model: result.model,
      };
    }

    return {
      success: true,
      data: validData,
      usage: result.usage,
      model: result.model,
    };

  } catch (error) {
    if (error instanceof OpenAIClientError) {
      return {
        success: false,
        error: error.message,
      };
    }
    
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error during generation",
    };
  }
}

/**
 * Generate only the hero section
 */
export async function generateHero(
  prompt: string,
  options: Omit<GenerationOptions, "includeHero" | "includeFeatures" | "includeContact"> = {}
): Promise<GenerationSuccess | GenerationFailure> {
  const result = await generateWebsite(prompt, {
    ...options,
    includeHero: true,
    includeFeatures: false,
    includeContact: false,
  });

  if (!result.success) {
    return result as GenerationFailure;
  }

  return {
    success: true,
    data: { hero: result.data.hero },
    usage: result.usage,
    model: result.model,
  };
}

/**
 * Generate only the features section
 */
export async function generateFeatures(
  prompt: string,
  options: Omit<GenerationOptions, "includeHero" | "includeFeatures" | "includeContact"> = {}
): Promise<GenerationSuccess | GenerationFailure> {
  const result = await generateWebsite(prompt, {
    ...options,
    includeHero: false,
    includeFeatures: true,
    includeContact: false,
  });

  if (!result.success) {
    return result as GenerationFailure;
  }

  return {
    success: true,
    data: { features: result.data.features },
    usage: result.usage,
    model: result.model,
  };
}

/**
 * Generate only the contact section
 */
export async function generateContact(
  prompt: string,
  options: Omit<GenerationOptions, "includeHero" | "includeFeatures" | "includeContact"> = {}
): Promise<GenerationSuccess | GenerationFailure> {
  const result = await generateWebsite(prompt, {
    ...options,
    includeHero: false,
    includeFeatures: false,
    includeContact: true,
  });

  if (!result.success) {
    return result as GenerationFailure;
  }

  return {
    success: true,
    data: { contact: result.data.contact },
    usage: result.usage,
    model: result.model,
  };
}

/**
 * Regenerate a specific section with context
 */
export async function regenerateSection(
  section: TemplateName,
  currentData: Partial<PageSchemaType>,
  feedback: string,
  options: GenerationOptions = {}
): Promise<GenerationSuccess | GenerationFailure> {
  const contextPrompt = `Current website data: ${JSON.stringify(currentData, null, 2)}

User feedback for the ${section} section: ${feedback}

Please regenerate the ${section} section based on this feedback while keeping consistency with the rest of the website.`;

  const result = await generateWebsite(contextPrompt, {
    ...options,
    customPrompt: `Focus only on improving the ${section} section based on the feedback.`,
  });

  if (!result.success) {
    return result as GenerationFailure;
  }

  return {
    success: true,
    data: result.data,
    usage: result.usage,
    model: result.model,
  };
}

// ============================================================================
// Utility Functions
// ============================================================================

/**
 * Check if a generation result is a partial success
 */
export function isPartialSuccess(
  result: GenerationResult
): result is GenerationPartial {
  return result.success === true && "partial" in result && result.partial === true;
}

/**
 * Check if a generation result is a complete success
 */
export function isCompleteSuccess(
  result: GenerationResult
): result is GenerationSuccess {
  return result.success === true && !("partial" in result);
}

/**
 * Get error message from any generation result
 */
export function getErrorMessage(result: GenerationResult): string | null {
  if (result.success) {
    if (isPartialSuccess(result)) {
      return `Partial generation: ${result.failedSections.join(", ")} sections failed`;
    }
    return null;
  }
  return (result as GenerationFailure).error;
}

/**
 * Estimate cost for a generation request
 */
export function estimateGenerationCost(
  prompt: string,
  options: GenerationOptions = {}
): number {
  const model = options.model || getDefaultModel();
  const systemPrompt = buildSystemPrompt(options);
  
  const inputTokens = estimateTokensFromText(systemPrompt + prompt);
  const outputTokens = options.maxTokens || 4096;
  
  return estimateCost(model, inputTokens, outputTokens);
}