/**
 * LLM Provider Abstraction Layer - Core Types
 * 
 * This module defines the core types and interfaces for the LLM provider abstraction layer.
 * It enables supporting multiple LLM providers (OpenAI, Claude, Alibaba, Minimax, Google)
 * through a unified interface.
 * 
 * @module lib/ai/providers/types
 */

// ============================================================================
// Provider Identification
// ============================================================================

/**
 * Supported LLM provider identifiers
 */
export type LLMProviderId = 'openai' | 'claude' | 'alibaba' | 'minimax' | 'google';

/**
 * Error types for LLM operations
 */
export type LLMErrorType =
  | 'rate_limit'
  | 'token_limit_exceeded'
  | 'invalid_request'
  | 'authentication_error'
  | 'model_not_found'
  | 'context_length_exceeded'
  | 'timeout'
  | 'network_error'
  | 'provider_unavailable'
  | 'unknown';

// ============================================================================
// Model Configuration
// ============================================================================

/**
 * Pricing configuration for a model
 * Prices are per 1M tokens in USD
 */
export interface ModelPricing {
  /** Cost per 1M input tokens in USD */
  input: number;
  /** Cost per 1M output tokens in USD */
  output: number;
}

/**
 * Token limits for a model
 */
export interface TokenLimits {
  /** Maximum input tokens allowed */
  maxInputTokens: number;
  /** Maximum output tokens allowed */
  maxOutputTokens: number;
  /** Maximum total tokens (input + output) */
  maxTotalTokens: number;
}

/**
 * Model metadata and configuration
 */
export interface LLMModel {
  /** Unique model identifier (e.g., 'gpt-4o-mini') */
  id: string;
  /** Human-readable model name */
  name: string;
  /** Maximum tokens supported by this model */
  maxTokens: number;
  /** Pricing information per 1M tokens */
  pricing: ModelPricing;
  /** Token limits for this model */
  tokenLimits: TokenLimits;
  /** Whether this model supports streaming */
  supportsStreaming: boolean;
  /** Whether this model supports function calling */
  supportsFunctionCalling: boolean;
  /** Whether this model supports vision/image input */
  supportsVision: boolean;
  /** Optional description of the model */
  description?: string;
}

// ============================================================================
// Request/Response Types
// ============================================================================

/**
 * Usage statistics for a completion request
 */
export interface UsageStats {
  /** Number of tokens in the prompt */
  promptTokens: number;
  /** Number of tokens in the completion */
  completionTokens: number;
  /** Total tokens used */
  totalTokens: number;
  /** Estimated cost in USD */
  estimatedCost: number;
  /** Model used for the completion */
  model: string;
}

/**
 * Standard completion request format
 */
export interface CompletionRequest {
  /** The prompt to complete */
  prompt: string;
  /** Optional system prompt to set context */
  systemPrompt?: string;
  /** Model to use (defaults to provider's default model) */
  model?: string;
  /** Maximum tokens to generate */
  maxTokens?: number;
  /** Temperature for sampling (0-2) */
  temperature?: number;
  /** Top-p sampling parameter */
  topP?: number;
  /** Tenant identifier for rate limiting and billing */
  tenantId: string;
  /** Stop sequences */
  stopSequences?: string[];
  /** Whether to stream the response */
  stream?: boolean;
  /** Additional provider-specific options */
  metadata?: Record<string, unknown>;
}

/**
 * Standard completion response format
 */
export interface CompletionResponse {
  /** The generated content */
  content: string;
  /** Usage statistics for this request */
  usage: UsageStats;
  /** Model used for the completion */
  model: string;
  /** Provider that handled this request */
  providerId: LLMProviderId;
  /** Reason the completion finished */
  finishReason?: string;
  /** Request ID from the provider (for debugging/logging) */
  requestId?: string;
  /** Timestamp when the request was made */
  timestamp?: Date;
}

/**
 * Streaming chunk for real-time responses
 */
export interface StreamChunk {
  /** Chunk of content */
  content: string;
  /** Whether this is the final chunk */
  isFinal: boolean;
  /** Finish reason (only on final chunk) */
  finishReason?: string;
}

/**
 * Result of validating an API key
 */
export interface ApiKeyValidationResult {
  /** Whether the key is valid */
  valid: boolean;
  /** Optional error message if invalid */
  error?: string;
  /** Optional metadata about the key (e.g., permissions, limits) */
  metadata?: Record<string, unknown>;
}

// ============================================================================
// Provider Configuration
// ============================================================================

/**
 * Configuration for a provider instance
 */
export interface ProviderConfig {
  /** API key for authentication */
  apiKey: string;
  /** Base URL for API requests (optional, for proxies or custom endpoints) */
  baseUrl?: string;
  /** Default model to use */
  defaultModel?: string;
  /** Default temperature for completions */
  defaultTemperature?: number;
  /** Default max tokens for completions */
  defaultMaxTokens?: number;
  /** Request timeout in milliseconds */
  timeout?: number;
  /** Maximum retries for failed requests */
  maxRetries?: number;
  /** Additional provider-specific configuration */
  extra?: Record<string, unknown>;
}

