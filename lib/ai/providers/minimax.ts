/**
 * Minimax Provider Adapter
 * 
 * Implements the LLMProvider interface for Minimax's ABAB models.
 * Uses native fetch for API communication with Minimax API.
 * 
 * @module lib/ai/providers/minimax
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
 * Minimax ABAB model configurations with pricing and capabilities
 * 
 * Pricing is per 1M tokens in USD.
 * See: https://www.minimaxi.com/document/pricing
 */
export const MINIMAX_MODELS: LLMModel[] = [
  {
    id: 'abab6.5-chat',
    name: 'ABAB 6.5 Chat',
    maxTokens: 8192,
    pricing: { input: 0.03, output: 0.03 },
    tokenLimits: {
      maxInputTokens: 24576,
      maxOutputTokens: 8192,
      maxTotalTokens: 24576,
    },
    supportsStreaming: true,
    supportsFunctionCalling: true,
    supportsVision: false,
    description: 'Most capable Minimax model for complex tasks',
  },
  {
    id: 'abab5.5-chat',
    name: 'ABAB 5.5 Chat',
    maxTokens: 4096,
    pricing: { input: 0.015, output: 0.015 },
    tokenLimits: {
      maxInputTokens: 16384,
      maxOutputTokens: 4096,
      maxTotalTokens: 16384,
    },
    supportsStreaming: true,
    supportsFunctionCalling: true,
    supportsVision: false,
    description: 'Balanced model for general tasks',
  },
];

// ============================================================================
// API Types (internal)
// ============================================================================

/**
 * Minimax API request format
 */
interface MinimaxRequest {
  model: string;
  messages: Array<{
    role: 'system' | 'user' | 'assistant';
    content: string;
  }>;
  max_tokens?: number;
  temperature?: number;
  top_p?: number;
  stop?: string[];
  stream?: boolean;
}

/**
 * Minimax API response format
 */
interface MinimaxResponse {
  id: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
  created: number;
  model: string;
  object: string;
  base_resp?: {
    status_code: number;
    status_msg: string;
  };
}

// ============================================================================
// Minimax Provider Implementation
// ============================================================================

/**
 * Minimax provider implementation
 * 
 * Provides access to Minimax's ABAB models through the Minimax API.
 * Supports ABAB 5.5 and ABAB 6.5 model families.
 * 
 * @example
 * ```typescript
 * const provider = new MinimaxProvider({ 
 *   apiKey: process.env.MINIMAX_API_KEY,
 *   extra: { groupId: process.env.MINIMAX_GROUP_ID }
 * });
 * const response = await provider.complete({
 *   prompt: 'Hello, Minimax!',
 *   tenantId: 'tenant-123',
 * });
 * ```
 */
export class MinimaxProvider implements LLMProvider {
  readonly id = 'minimax' as const;
  readonly name = 'Minimax';
  readonly models = MINIMAX_MODELS;
  readonly defaultModel = 'abab6.5-chat';

  private readonly config: ProviderConfig;
  private readonly baseUrl: string;
  private readonly groupId: string;

  /**
   * Create a new Minimax provider instance
   * 
   * @param config - Provider configuration including API key and Group ID
   */
  constructor(config: ProviderConfig) {
    this.config = config;
    this.groupId = (config.extra?.groupId as string) || process.env.MINIMAX_GROUP_ID || '';
    this.baseUrl = config.baseUrl || 'https://api.minimax.chat/v1/text/chatcompletion_v2';
  }

  /**
   * Get the API key from config or environment
   * 
   * @returns The API key
   * @throws LLMProviderError if API key is not configured
   */
  private getApiKey(): string {
    const apiKey = this.config.apiKey || process.env.MINIMAX_API_KEY;
    if (!apiKey) {
      throw new LLMProviderError(
        'MINIMAX_API_KEY not set. Please provide an API key in the configuration or set the MINIMAX_API_KEY environment variable.',
        'authentication_error',
        'minimax',
        false
      );
    }
    return apiKey;
  }

  /**
   * Get the Group ID from config or environment
   * 
   * @returns The Group ID
   * @throws LLMProviderError if Group ID is not configured
   */
  private getGroupId(): string {
    if (!this.groupId) {
      throw new LLMProviderError(
        'MINIMAX_GROUP_ID not set. Please provide a Group ID in the configuration (extra.groupId) or set the MINIMAX_GROUP_ID environment variable.',
        'authentication_error',
        'minimax',
        false
      );
    }
    return this.groupId;
  }

