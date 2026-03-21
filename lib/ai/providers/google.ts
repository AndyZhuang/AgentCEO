/**
 * Google Gemini Provider Adapter
 * 
 * Implements the LLMProvider interface for Google's Gemini models.
 * Uses native fetch for API communication.
 * 
 * @module lib/ai/providers/google
 */

import type {
  LLMProvider,
  LLMModel,
  CompletionRequest,
  CompletionResponse,
  ApiKeyValidationResult,
  TokenLimits,
  ProviderConfig,
} from './types';
import { LLMProviderError } from './types';

// ============================================================================
// Model Definitions
// ============================================================================

/**
 * Google Gemini model configurations with pricing and capabilities
 * 
 * Pricing is per 1M tokens in USD.
 * See: https://ai.google.dev/pricing
 */
export const GOOGLE_MODELS: LLMModel[] = [
  {
    id: 'gemini-1.5-pro',
    name: 'Gemini 1.5 Pro',
    maxTokens: 8192,
    pricing: { input: 1.25, output: 5.00 },
    tokenLimits: {
      maxInputTokens: 1000000,
      maxOutputTokens: 8192,
      maxTotalTokens: 1000000,
    },
    supportsStreaming: true,
    supportsFunctionCalling: true,
    supportsVision: true,
    description: 'Most capable Gemini model with 1M context',
  },
  {
    id: 'gemini-1.5-flash',
    name: 'Gemini 1.5 Flash',
    maxTokens: 8192,
    pricing: { input: 0.075, output: 0.30 },
    tokenLimits: {
      maxInputTokens: 1000000,
      maxOutputTokens: 8192,
      maxTotalTokens: 1000000,
    },
    supportsStreaming: true,
    supportsFunctionCalling: true,
    supportsVision: true,
    description: 'Fast and efficient for high-volume tasks',
  },
  {
    id: 'gemini-1.0-pro',
    name: 'Gemini 1.0 Pro',
    maxTokens: 2048,
    pricing: { input: 0.50, output: 1.50 },
    tokenLimits: {
      maxInputTokens: 32000,
      maxOutputTokens: 2048,
      maxTotalTokens: 32000,
    },
    supportsStreaming: true,
    supportsFunctionCalling: true,
    supportsVision: false,
    description: 'Original Gemini Pro model',
  },
];

// ============================================================================
// Google API Types (internal)
// ============================================================================

/**
 * Google Gemini API request format (internal)
 */
interface GeminiRequest {
  contents: Array<{
    parts: Array<{ text: string }>;
  }>;
  systemInstruction?: {
    parts: Array<{ text: string }>;
  };
  generationConfig?: {
    maxOutputTokens?: number;
    temperature?: number;
    topP?: number;
    stopSequences?: string[];
  };
}

/**
 * Google Gemini API response format (internal)
 */
interface GeminiResponse {
  candidates?: Array<{
    content: {
      parts: Array<{ text: string }>;
    };
    finishReason?: string;
  }>;
  usageMetadata?: {
    promptTokenCount: number;
    candidatesTokenCount: number;
    totalTokenCount: number;
  };
  error?: {
    code: number;
    message: string;
    status: string;
  };
}

// ============================================================================
// Google Provider Implementation
// ============================================================================

/**
 * Google Gemini provider implementation
 * 
 * Provides access to Google's Gemini models through the REST API.
 * Supports Gemini 1.0 and 1.5 model families with vision and function calling.
 * 
 * @example
 * ```typescript
 * const provider = new GoogleProvider({ apiKey: process.env.GOOGLE_AI_API_KEY });
 * const response = await provider.complete({
 *   prompt: 'Hello, Gemini!',
 *   tenantId: 'tenant-123',
 * });
 * ```
 */
export class GoogleProvider implements LLMProvider {
  readonly id = 'google' as const;
  readonly name = 'Google Gemini';
  readonly models = GOOGLE_MODELS;
  readonly defaultModel = 'gemini-1.5-flash';

  private readonly config: ProviderConfig;
  private readonly baseUrl: string;

  /**
   * Create a new Google provider instance
   * 
   * @param config - Provider configuration including API key
   */
  constructor(config: ProviderConfig) {
    this.config = config;
    this.baseUrl = config.baseUrl || 'https://generativelanguage.googleapis.com/v1beta/models';
  }

