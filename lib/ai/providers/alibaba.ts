/**
 * Alibaba Tongyi Qianwen (通义千问) Provider Adapter
 * 
 * Implements the LLMProvider interface for Alibaba's Tongyi Qianwen models.
 * Uses native fetch for API communication with DashScope API.
 * 
 * @module lib/ai/providers/alibaba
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
 * Alibaba Tongyi Qianwen model configurations with pricing and capabilities
 * 
 * Pricing is per 1M tokens in USD (approximate conversion from CNY).
 * See: https://help.aliyun.com/zh/dashscope/developer-reference/model-square
 */
export const ALIBABA_MODELS: LLMModel[] = [
  {
    id: 'qwen-max',
    name: 'Qwen Max',
    maxTokens: 6000,
    pricing: { input: 0.04, output: 0.12 },
    tokenLimits: {
      maxInputTokens: 6000,
      maxOutputTokens: 6000,
      maxTotalTokens: 6000,
    },
    supportsStreaming: true,
    supportsFunctionCalling: true,
    supportsVision: false,
    description: 'Most capable Qwen model for complex tasks',
  },
  {
    id: 'qwen-plus',
    name: 'Qwen Plus',
    maxTokens: 2000,
    pricing: { input: 0.004, output: 0.012 },
    tokenLimits: {
      maxInputTokens: 32000,
      maxOutputTokens: 2000,
      maxTotalTokens: 32000,
    },
    supportsStreaming: true,
    supportsFunctionCalling: true,
    supportsVision: false,
    description: 'Balanced model for general tasks',
  },
  {
    id: 'qwen-turbo',
    name: 'Qwen Turbo',
    maxTokens: 1500,
    pricing: { input: 0.002, output: 0.006 },
    tokenLimits: {
      maxInputTokens: 8000,
      maxOutputTokens: 1500,
      maxTotalTokens: 8000,
    },
    supportsStreaming: true,
    supportsFunctionCalling: true,
    supportsVision: false,
    description: 'Fast and efficient for lighter workloads',
  },
  {
    id: 'qwen-max-longcontext',
    name: 'Qwen Max Long Context',
    maxTokens: 6000,
    pricing: { input: 0.04, output: 0.12 },
    tokenLimits: {
      maxInputTokens: 28000,
      maxOutputTokens: 6000,
      maxTotalTokens: 28000,
    },
    supportsStreaming: true,
    supportsFunctionCalling: true,
    supportsVision: false,
    description: 'Qwen Max with extended context window',
  },
];

// ============================================================================
// API Types (internal)
// ============================================================================

/**
 * Alibaba DashScope API request format
 */
interface AlibabaRequest {
  model: string;
  input: {
    messages: Array<{
      role: 'system' | 'user' | 'assistant';
      content: string;
    }>;
  };
  parameters?: {
    max_tokens?: number;
    temperature?: number;
    top_p?: number;
    stop?: string[];
    result_format?: string;
  };
}

/**
 * Alibaba DashScope API response format
 */
interface AlibabaResponse {
  output: {
    text: string;
    finish_reason: string;
    choices?: Array<{
      message: {
        role: string;
        content: string;
      };
      finish_reason: string;
    }>;
  };
  usage: {
    total_tokens: number;
    input_tokens?: number;
    output_tokens?: number;
  };
  request_id: string;
  code?: string;
  message?: string;
}

// ============================================================================
// Alibaba Provider Implementation
// ============================================================================

/**
 * Alibaba Tongyi Qianwen provider implementation
 * 
 * Provides access to Alibaba's Qwen models through the DashScope API.
 * Supports Qwen-turbo, Qwen-plus, Qwen-max, and Qwen-max-longcontext.
 * 
 * @example
 * ```typescript
 * const provider = new AlibabaProvider({ apiKey: process.env.ALIBABA_API_KEY });
 * const response = await provider.complete({
 *   prompt: '你好，通义千问！',
 *   tenantId: 'tenant-123',
 * });
 * ```
 */
export class AlibabaProvider implements LLMProvider {
  readonly id = 'alibaba' as const;
  readonly name = 'Alibaba Tongyi Qianwen';
  readonly models = ALIBABA_MODELS;
  readonly defaultModel = 'qwen-plus';

  private readonly config: ProviderConfig;
  private readonly baseUrl: string;

  /**
   * Create a new Alibaba provider instance
   * 
   * @param config - Provider configuration including API key
   */
  constructor(config: ProviderConfig) {
    this.config = config;
    this.baseUrl = config.baseUrl || 'https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation';
  }

