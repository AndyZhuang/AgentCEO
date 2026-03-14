/**
 * OpenAI Client Wrapper with Cost Control, Token Limits, and Error Handling
 * 
 * Features:
 * - Cost estimation per request based on model pricing
 * - Token limit enforcement per tenant (configurable via env vars)
 * - Retry logic with exponential backoff for transient failures
 * - Comprehensive error handling with typed errors
 * - Usage tracking for billing/monitoring
 */

import OpenAI from 'openai';

// ============================================================================
// Types & Interfaces
// ============================================================================

/**
 * OpenAI model identifiers supported by this client
 */
export type OpenAIModel = 
  | 'gpt-4o-mini'
  | 'gpt-4o'
  | 'gpt-4-turbo'
  | 'gpt-4'
  | 'gpt-3.5-turbo';

/**
 * Pricing per 1M tokens (as of 2024)
 * Format: { input: price, output: price }
 */
export interface ModelPricing {
  input: number;  // Cost per 1M input tokens in USD
  output: number; // Cost per 1M output tokens in USD
}

/**
 * Token limits configuration
 */
export interface TokenLimits {
  maxInputTokens: number;
  maxOutputTokens: number;
  maxTotalTokens: number;
}

/**
 * Usage statistics for a request
 */
export interface UsageStats {
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedCost: number;
  model: OpenAIModel;
}

/**
 * Result of a successful completion
 */
export interface CompletionResult {
  content: string;
  usage: UsageStats;
  model: OpenAIModel;
  finishReason: string;
}

/**
 * Error types for OpenAI operations
 */
export type OpenAIErrorType = 
  | 'rate_limit'
  | 'token_limit_exceeded'
  | 'invalid_request'
  | 'authentication_error'
  | 'model_not_found'
  | 'context_length_exceeded'
  | 'timeout'
  | 'network_error'
  | 'unknown';

/**
 * Custom error class for OpenAI operations
 */
export class OpenAIClientError extends Error {
  public readonly type: OpenAIErrorType;
  public readonly retryable: boolean;
  public readonly originalError?: Error;
  public readonly usage?: Partial<UsageStats>;

  constructor(
    message: string,
    type: OpenAIErrorType,
    retryable: boolean = false,
    originalError?: Error,
    usage?: Partial<UsageStats>
  ) {
    super(message);
    this.name = 'OpenAIClientError';
    this.type = type;
    this.retryable = retryable;
    this.originalError = originalError;
    this.usage = usage;
  }
}

/**
 * Configuration for retry behavior
 */
export interface RetryConfig {
  maxRetries: number;
  initialDelayMs: number;
  maxDelayMs: number;
  backoffMultiplier: number;
  retryableErrors: OpenAIErrorType[];
}

/**
 * Options for completion requests
 */
export interface CompletionOptions {
  model?: OpenAIModel;
  maxTokens?: number;
  temperature?: number;
  topP?: number;
  systemPrompt?: string;
  tenantId?: string;
  retryConfig?: Partial<RetryConfig>;
}

// ============================================================================
// Model Pricing Configuration
// ============================================================================

/**
 * Pricing per 1M tokens for each model (USD)
 * Updated: 2024 - verify current pricing at https://openai.com/pricing
 */
export const MODEL_PRICING: Record<OpenAIModel, ModelPricing> = {
  'gpt-4o-mini': { input: 0.15, output: 0.60 },
  'gpt-4o': { input: 2.50, output: 10.00 },
  'gpt-4-turbo': { input: 10.00, output: 30.00 },
  'gpt-4': { input: 30.00, output: 60.00 },
  'gpt-3.5-turbo': { input: 0.50, output: 1.50 },
};

/**
 * Default token limits per model
 */
export const MODEL_TOKEN_LIMITS: Record<OpenAIModel, TokenLimits> = {
  'gpt-4o-mini': { maxInputTokens: 128000, maxOutputTokens: 16384, maxTotalTokens: 128000 },
  'gpt-4o': { maxInputTokens: 128000, maxOutputTokens: 16384, maxTotalTokens: 128000 },
  'gpt-4-turbo': { maxInputTokens: 128000, maxOutputTokens: 4096, maxTotalTokens: 128000 },
  'gpt-4': { maxInputTokens: 8192, maxOutputTokens: 4096, maxTotalTokens: 8192 },
  'gpt-3.5-turbo': { maxInputTokens: 16385, maxOutputTokens: 4096, maxTotalTokens: 16385 },
};

// ============================================================================
// Environment Configuration
// ============================================================================

/**
 * Get tenant-specific token limits from environment
 * Falls back to defaults if not configured
 */
