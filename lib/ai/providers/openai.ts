/**
 * OpenAI Provider Adapter
 * 
 * Implements the LLMProvider interface to wrap the existing OpenAI client,
 * providing a unified interface for the LLM provider abstraction layer.
 * 
 * @module lib/ai/providers/openai
 */

import type { 
  LLMProvider, 
  LLMModel, 
  CompletionRequest, 
  CompletionResponse,
  LLMProviderId,
  ApiKeyValidationResult,
  TokenLimits,
} from './types';
import {
  getOpenAIClient,
  estimateCost,
  estimateTokensFromText,
  getDefaultModel,
  MODEL_PRICING,
  MODEL_TOKEN_LIMITS,
  type OpenAIModel,
  type UsageStats,
} from '../openai';
import { registerProvider } from './factory';

// ============================================================================
// Model Configuration
// ============================================================================

/**
 * OpenAI models mapped to the LLMModel interface
 */
const OPENAI_MODELS: LLMModel[] = [
  {
    id: 'gpt-4o-mini',
    name: 'GPT-4o Mini',
    maxTokens: 16384,
    pricing: MODEL_PRICING['gpt-4o-mini'],
    tokenLimits: MODEL_TOKEN_LIMITS['gpt-4o-mini'],
    supportsStreaming: true,
    supportsFunctionCalling: true,
    supportsVision: true,
    description: 'Fast, affordable model for most tasks',
  },
  {
    id: 'gpt-4o',
    name: 'GPT-4o',
    maxTokens: 16384,
    pricing: MODEL_PRICING['gpt-4o'],
    tokenLimits: MODEL_TOKEN_LIMITS['gpt-4o'],
    supportsStreaming: true,
    supportsFunctionCalling: true,
    supportsVision: true,
    description: 'Most capable model for complex tasks',
  },
  {
    id: 'gpt-4-turbo',
    name: 'GPT-4 Turbo',
    maxTokens: 4096,
    pricing: MODEL_PRICING['gpt-4-turbo'],
    tokenLimits: MODEL_TOKEN_LIMITS['gpt-4-turbo'],
    supportsStreaming: true,
    supportsFunctionCalling: true,
    supportsVision: true,
    description: 'Fast GPT-4 model with vision support',
  },
  {
    id: 'gpt-4',
    name: 'GPT-4',
    maxTokens: 4096,
    pricing: MODEL_PRICING['gpt-4'],
    tokenLimits: MODEL_TOKEN_LIMITS['gpt-4'],
    supportsStreaming: true,
    supportsFunctionCalling: true,
    supportsVision: false,
    description: 'Previous generation GPT-4 model',
  },
  {
    id: 'gpt-3.5-turbo',
    name: 'GPT-3.5 Turbo',
    maxTokens: 4096,
    pricing: MODEL_PRICING['gpt-3.5-turbo'],
    tokenLimits: MODEL_TOKEN_LIMITS['gpt-3.5-turbo'],
    supportsStreaming: true,
    supportsFunctionCalling: true,
    supportsVision: false,
    description: 'Fast and affordable model',
  },
];

// ============================================================================
// Provider Implementation
// ============================================================================

/**
 * OpenAI Provider implementing the LLMProvider interface
 * 
 * Wraps the existing OpenAI client to provide a unified interface
 * for the LLM provider abstraction layer.
 */
export class OpenAIProvider implements LLMProvider {
  readonly id: LLMProviderId = 'openai';
  readonly name = 'OpenAI';
  readonly models = OPENAI_MODELS;
  readonly defaultModel: string = getDefaultModel();

  /**
   * Get a model by its ID
   */
  getModel(modelId: string): LLMModel | undefined {
    return this.models.find(m => m.id === modelId);
  }

  /**
   * Check if a model is supported by this provider
   */
  supportsModel(modelId: string): boolean {
    return this.models.some(m => m.id === modelId);
  }

  /**
   * Get the token limits for a specific model
   */
  getTokenLimits(modelId?: string): TokenLimits {
    const model = modelId || this.defaultModel;
    const modelConfig = this.getModel(model);
    if (modelConfig) {
      return modelConfig.tokenLimits;
    }
    // Return default limits if model not found
    return {
      maxInputTokens: 100000,
      maxOutputTokens: 16000,
      maxTotalTokens: 100000,
    };
  }

  /**
   * Estimate the cost for a given number of tokens
   */
  estimateCost(inputTokens: number, outputTokens: number, model?: string): number {
    const modelId = model || this.defaultModel;
    // Validate that it's a valid OpenAI model
    if (!this.supportsModel(modelId)) {
      console.warn(`Unknown model ${modelId}, using default model for cost estimation`);
      return estimateCost(
        getDefaultModel() as OpenAIModel,
        inputTokens,
        outputTokens
      );
    }
    return estimateCost(modelId as OpenAIModel, inputTokens, outputTokens);
  }

  /**
   * Create a completion for the given request
   */
  async complete(request: CompletionRequest): Promise<CompletionResponse> {
    const client = getOpenAIClient();
    
    // Map CompletionRequest to CompletionOptions
    const options = {
      model: (request.model || this.defaultModel) as OpenAIModel,
      maxTokens: request.maxTokens,
      temperature: request.temperature,
      topP: request.topP,
      systemPrompt: request.systemPrompt,
      tenantId: request.tenantId,
    };

    const result = await client.createCompletion(request.prompt, options);

    // Map CompletionResult to CompletionResponse
    return {
      content: result.content,
      usage: this.mapUsageStats(result.usage),
      model: result.model,
      providerId: this.id,
      finishReason: result.finishReason,
      timestamp: new Date(),
    };
  }

  /**
   * Validate an API key for this provider
   */
  async validateApiKey(key: string): Promise<ApiKeyValidationResult> {
    try {
      // Create a temporary client with the provided key
      const { OpenAIClient } = await import('../openai');
      const testClient = new OpenAIClient(key);
      
      // Make a minimal request to validate the key
      await testClient.createCompletion('test', {
        maxTokens: 1,
        model: 'gpt-4o-mini',
      });
      
      return {
        valid: true,
        metadata: {
          validatedAt: new Date().toISOString(),
        },
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown error';
      return {
        valid: false,
        error: message,
      };
    }
  }

  /**
   * Map internal UsageStats to the provider interface UsageStats
   */
  private mapUsageStats(usage: UsageStats): CompletionResponse['usage'] {
    return {
      promptTokens: usage.promptTokens,
      completionTokens: usage.completionTokens,
      totalTokens: usage.totalTokens,
      estimatedCost: usage.estimatedCost,
      model: usage.model,
    };
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

/**
 * Singleton instance of the OpenAI provider
 */
export const openaiProvider = new OpenAIProvider();

// ============================================================================
// Factory Registration
// ============================================================================

// Auto-register with the factory
registerProvider({
  id: 'openai',
  factory: () => openaiProvider,
  description: 'OpenAI GPT models (GPT-4o, GPT-4, GPT-3.5 Turbo)',
});