  /**
   * Get the API key from config or environment
   * 
   * @returns The API key
   * @throws LLMProviderError if API key is not configured
   */
  private getApiKey(): string {
    const apiKey = this.config.apiKey || process.env.GOOGLE_AI_API_KEY;
    if (!apiKey) {
      throw new LLMProviderError(
        'GOOGLE_AI_API_KEY not set. Please provide an API key in the configuration or set the GOOGLE_AI_API_KEY environment variable.',
        'authentication_error',
        'google',
        false
      );
    }
    return apiKey;
  }

  /**
   * Map Google API errors to LLMProviderError
   * 
   * @param error - The error from the Google API
   * @param response - The raw Response object if available
   * @returns LLMProviderError with appropriate type
   */
  private handleError(error: unknown, response?: Response): LLMProviderError {
    if (error instanceof LLMProviderError) {
      return error;
    }

    const status = response?.status;
    const googleError = error as { error?: { message?: string; status?: string }; message?: string };
    const message = googleError.error?.message || googleError.message || 'Unknown error';

    // Map HTTP status codes to error types
    let errorType: LLMProviderError['type'] = 'unknown';
    let retryable = false;

    if (status === 401 || status === 403) {
      errorType = 'authentication_error';
    } else if (status === 429) {
      errorType = 'rate_limit';
      retryable = true;
    } else if (status === 400) {
      errorType = 'invalid_request';
    } else if (status === 404) {
      errorType = 'model_not_found';
    } else if (status === 413 || message.includes('context') || message.includes('token')) {
      errorType = 'context_length_exceeded';
    } else if (status === 503 || status === 502) {
      errorType = 'provider_unavailable';
      retryable = true;
    } else if (status === 408 || message.includes('timeout')) {
      errorType = 'timeout';
      retryable = true;
    }

    return new LLMProviderError(
      `Google Gemini API error: ${message}`,
      errorType,
      'google',
      retryable,
      error instanceof Error ? error : new Error(String(error))
    );
  }

  /**
   * Build the Gemini API request URL
   * 
   * @param model - The model ID
   * @param apiKey - The API key
   * @returns The full URL for the API request
   */
  private buildUrl(model: string, apiKey: string): string {
    return `${this.baseUrl}/${model}:generateContent?key=${apiKey}`;
  }

  /**
   * Transform a CompletionRequest to Gemini API format
   * 
   * @param request - The completion request
   * @returns Gemini API request object
   */
  private buildRequestBody(request: CompletionRequest): GeminiRequest {
    const body: GeminiRequest = {
      contents: [
        {
          parts: [{ text: request.prompt }],
        },
      ],
    };

    // Add system instruction if provided
    if (request.systemPrompt) {
      body.systemInstruction = {
        parts: [{ text: request.systemPrompt }],
      };
    }

    // Add generation config
    const generationConfig: GeminiRequest['generationConfig'] = {};
    
    if (request.maxTokens) {
      generationConfig.maxOutputTokens = request.maxTokens;
    }
    
    if (request.temperature !== undefined) {
      generationConfig.temperature = request.temperature;
    }
    
    if (request.topP !== undefined) {
      generationConfig.topP = request.topP;
    }
    
    if (request.stopSequences && request.stopSequences.length > 0) {
      generationConfig.stopSequences = request.stopSequences;
    }

    if (Object.keys(generationConfig).length > 0) {
      body.generationConfig = generationConfig;
    }

    return body;
  }