export function getTenantTokenLimits(tenantId?: string): TokenLimits {
  // Global limits from environment
  const globalMaxInput = parseInt(process.env.OPENAI_MAX_INPUT_TOKENS || '0', 10);
  const globalMaxOutput = parseInt(process.env.OPENAI_MAX_OUTPUT_TOKENS || '0', 10);
  const globalMaxTotal = parseInt(process.env.OPENAI_MAX_TOTAL_TOKENS || '0', 10);

  // Tenant-specific limits (if configured)
  // Format: OPENAI_TENANT_{TENANT_ID}_MAX_TOKENS
  if (tenantId) {
    const tenantMaxInput = parseInt(
      process.env[`OPENAI_TENANT_${tenantId.toUpperCase()}_MAX_INPUT`] || '0', 
      10
    );
    const tenantMaxOutput = parseInt(
      process.env[`OPENAI_TENANT_${tenantId.toUpperCase()}_MAX_OUTPUT`] || '0', 
      10
    );
    const tenantMaxTotal = parseInt(
      process.env[`OPENAI_TENANT_${tenantId.toUpperCase()}_MAX_TOTAL`] || '0', 
      10
    );

    if (tenantMaxInput || tenantMaxOutput || tenantMaxTotal) {
      return {
        maxInputTokens: tenantMaxInput || globalMaxInput || 100000,
        maxOutputTokens: tenantMaxOutput || globalMaxOutput || 16000,
        maxTotalTokens: tenantMaxTotal || globalMaxTotal || 100000,
      };
    }
  }

  // Default limits
  return {
    maxInputTokens: globalMaxInput || 100000,
    maxOutputTokens: globalMaxOutput || 16000,
    maxTotalTokens: globalMaxTotal || 100000,
  };
}

/**
 * Get default model from environment
 */
export function getDefaultModel(): OpenAIModel {
  const model = process.env.OPENAI_DEFAULT_MODEL as OpenAIModel;
  return model || 'gpt-4o-mini';
}

// ============================================================================
// Cost Estimation
// ============================================================================

/**
 * Estimate cost for a completion request
 */
export function estimateCost(
  model: OpenAIModel,
  inputTokens: number,
  outputTokens: number
): number {
  const pricing = MODEL_PRICING[model];
  if (!pricing) {
    console.warn(`Unknown model pricing for ${model}, using gpt-4o-mini`);
    return estimateCost('gpt-4o-mini', inputTokens, outputTokens);
  }

  const inputCost = (inputTokens / 1_000_000) * pricing.input;
  const outputCost = (outputTokens / 1_000_000) * pricing.output;
  
  return Number((inputCost + outputCost).toFixed(6));
}

/**
 * Estimate tokens from text (rough approximation)
 * Rule of thumb: ~4 characters per token for English
 */
export function estimateTokensFromText(text: string): number {
  return Math.ceil(text.length / 4);
}

// ============================================================================
// Token Counting & Validation
// ============================================================================

/**
 * Validate token limits before making a request
 */
export function validateTokenLimits(
  model: OpenAIModel,
  estimatedInputTokens: number,
  requestedOutputTokens: number,
  tenantLimits: TokenLimits
): void {
  const modelLimits = MODEL_TOKEN_LIMITS[model];
  
  // Check model limits
  if (estimatedInputTokens > modelLimits.maxInputTokens) {
    throw new OpenAIClientError(
      `Input tokens (${estimatedInputTokens}) exceed model limit (${modelLimits.maxInputTokens})`,
      'context_length_exceeded',
      false
    );
  }

  if (requestedOutputTokens > modelLimits.maxOutputTokens) {
    throw new OpenAIClientError(
      `Requested output tokens (${requestedOutputTokens}) exceed model limit (${modelLimits.maxOutputTokens})`,
      'token_limit_exceeded',
      false
    );
  }

  // Check tenant limits
  if (estimatedInputTokens > tenantLimits.maxInputTokens) {
    throw new OpenAIClientError(
      `Input tokens (${estimatedInputTokens}) exceed tenant limit (${tenantLimits.maxInputTokens})`,
      'token_limit_exceeded',
      false
    );
  }

  if (requestedOutputTokens > tenantLimits.maxOutputTokens) {
    throw new OpenAIClientError(
      `Requested output tokens (${requestedOutputTokens}) exceed tenant limit (${tenantLimits.maxOutputTokens})`,
      'token_limit_exceeded',
      false
    );
  }

  const totalTokens = estimatedInputTokens + requestedOutputTokens;
  if (totalTokens > tenantLimits.maxTotalTokens) {
    throw new OpenAIClientError(
      `Total tokens (${totalTokens}) exceed tenant limit (${tenantLimits.maxTotalTokens})`,
      'token_limit_exceeded',
      false
    );
  }
}

// ============================================================================
// Error Classification
// ============================================================================