/**
 * Retry configuration for failed requests
 */
export interface RetryConfig {
  /** Maximum number of retry attempts */
  maxRetries: number;
  /** Initial delay before first retry in milliseconds */
  initialDelayMs: number;
  /** Maximum delay between retries in milliseconds */
  maxDelayMs: number;
  /** Multiplier for exponential backoff */
  backoffMultiplier: number;
  /** Error types that should trigger a retry */
  retryableErrors: LLMErrorType[];
}

// ============================================================================
// Provider Interface
// ============================================================================

/**
 * Main interface that all LLM providers must implement
 * 
 * This interface defines the contract for LLM providers, enabling
 * a unified API for working with different AI services.
 */
export interface LLMProvider {
  /** Unique identifier for this provider */
  readonly id: LLMProviderId;
  
  /** Human-readable name for this provider */
  readonly name: string;
  
  /** List of models supported by this provider */
  readonly models: LLMModel[];
  
  /** Default model for this provider */
  readonly defaultModel: string;
  
  /**
   * Create a completion for the given request
   * 
   * @param request - The completion request
   * @returns Promise resolving to the completion response
   * @throws LLMProviderError if the request fails
   */
  complete(request: CompletionRequest): Promise<CompletionResponse>;
  
  /**
   * Create a streaming completion for the given request
   * 
   * @param request - The completion request
   * @returns AsyncGenerator yielding stream chunks
   * @throws LLMProviderError if the request fails
   */
  stream?(request: CompletionRequest): AsyncGenerator<StreamChunk, UsageStats, unknown>;
  
  /**
   * Estimate the cost for a given number of tokens
   * 
   * @param inputTokens - Number of input tokens
   * @param outputTokens - Number of output tokens
   * @param model - Model to use for pricing (defaults to provider's default)
   * @returns Estimated cost in USD
   */
  estimateCost(inputTokens: number, outputTokens: number, model?: string): number;
  
  /**
   * Validate an API key for this provider
   * 
   * @param key - The API key to validate
   * @returns Promise resolving to validation result
   */
  validateApiKey(key: string): Promise<ApiKeyValidationResult>;
  
  /**
   * Get a model by its ID
   * 
   * @param modelId - The model ID to look up
   * @returns The model configuration or undefined if not found
   */
  getModel(modelId: string): LLMModel | undefined;
  
  /**
   * Check if a model is supported by this provider
   * 
   * @param modelId - The model ID to check
   * @returns True if the model is supported
   */
  supportsModel(modelId: string): boolean;
  
  /**
   * Get the token limits for a specific model
   * 
   * @param modelId - The model ID (defaults to provider's default)
   * @returns Token limits for the model
   */
  getTokenLimits(modelId?: string): TokenLimits;
}

// ============================================================================
// Error Handling
// ============================================================================

/**
 * Custom error class for LLM provider operations
 */
export class LLMProviderError extends Error {
  /** Type of error that occurred */
  public readonly type: LLMErrorType;
  
  /** Whether this error can be retried */
  public readonly retryable: boolean;
  
  /** The original error that caused this error */
  public readonly originalError?: Error;
  
  /** Usage stats at the time of error (if available) */
  public readonly usage?: Partial<UsageStats>;
  
  /** The provider that threw this error */
  public readonly providerId: LLMProviderId;

  constructor(
    message: string,
    type: LLMErrorType,
    providerId: LLMProviderId,
    retryable: boolean = false,
    originalError?: Error,
    usage?: Partial<UsageStats>
  ) {
    super(message);
    this.name = 'LLMProviderError';
    this.type = type;
    this.providerId = providerId;
    this.retryable = retryable;
    this.originalError = originalError;
    this.usage = usage;
  }
}

// ============================================================================
// Provider Factory Types
// ============================================================================

/**
 * Factory function type for creating provider instances
 */
export type ProviderFactoryFn = (config: ProviderConfig) => LLMProvider;

/**
 * Registration entry for a provider
 */
export interface ProviderRegistration {
  /** Provider identifier */
  id: LLMProviderId;
  
  /** Factory function to create provider instances */
  factory: ProviderFactoryFn;
  
  /** Whether this is the default provider */
  isDefault?: boolean;
  
  /** Human-readable description of the provider */
  description?: string;
}

// ============================================================================
// Default Configurations
// ============================================================================

/**
 * Default retry configuration
 */
export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  initialDelayMs: 1000,
  maxDelayMs: 30000,
  backoffMultiplier: 2,
  retryableErrors: ['rate_limit', 'timeout', 'network_error', 'provider_unavailable'],
};

/**
 * Default token limits when not specified by model
 */
export const DEFAULT_TOKEN_LIMITS: TokenLimits = {
  maxInputTokens: 100000,
  maxOutputTokens: 16000,
  maxTotalTokens: 100000,
};