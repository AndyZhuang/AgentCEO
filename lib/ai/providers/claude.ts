/**
 * Claude (Anthropic) Provider Adapter
 * 
 * Implements the LLMProvider interface for Anthropic's Claude models.
 * Uses the official @anthropic-ai/sdk for API communication.
 * 
 * @module lib/ai/providers/claude
 */

import Anthropic from '@anthropic-ai/sdk';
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
 * Claude model configurations with pricing and capabilities
 * 
 * Pricing is per 1M tokens in USD.
 * See: https://www.anthropic.com/pricing
 */
export const CLAUDE_MODELS: LLMModel[] = [
  {
    id: 'claude-3-5-sonnet-20241022',
    name: 'Claude 3.5 Sonnet',
    maxTokens: 8192,
    pricing: { input: 3.00, output: 15.00 },
    tokenLimits: {
      maxInputTokens: 200000,
      maxOutputTokens: 8192,
      maxTotalTokens: 200000,
    },
    supportsStreaming: true,
    supportsFunctionCalling: true,
    supportsVision: true,
    description: 'Most intelligent model, best for complex tasks',
  },
  {
    id: 'claude-3-opus-20240229',
    name: 'Claude 3 Opus',
    maxTokens: 4096,
    pricing: { input: 15.00, output: 75.00 },
    tokenLimits: {
      maxInputTokens: 200000,
      maxOutputTokens: 4096,
      maxTotalTokens: 200000,
    },
    supportsStreaming: true,
    supportsFunctionCalling: true,
    supportsVision: true,
    description: 'Powerful model for highly complex tasks',
  },
  {
    id: 'claude-3-haiku-20240307',
    name: 'Claude 3 Haiku',
    maxTokens: 4096,
    pricing: { input: 0.25, output: 1.25 },
    tokenLimits: {
      maxInputTokens: 200000,
      maxOutputTokens: 4096,
      maxTotalTokens: 200000,
    },
    supportsStreaming: true,
    supportsFunctionCalling: true,
    supportsVision: true,
    description: 'Fast and efficient for lighter workloads',
  },
  {
    id: 'claude-3-5-haiku-20241022',
    name: 'Claude 3.5 Haiku',
    maxTokens: 8192,
    pricing: { input: 0.80, output: 4.00 },
    tokenLimits: {
      maxInputTokens: 200000,
      maxOutputTokens: 8192,
      maxTotalTokens: 200000,
    },
    supportsStreaming: true,
    supportsFunctionCalling: true,
    supportsVision: true,
    description: 'Enhanced Haiku with improved capabilities',
  },
];

// ============================================================================
// Claude Provider Implementation
// ============================================================================

/**
 * Claude (Anthropic) provider implementation
 * 
 * Provides access to Anthropic's Claude models through the official SDK.
 * Supports Claude 3 and 3.5 model families with vision and function calling.
 * 
 * @example
 * ```typescript
 * const provider = new ClaudeProvider({ apiKey: process.env.ANTHROPIC_API_KEY });
 * const response = await provider.complete({
 *   prompt: 'Hello, Claude!',
 *   tenantId: 'tenant-123',
 * });
 * ```
 */
export class ClaudeProvider implements LLMProvider {
  readonly id = 'claude' as const;
  readonly name = 'Anthropic Claude';
  readonly models = CLAUDE_MODELS;
  readonly defaultModel = 'claude-3-5-sonnet-20241022';

  private readonly config: ProviderConfig;
  private client: Anthropic | null = null;

  /**
   * Create a new Claude provider instance
   * 
   * @param config - Provider configuration including API key
   */
  constructor(config: ProviderConfig) {
    this.config = config;
  }

  /**
   * Get or create the Anthropic client
   * 
   * Creates a new client per instance for flexibility.
   * 
   * @returns The Anthropic client instance
   * @throws LLMProviderError if API key is not configured
   */
  private getClient(): Anthropic {
    if (this.client) {
      return this.client;
    }

    const apiKey = this.config.apiKey || process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      throw new LLMProviderError(
        'ANTHROPIC_API_KEY not set. Please provide an API key in the configuration or set the ANTHROPIC_API_KEY environment variable.',
        'authentication_error',
        'claude',
        false
      );
    }