/**
 * Classify an error from the OpenAI API
 */
export function classifyError(error: unknown): OpenAIClientError {
  if (error instanceof OpenAIClientError) {
    return error;
  }

  if (error instanceof OpenAI.APIError) {
    const status = error.status;
    
    // Rate limit errors
    if (status === 429) {
      return new OpenAIClientError(
        'Rate limit exceeded. Please retry after a delay.',
        'rate_limit',
        true,
        error
      );
    }

    // Authentication errors
    if (status === 401) {
      return new OpenAIClientError(
        'Invalid API key or unauthorized access.',
        'authentication_error',
        false,
        error
      );
    }

    // Model not found
    if (status === 404) {
      return new OpenAIClientError(
        'Model not found or not accessible.',
        'model_not_found',
        false,
        error
      );
    }

    // Context length exceeded
    if (error.message.includes('context_length_exceeded') || 
        error.message.includes('maximum context length')) {
      return new OpenAIClientError(
        'Request exceeds maximum context length.',
        'context_length_exceeded',
        false,
        error
      );
    }

    // Invalid request
    if (status === 400) {
      return new OpenAIClientError(
        `Invalid request: ${error.message}`,
        'invalid_request',
        false,
        error
      );
    }

    // Server errors (retryable)
    if (status && status >= 500) {
      return new OpenAIClientError(
        'Server error from OpenAI. Retrying may help.',
        'unknown',
        true,
        error
      );
    }
  }

  if (error instanceof OpenAI.APIConnectionError) {
    return new OpenAIClientError(
      'Network error connecting to OpenAI.',
      'network_error',
      true,
      error
    );
  }

  if (error instanceof OpenAI.APIConnectionTimeoutError) {
    return new OpenAIClientError(
      'Request to OpenAI timed out.',
      'timeout',
      true,
      error
    );
  }

  if (error instanceof Error) {
    return new OpenAIClientError(
      error.message,
      'unknown',
      false,
      error
    );
  }

  return new OpenAIClientError(
    'An unknown error occurred.',
    'unknown',
    false
  );
}

// ============================================================================
// Retry Logic
// ============================================================================

/**
 * Default retry configuration
 */
export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  initialDelayMs: 1000,
  maxDelayMs: 30000,
  backoffMultiplier: 2,
  retryableErrors: ['rate_limit', 'timeout', 'network_error'],
};

/**
 * Calculate delay for retry attempt with exponential backoff
 */
export function calculateRetryDelay(
  attempt: number,
  config: RetryConfig
): number {
  const delay = config.initialDelayMs * Math.pow(config.backoffMultiplier, attempt);
  return Math.min(delay, config.maxDelayMs);
}

/**
 * Sleep for a specified duration
 */
function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// ============================================================================
// OpenAI Client Wrapper
// ============================================================================

/**
 * OpenAI Client with cost control, token limits, and retry logic
 */
export class OpenAIClient {
  private client: OpenAI;
  private defaultModel: OpenAIModel;
  private defaultRetryConfig: RetryConfig;

  constructor(apiKey?: string) {
    const key = apiKey || process.env.OPENAI_API_KEY;
    
    if (!key) {
      throw new OpenAIClientError(
        'OpenAI API key is required. Set OPENAI_API_KEY environment variable.',
        'authentication_error',
        false
      );
    }

    this.client = new OpenAI({
      apiKey: key,
      timeout: 60000, // 60 second timeout
      maxRetries: 0, // We handle retries ourselves
    });

    this.defaultModel = getDefaultModel();
    this.defaultRetryConfig = DEFAULT_RETRY_CONFIG;
  }

  /**
   * Create a chat completion with full error handling and retry logic
   */
  async createCompletion(
    prompt: string,
    options: CompletionOptions = {}
  ): Promise<CompletionResult> {
    const {
      model = this.defaultModel,
      maxTokens = 4096,
      temperature = 0.7,
      topP = 1,
      systemPrompt,
      tenantId,
      retryConfig = {},
    } = options;

    const retry = { ...this.defaultRetryConfig, ...retryConfig };
    const tenantLimits = getTenantTokenLimits(tenantId);
    
    // Estimate input tokens
    const fullPrompt = systemPrompt 
      ? `${systemPrompt}\n\n${prompt}` 
      : prompt;
    const estimatedInputTokens = estimateTokensFromText(fullPrompt);

    // Validate token limits before making request
    validateTokenLimits(model, estimatedInputTokens, maxTokens, tenantLimits);

    // Prepare messages
    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [];
    
    if (systemPrompt) {
      messages.push({ role: 'system', content: systemPrompt });
    }
    messages.push({ role: 'user', content: prompt });

    // Execute with retry logic
    return this.executeWithRetry(
      async () => {
        const response = await this.client.chat.completions.create({
          model,
          messages,
          max_tokens: maxTokens,
          temperature,
          top_p: topP,
        });

        const choice = response.choices[0];
        if (!choice?.message?.content) {
          throw new OpenAIClientError(
            'No content in response from OpenAI',
            'invalid_request',
            false
          );
        }

        const usage: UsageStats = {
          promptTokens: response.usage?.prompt_tokens || estimatedInputTokens,
          completionTokens: response.usage?.completion_tokens || 0,
          totalTokens: response.usage?.total_tokens || 0,
          estimatedCost: estimateCost(
            model,
            response.usage?.prompt_tokens || estimatedInputTokens,
            response.usage?.completion_tokens || 0
          ),
          model,
        };

        return {
          content: choice.message.content,
          usage,
          model,
          finishReason: choice.finish_reason || 'stop',
        };
      },
      retry
    );
  }