  /**
   * Get the API key from config or environment
   * 
   * @returns The API key
   * @throws LLMProviderError if API key is not configured
   */
  private getApiKey(): string {
    const apiKey = this.config.apiKey || process.env.ALIBABA_API_KEY;
    if (!apiKey) {
      throw new LLMProviderError(
        'ALIBABA_API_KEY not set. Please provide an API key in the configuration or set the ALIBABA_API_KEY environment variable.',
        'authentication_error',
        'alibaba',
        false
      );
    }
    return apiKey;
  }

  /**
   * Map Alibaba API errors to LLMProviderError
   * 
   * @param error - The error from the API call
   * @returns LLMProviderError with appropriate type
   */
  private handleError(error: unknown): LLMProviderError {
    if (error instanceof LLMProviderError) {
      return error;
    }

    const apiError = error as { status?: number; message?: string; code?: string };
    const status = apiError.status;
    const message = apiError.message || apiError.code || 'Unknown error';

    // Map HTTP status codes and error codes to error types
    let errorType: LLMProviderError['type'] = 'unknown';
    let retryable = false;

    if (status === 401 || status === 403 || apiError.code === 'InvalidApiKey') {
      errorType = 'authentication_error';
    } else if (status === 429 || apiError.code === 'RateLimitExceeded') {
      errorType = 'rate_limit';
      retryable = true;
    } else if (status === 400 || apiError.code === 'InvalidParameter') {
      errorType = 'invalid_request';
    } else if (status === 404 || apiError.code === 'ModelNotFound') {
      errorType = 'model_not_found';
    } else if (apiError.code === 'ContextLengthExceeded' || message.includes('context')) {
      errorType = 'context_length_exceeded';
    } else if (status === 503 || status === 502) {
      errorType = 'provider_unavailable';
      retryable = true;
    } else if (status === 408 || message.includes('timeout')) {
      errorType = 'timeout';
      retryable = true;
    }

    return new LLMProviderError(
      `Alibaba API error: ${message}`,
      errorType,
      'alibaba',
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
    const model = request.model || this.config.defaultModel || this.defaultModel;
    const maxTokens = request.maxTokens || this.config.defaultMaxTokens || 2000;
    const temperature = request.temperature ?? this.config.defaultTemperature;

    // Build messages array
    const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [];
    
    if (request.systemPrompt) {
      messages.push({ role: 'system', content: request.systemPrompt });
    }
    messages.push({ role: 'user', content: request.prompt });

    // Build request body
    const requestBody: AlibabaRequest = {
      model,
      input: {
        messages,
      },
      parameters: {
        max_tokens: maxTokens,
        temperature,
        top_p: request.topP,
        stop: request.stopSequences,
        result_format: 'message',
      },
    };

    try {
      const response = await fetch(this.baseUrl, {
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

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({})) as { message?: string; code?: string };
        throw {
          status: response.status,
          message: errorData.message || response.statusText,
          code: errorData.code,
        };
      }

      const data = await response.json() as AlibabaResponse;

      // Extract content from response
      let content = '';
      if (data.output.choices && data.output.choices[0]) {
        content = data.output.choices[0].message.content;
      } else {
        content = data.output.text;
      }

      const inputTokens = data.usage.input_tokens || Math.floor(data.usage.total_tokens * 0.7);
      const outputTokens = data.usage.output_tokens || Math.floor(data.usage.total_tokens * 0.3);

      return {
        content,
        usage: {
          promptTokens: inputTokens,
          completionTokens: outputTokens,
          totalTokens: data.usage.total_tokens,
          estimatedCost: this.estimateCost(inputTokens, outputTokens, model),
          model,
        },
        model,
        providerId: 'alibaba',
        finishReason: data.output.finish_reason,
        requestId: data.request_id,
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
      const response = await fetch(this.baseUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: 'qwen-turbo',
          input: {
            messages: [{ role: 'user', content: 'test' }],
          },
          parameters: {
            max_tokens: 1,
          },
        }),
      });

      if (response.status === 401 || response.status === 403) {
        return {
          valid: false,
          error: 'Invalid API key',
        };
      }

      if (response.ok) {
        return { valid: true };
      }

      const errorData = await response.json().catch(() => ({})) as { message?: string };
      return {
        valid: false,
        error: errorData.message || 'Validation failed',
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
    return model?.tokenLimits ?? ALIBABA_MODELS[0].tokenLimits;
  }
}

// ============================================================================
// Factory Registration
// ============================================================================

/**
 * Factory function to create Alibaba provider instances
 * 
 * @param config - Provider configuration
 * @returns A new AlibabaProvider instance
 */
export function createAlibabaProvider(config: ProviderConfig): AlibabaProvider {
  return new AlibabaProvider(config);
}

/**
 * Default export for convenience
 */
export default AlibabaProvider;