    this.client = new Anthropic({
      apiKey,
      baseURL: this.config.baseUrl,
      timeout: this.config.timeout,
      maxRetries: this.config.maxRetries ?? 2,
    });

    return this.client;
  }

  /**
   * Map Anthropic API errors to LLMProviderError
   * 
   * @param error - The error from the Anthropic SDK
   * @returns LLMProviderError with appropriate type
   */
  private handleError(error: unknown): LLMProviderError {
    if (error instanceof LLMProviderError) {
      return error;
    }

    const anthropicError = error as { status?: number; message?: string; error?: { type?: string } };
    const status = anthropicError.status;
    const message = anthropicError.message || 'Unknown error';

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
    } else if (status === 413 || message.includes('context_length')) {
      errorType = 'context_length_exceeded';
    } else if (status === 503 || status === 502) {
      errorType = 'provider_unavailable';
      retryable = true;
    } else if (status === 408 || message.includes('timeout')) {
      errorType = 'timeout';
      retryable = true;
    }

    return new LLMProviderError(
      `Claude API error: ${message}`,
      errorType,
      'claude',
      retryable,
      error instanceof Error ? error : new Error(String(error))
    );
  }

  /**
   * Create a completion for the given request
   * 
   * @param request - The completion request
   * @returns Promise resolving to the completion response
   * @throws LLMProviderError if the request fails
   */
  async complete(request: CompletionRequest): Promise<CompletionResponse> {
    const client = this.getClient();
    const model = request.model || this.config.defaultModel || this.defaultModel;
    const maxTokens = request.maxTokens || this.config.defaultMaxTokens || 4096;
    const temperature = request.temperature ?? this.config.defaultTemperature;

    try {
      const response = await client.messages.create({
        model,
        max_tokens: maxTokens,
        system: request.systemPrompt,
        messages: [{ role: 'user', content: request.prompt }],
        temperature,
        top_p: request.topP,
        stop_sequences: request.stopSequences,
      });

      // Extract text content from response
      let content = '';
      if (response.content[0]?.type === 'text') {
        content = response.content[0].text;
      }

      const inputTokens = response.usage.input_tokens;
      const outputTokens = response.usage.output_tokens;

      return {
        content,
        usage: {
          promptTokens: inputTokens,
          completionTokens: outputTokens,
          totalTokens: inputTokens + outputTokens,
          estimatedCost: this.estimateCost(inputTokens, outputTokens, model),
          model,
        },
        model: response.model,
        providerId: 'claude',
        finishReason: response.stop_reason ?? undefined,
        timestamp: new Date(),
      };
    } catch (error) {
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
      const client = new Anthropic({ apiKey: key });
      
      // Make a minimal request to validate the key
      await client.messages.create({
        model: 'claude-3-haiku-20240307',
        max_tokens: 1,
        messages: [{ role: 'user', content: 'test' }],
      });

      return { valid: true };
    } catch (error) {
      const anthropicError = error as { status?: number; message?: string };
      
      if (anthropicError.status === 401) {
        return {
          valid: false,
          error: 'Invalid API key',
        };
      }

      return {
        valid: false,
        error: anthropicError.message || 'Validation failed',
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
    return model?.tokenLimits ?? CLAUDE_MODELS[0].tokenLimits;
  }
}

// ============================================================================
// Factory Registration
// ============================================================================

/**
 * Factory function to create Claude provider instances
 * 
 * @param config - Provider configuration
 * @returns A new ClaudeProvider instance
 */
export function createClaudeProvider(config: ProviderConfig): ClaudeProvider {
  return new ClaudeProvider(config);
}

/**
 * Default export for convenience
 */
export default ClaudeProvider;