  /**
   * Create a streaming chat completion
   */
  async *createStreamingCompletion(
    prompt: string,
    options: CompletionOptions = {}
  ): AsyncGenerator<string, UsageStats, unknown> {
    const {
      model = this.defaultModel,
      maxTokens = 4096,
      temperature = 0.7,
      topP = 1,
      systemPrompt,
      tenantId,
    } = options;

    const tenantLimits = getTenantTokenLimits(tenantId);
    
    // Estimate input tokens
    const fullPrompt = systemPrompt 
      ? `${systemPrompt}\n\n${prompt}` 
      : prompt;
    const estimatedInputTokens = estimateTokensFromText(fullPrompt);

    // Validate token limits
    validateTokenLimits(model, estimatedInputTokens, maxTokens, tenantLimits);

    // Prepare messages
    const messages: OpenAI.Chat.ChatCompletionMessageParam[] = [];
    
    if (systemPrompt) {
      messages.push({ role: 'system', content: systemPrompt });
    }
    messages.push({ role: 'user', content: prompt });

    const stream = await this.client.chat.completions.create({
      model,
      messages,
      max_tokens: maxTokens,
      temperature,
      top_p: topP,
      stream: true,
    });

    let completionTokens = 0;

    for await (const chunk of stream) {
      const content = chunk.choices[0]?.delta?.content;
      if (content) {
        completionTokens += estimateTokensFromText(content);
        yield content;
      }
    }

    // Return final usage stats
    return {
      promptTokens: estimatedInputTokens,
      completionTokens,
      totalTokens: estimatedInputTokens + completionTokens,
      estimatedCost: estimateCost(model, estimatedInputTokens, completionTokens),
      model,
    };
  }

  /**
   * Execute a function with retry logic
   */
  private async executeWithRetry<T>(
    fn: () => Promise<T>,
    config: RetryConfig
  ): Promise<T> {
    let lastError: OpenAIClientError | null = null;

    for (let attempt = 0; attempt <= config.maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        const classified = classifyError(error);
        lastError = classified;

        // Check if error is retryable
        if (!classified.retryable || !config.retryableErrors.includes(classified.type)) {
          throw classified;
        }

        // Check if we've exhausted retries
        if (attempt >= config.maxRetries) {
          throw classified;
        }

        // Wait before retrying
        const delay = calculateRetryDelay(attempt, config);
        console.warn(
          `OpenAI request failed (attempt ${attempt + 1}/${config.maxRetries + 1}). ` +
          `Retrying in ${delay}ms. Error: ${classified.message}`
        );
        await sleep(delay);
      }
    }

    throw lastError || new OpenAIClientError('Unknown error', 'unknown', false);
  }

  /**
   * Get the raw OpenAI client for advanced usage
   */
  getRawClient(): OpenAI {
    return this.client;
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

let clientInstance: OpenAIClient | null = null;

/**
 * Get the singleton OpenAI client instance
 */
export function getOpenAIClient(): OpenAIClient {
  if (!clientInstance) {
    clientInstance = new OpenAIClient();
  }
  return clientInstance;
}

/**
 * Reset the singleton instance (useful for testing)
 */
export function resetOpenAIClient(): void {
  clientInstance = null;
}

// ============================================================================
// Convenience Functions
// ============================================================================

/**
 * Quick completion helper
 */
export async function complete(
  prompt: string,
  options?: CompletionOptions
): Promise<string> {
  const client = getOpenAIClient();
  const result = await client.createCompletion(prompt, options);
  return result.content;
}

/**
 * Quick completion with system prompt helper
 */
export async function completeWithSystem(
  systemPrompt: string,
  userPrompt: string,
  options?: Omit<CompletionOptions, 'systemPrompt'>
): Promise<CompletionResult> {
  const client = getOpenAIClient();
  return client.createCompletion(userPrompt, {
    ...options,
    systemPrompt,
  });
}