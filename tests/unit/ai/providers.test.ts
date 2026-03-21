import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  getProviderFactory,
  resetProviderFactory,
  registerProvider,
  getProvider,
  getDefaultProvider,
} from '../../../lib/ai/providers/factory';
import type { LLMProvider, LLMProviderId, ProviderConfig } from '../../../lib/ai/providers/types';

// Mock provider for testing
class MockProvider implements LLMProvider {
  readonly id: LLMProviderId;
  readonly name: string;
  readonly models = [];
  readonly defaultModel = 'mock-model';

  constructor(id: LLMProviderId, name: string) {
    this.id = id;
    this.name = name;
  }

  async complete() {
    return {
      content: 'mock response',
      usage: { promptTokens: 10, completionTokens: 10, totalTokens: 20, estimatedCost: 0.001, model: 'mock-model' },
      model: 'mock-model',
      providerId: this.id,
    };
  }

  estimateCost() {
    return 0.001;
  }

  async validateApiKey() {
    return { valid: true };
  }

  getModel() {
    return undefined;
  }

  supportsModel() {
    return false;
  }

  getTokenLimits() {
    return { maxInputTokens: 1000, maxOutputTokens: 1000, maxTotalTokens: 2000 };
  }
}

describe('Provider Factory', () => {
  beforeEach(() => {
    // Reset the factory singleton before each test
    resetProviderFactory();
  });

  describe('registerProvider', () => {
    it('registers a provider successfully', () => {
      const config: ProviderConfig = { apiKey: 'test-key' };
      
      registerProvider({
        id: 'openai',
        factory: () => new MockProvider('openai', 'Test Provider'),
        isDefault: true,
      });

      const factory = getProviderFactory();
      const provider = factory.getProvider('openai', config);
      
      expect(provider).toBeDefined();
      expect(provider.id).toBe('openai');
      expect(provider.name).toBe('Test Provider');
    });

    it('throws error when registering duplicate provider', () => {
      registerProvider({
        id: 'openai',
        factory: () => new MockProvider('openai', 'First Provider'),
      });

      expect(() => {
        registerProvider({
          id: 'openai',
          factory: () => new MockProvider('openai', 'Second Provider'),
        });
      }).toThrow(/already registered/);
    });

    it('sets default provider', () => {
      registerProvider({
        id: 'claude',
        factory: () => new MockProvider('claude', 'Claude'),
        isDefault: true,
      });

      registerProvider({
        id: 'openai',
        factory: () => new MockProvider('openai', 'OpenAI'),
      });

      const defaultProvider = getDefaultProvider({ apiKey: 'test' });
      expect(defaultProvider.id).toBe('claude');
    });
  });

  describe('getProvider', () => {
    it('returns registered provider', () => {
      registerProvider({
        id: 'openai',
        factory: () => new MockProvider('openai', 'OpenAI'),
      });

      const provider = getProvider('openai', { apiKey: 'test' });
      expect(provider.id).toBe('openai');
    });

    it('throws error for unregistered provider', () => {
      expect(() => {
        getProvider('unknown' as LLMProviderId, { apiKey: 'test' });
      }).toThrow(/not registered/);
    });
  });

  describe('getDefaultProvider', () => {
    it('throws error when no default provider set', () => {
      registerProvider({
        id: 'openai',
        factory: () => new MockProvider('openai', 'OpenAI'),
      });

      expect(() => {
        getDefaultProvider({ apiKey: 'test' });
      }).toThrow(/No default provider/);
    });

    it('returns explicitly marked default provider', () => {
      registerProvider({
        id: 'openai',
        factory: () => new MockProvider('openai', 'OpenAI'),
      });

      registerProvider({
        id: 'claude',
        factory: () => new MockProvider('claude', 'Claude'),
        isDefault: true,
      });

      const provider = getDefaultProvider({ apiKey: 'test' });
      expect(provider.id).toBe('claude');
    });
  });

  describe('resetProviderFactory', () => {
    it('clears all registered providers', () => {
      registerProvider({
        id: 'openai',
        factory: () => new MockProvider('openai', 'OpenAI'),
      });

      resetProviderFactory();

      expect(() => {
        getProvider('openai', { apiKey: 'test' });
      }).toThrow(/not registered/);
    });
  });
});

describe('Provider Interface', () => {
  it('has required properties', () => {
    const provider = new MockProvider('openai', 'Test');
    
    expect(provider.id).toBeDefined();
    expect(provider.name).toBeDefined();
    expect(provider.models).toBeDefined();
    expect(provider.defaultModel).toBeDefined();
    expect(typeof provider.complete).toBe('function');
    expect(typeof provider.estimateCost).toBe('function');
    expect(typeof provider.validateApiKey).toBe('function');
    expect(typeof provider.getModel).toBe('function');
    expect(typeof provider.supportsModel).toBe('function');
    expect(typeof provider.getTokenLimits).toBe('function');
  });
});