  /**
   * Map Minimax API errors to LLMProviderError
   * 
   * @param error - The error from the API call
   * @returns LLMProviderError with appropriate type
   */
  private handleError(error: unknown): LLMProviderError {
    if (error instanceof LLMProviderError) {
      return error;
    }

    const apiError = error as { 
      status?: number; 
      message?: string; 
      base_resp?: { status_code?: number; status_msg?: string };
    };
    const status = apiError.status || apiError.base_resp?.status_code;
    const message = apiError.message || apiError.base_resp?.status_msg || 'Unknown error';

    // Map HTTP status codes and error codes to error types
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
    } else if (message.includes('context') || message.includes('token')) {
      errorType = 'context_length_exceeded';
    } else if (status === 503 || status === 502) {
      errorType = 'provider_unavailable';
      retryable = true;
    } else if (status === 408 || message.includes('timeout')) {
      errorType = 'timeout';
      retryable = true;
    }

    return new LLMProviderError(
      `Minimax API error: ${message}`,
      errorType,
      'minimax',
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
    const apiKey = this.getApiKey();
    const groupId = this.getGroupId();
    const model = request.model || this.config.defaultModel || this.defaultModel;
    const maxTokens = request.maxTokens || this.config.defaultMaxTokens || 4096;
    const temperature = request.temperature ?? this.config.defaultTemperature;

    // Build messages array
    const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [];
    
    if (request.systemPrompt) {
      messages.push({ role: 'system', content: request.systemPrompt });
    }
    messages.push({ role: 'user', content: request.prompt });

    // Build request body
    const requestBody: MinimaxRequest = {
      model,
      messages,
      max_tokens: maxTokens,
      temperature,
      top_p: request.topP,
      stop: request.stopSequences,
      stream: false,
    };

    // Build URL with Group ID
    const url = `${this.baseUrl}?GroupId=${groupId}`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        body: JSON.stringify(requestBody),
        signal: this.config.timeout 
          ? AbortSignal.timeout(this.config.timeout)
          : undefined,
      });

      const data = await response.json() as MinimaxResponse;

      // Check for API-level errors
      if (data.base_resp && data.base_resp.status_code !== 0) {
        throw {
          status: data.base_resp.status_code,
          message: data.base_resp.status_msg,
          base_resp: data.base_resp,
        };
      }

      if (!response.ok) {
        throw {
          status: response.status,
          message: response.statusText,
        };
      }

      // Extract content from response
      const content = data.choices[0]?.message?.content || '';
      const finishReason = data.choices[0]?.finish_reason;

      const inputTokens = data.usage?.prompt_tokens || 0;
      const outputTokens = data.usage?.completion_tokens || 0;

      return {
        content,
        usage: {
          promptTokens: inputTokens,
          completionTokens: outputTokens,
          totalTokens: data.usage?.total_tokens || inputTokens + outputTokens,
          estimatedCost: this.estimateCost(inputTokens, outputTokens, model),
          model,
        },
        model: data.model || model,
        providerId: 'minimax',
        finishReason,
        requestId: data.id,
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
      const groupId = this.getGroupId();
      const url = `${this.baseUrl}?GroupId=${groupId}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: 'abab5.5-chat',
          messages: [{ role: 'user', content: 'test' }],
          max_tokens: 1,
        }),
      });

      if (response.status === 401 || response.status === 403) {
        return {
          valid: false,
          error: 'Invalid API key',
        };
      }

      const data = await response.json() as MinimaxResponse;
      
      // Check for API-level authentication errors
      if (data.base_resp && data.base_resp.status_code !== 0) {
        return {
          valid: false,
          error: data.base_resp.status_msg || 'Validation failed',
        };
      }

      if (response.ok) {
        return { valid: true };
      }

      return {
        valid: false,
        error: 'Validation failed',
      };
    } catch (error) {
      return {
        valid: false,
        error: error instanceof Error ? error.message : 'Validation failed',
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
    return model?.tokenLimits ?? MINIMAX_MODELS[0].tokenLimits;
  }
}

// ============================================================================
// Factory Registration
// ============================================================================

/**
 * Factory function to create Minimax provider instances
 * 
 * @param config - Provider configuration (must include extra.groupId or MINIMAX_GROUP_ID env var)
 * @returns A new MinimaxProvider instance
 */
export function createMinimaxProvider(config: ProviderConfig): MinimaxProvider {
  return new MinimaxProvider(config);
}

/**
 * Default export for convenience
 */
export default MinimaxProvider;