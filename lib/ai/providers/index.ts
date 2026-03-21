/**
 * LLM Provider Abstraction Layer
 * 
 * This module provides a unified interface for working with multiple LLM providers.
 * 
 * @example
 * ```typescript
 * import { 
 *   registerProvider, 
 *   getProvider, 
 *   type LLMProvider,
 *   type CompletionRequest 
 * } from '@/lib/ai/providers';
 * 
 * // Register a provider
 * registerProvider({
 *   id: 'openai',
 *   factory: (config) => new OpenAIProvider(config),
 *   isDefault: true,
 * });
 * 
 * // Get a provider and make a completion
 * const provider = getProvider('openai', { apiKey: process.env.OPENAI_API_KEY });
 * const response = await provider.complete({
 *   prompt: 'Hello, world!',
 *   tenantId: 'tenant-123',
 * });
 * ```
 * 
 * @module lib/ai/providers
 */

// Core types
export type {
  LLMProviderId,
  LLMErrorType,
  ModelPricing,
  TokenLimits,
  LLMModel,
  UsageStats,
  CompletionRequest,
  CompletionResponse,
  StreamChunk,
  ApiKeyValidationResult,
  ProviderConfig,
  RetryConfig,
  LLMProvider,
  ProviderFactoryFn,
  ProviderRegistration,
} from './types';

// Error class
export { LLMProviderError } from './types';

// Default configurations
export { 
  DEFAULT_RETRY_CONFIG, 
  DEFAULT_TOKEN_LIMITS 
} from './types';

// Factory
export {
  ProviderFactory,
  getProviderFactory,
  resetProviderFactory,
  registerProvider,
  getProvider,
  getDefaultProvider,
} from './factory';

// Claude Provider
export { ClaudeProvider, createClaudeProvider } from './claude';

// Alibaba Provider
export { AlibabaProvider, createAlibabaProvider, ALIBABA_MODELS } from './alibaba';

// Minimax Provider
export { MinimaxProvider, createMinimaxProvider, MINIMAX_MODELS } from './minimax';

// Google Provider
export { GoogleProvider, createGoogleProvider } from './google';