  /**
   * Create a completion for the given request
   * 
   * @param request - The completion request
   * @returns Promise resolving to the completion response
   * @throws LLMProviderError if the request fails
   */
  async complete(request: CompletionRequest): Promise<CompletionResponse> {
    const apiKey = this.getApiKey();
    const model = request.model || this.config.defaultModel || this.defaultModel;
    const url = this.buildUrl(model, apiKey);
    const body = this.buildRequestBody(request);

    const timeout = this.config.timeout || 60000;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      const data: GeminiResponse = await response.json();

      // Check for API errors
      if (data.error) {
        throw this.handleError(data.error, response);
      }

      if (!response.ok) {
        throw this.handleError(data, response);
      }

      // Extract content from response
      const candidate = data.candidates?.[0];
      if (!candidate) {
        throw new LLMProviderError(
          'No candidates returned from Google Gemini API',
          'unknown',
          'google',
          false
        );
      }

      const content = candidate.content.parts.map((p) => p.text).join('');

      // Extract usage stats
      const inputTokens = data.usageMetadata?.promptTokenCount ?? 0;
      const outputTokens = data.usageMetadata?.candidatesTokenCount ?? 0;

      return {
        content,
        usage: {
          promptTokens: inputTokens,
          completionTokens: outputTokens,
          totalTokens: inputTokens + outputTokens,
          estimatedCost: this.estimateCost(inputTokens, outputTokens, model),
          model,
        },
        model,
        providerId: 'google',
        finishReason: candidate.finishReason,
        timestamp: new Date(),
      };
    } catch (error) {
      clearTimeout(timeoutId);

      if (error instanceof LLMProviderError) {
        throw error;
      }

      // Handle abort/timeout
      if (error instanceof Error && error.name === 'AbortError') {
        throw new LLMProviderError(
          'Request timed out',
          'timeout',
          'google',
          true,
          error
        );
      }

      throw this.handleError(error);
    }
  }

  /**
   * Estimate the cost for a given number of tokens
   * 
   * @param inputTokens - Number of input tokens
   * @param outputTokens - Number of output tokens
   * @param model - Model to use for pricing (defaults to provider's default)
   * @returns Estimated cost in USD
   */
  estimateCost(inputTokens: number, outputTokens: number, model?: string): number {
    const modelId = model || this.defaultModel;
    const modelInfo = this.models.find((m) => m.id === modelId) || this.models[0];

    const inputCost = (inputTokens / 1_000_000) * modelInfo.pricing.input;
    const outputCost = (outputTokens / 1_000_000) * modelInfo.pricing.output;

    return inputCost + outputCost;
  }

  /**
   * Validate an API key for this provider
   * 
   * Makes a minimal request to verify the API key is valid.
   * 
   * @param key - The API key to validate
   * @returns Promise resolving to validation result
   */
  async validateApiKey(key: string): Promise<ApiKeyValidationResult> {
    try {
      const url = this.buildUrl('gemini-1.0-pro', key);
      
      // Make a minimal request to validate the key
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: 'test' }] }],
          generationConfig: { maxOutputTokens: 1 },
        }),
      });

      const data: GeminiResponse = await response.json();

      if (response.status === 401 || response.status === 403) {
        return {
          valid: false,
          error: 'Invalid API key',
        };
      }

      if (data.error) {
        return {
          valid: false,
          error: data.error.message || 'Validation failed',
        };
      }

      return { valid: true };
    } catch (error) {
      const googleError = error as { message?: string };
      return {
        valid: false,
        error: googleError.message || 'Validation failed',
      };
    }
  }

  /**
   * Get a model by its ID
   * 
   * @param modelId - The model ID to look up
   * @returns The model configuration or undefined if not found
   */
  getModel(modelId: string): LLMModel | undefined {
    return this.models.find((m) => m.id === modelId);
  }

  /**
   * Check if a model is supported by this provider
   * 
   * @param modelId - The model ID to check
   * @returns True if the model is supported
   */
  supportsModel(modelId: string): boolean {
    return this.models.some((m) => m.id === modelId);
  }

  /**
   * Get the token limits for a specific model
   * 
   * @param modelId - The model ID (defaults to provider's default)
   * @returns Token limits for the model
   */
  getTokenLimits(modelId?: string): TokenLimits {
    const model = this.getModel(modelId || this.defaultModel);
    return model?.tokenLimits ?? GOOGLE_MODELS[0].tokenLimits;
  }
}

// ============================================================================
// Factory Registration
// ============================================================================

/**
 * Factory function to create Google provider instances
 * 
 * @param config - Provider configuration
 * @returns A new GoogleProvider instance
 */
export function createGoogleProvider(config: ProviderConfig): GoogleProvider {
  return new GoogleProvider(config);
}

/**
 * Default export for convenience
 */
export default GoogleProvider;