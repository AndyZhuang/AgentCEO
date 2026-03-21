/**
 * LLM Provider Factory
 * 
 * Factory pattern for registering and creating LLM provider instances.
 * Enables dynamic provider registration and retrieval.
 * 
 * @module lib/ai/providers/factory
 */

import type {
  LLMProvider,
  LLMProviderId,
  ProviderConfig,
  ProviderFactoryFn,
  ProviderRegistration,
} from './types';

/**
 * Provider Factory for managing LLM provider instances
 * 
 * Implements the Factory pattern for creating and managing provider instances.
 * Supports registration, retrieval, and listing of providers.
 */
export class ProviderFactory {
  private providers: Map<LLMProviderId, ProviderRegistration> = new Map();
  private instances: Map<LLMProviderId, LLMProvider> = new Map();
  private defaultProviderId: LLMProviderId | null = null;

  /**
   * Register a provider with the factory
   * 
   * @param registration - Provider registration details
   * @throws Error if provider is already registered
   */
  registerProvider(registration: ProviderRegistration): void {
    if (this.providers.has(registration.id)) {
      throw new Error(`Provider '${registration.id}' is already registered`);
    }

    this.providers.set(registration.id, registration);

    if (registration.isDefault) {
      this.defaultProviderId = registration.id;
    }
  }

  /**
   * Unregister a provider from the factory
   * 
   * @param providerId - ID of the provider to unregister
   * @returns True if provider was unregistered, false if not found
   */
  unregisterProvider(providerId: LLMProviderId): boolean {
    const deleted = this.providers.delete(providerId);
    this.instances.delete(providerId);

    if (this.defaultProviderId === providerId) {
      this.defaultProviderId = null;
    }

    return deleted;
  }

  /**
   * Get a provider instance by ID
   * 
   * @param providerId - ID of the provider to get
   * @param config - Configuration for the provider (required if not cached)
   * @returns The provider instance
   * @throws Error if provider is not registered or config is missing
   */
  getProvider(providerId: LLMProviderId, config?: ProviderConfig): LLMProvider {
    const cached = this.instances.get(providerId);
    if (cached) {
      return cached;
    }

    const registration = this.providers.get(providerId);
    if (!registration) {
      throw new Error(`Provider '${providerId}' is not registered`);
    }

    if (!config) {
      throw new Error(
        `Configuration required for provider '${providerId}' (not cached)`
      );
    }

    const provider = registration.factory(config);
    this.instances.set(providerId, provider);
    return provider;
  }

  /**
   * Get a provider instance, creating it if necessary
   * 
   * @param providerId - ID of the provider to get
   * @param config - Configuration for the provider
   * @returns The provider instance
   */
  getOrCreateProvider(providerId: LLMProviderId, config: ProviderConfig): LLMProvider {
    return this.getProvider(providerId, config);
  }

  /**
   * Check if a provider is registered
   * 
   * @param providerId - ID of the provider to check
   * @returns True if the provider is registered
   */
  hasProvider(providerId: LLMProviderId): boolean {
    return this.providers.has(providerId);
  }

  /**
   * List all registered provider IDs
   * 
   * @returns Array of registered provider IDs
   */
  listProviders(): LLMProviderId[] {
    return Array.from(this.providers.keys());
  }

  /**
   * List all registered providers with their metadata
   * 
   * @returns Array of provider registrations
   */
  listProviderRegistrations(): ProviderRegistration[] {
    return Array.from(this.providers.values());
  }

  /**
   * Get the default provider
   * 
   * @param config - Configuration for the provider (required if not cached)
   * @returns The default provider instance
   * @throws Error if no default provider is set
   */
  getDefaultProvider(config?: ProviderConfig): LLMProvider {
    if (!this.defaultProviderId) {
      throw new Error('No default provider has been set');
    }

    return this.getProvider(this.defaultProviderId, config);
  }

  /**
   * Set the default provider
   * 
   * @param providerId - ID of the provider to set as default
   * @throws Error if provider is not registered
   */
  setDefaultProvider(providerId: LLMProviderId): void {
    if (!this.providers.has(providerId)) {
      throw new Error(`Provider '${providerId}' is not registered`);
    }

    this.defaultProviderId = providerId;
  }

  /**
   * Get the default provider ID
   * 
   * @returns The default provider ID or null if not set
   */
  getDefaultProviderId(): LLMProviderId | null {
    return this.defaultProviderId;
  }

  /**
   * Clear all cached provider instances
   * Useful for testing or when configurations change
   */
  clearCache(): void {
    this.instances.clear();
  }

  /**
   * Clear all registrations and cached instances
   */
  clear(): void {
    this.providers.clear();
    this.instances.clear();
    this.defaultProviderId = null;
  }

  /**
   * Create a new provider instance without caching
   * 
   * @param providerId - ID of the provider to create
   * @param config - Configuration for the provider
   * @returns A new provider instance
   * @throws Error if provider is not registered
   */
  createProvider(providerId: LLMProviderId, config: ProviderConfig): LLMProvider {
    const registration = this.providers.get(providerId);
    if (!registration) {
      throw new Error(`Provider '${providerId}' is not registered`);
    }

    return registration.factory(config);
  }

  /**
   * Get the number of registered providers
   * 
   * @returns Number of registered providers
   */
  get size(): number {
    return this.providers.size;
  }
}

// Singleton instance for global access
let globalFactory: ProviderFactory | null = null;

/**
 * Get the global provider factory instance
 * 
 * @returns The global ProviderFactory instance
 */
export function getProviderFactory(): ProviderFactory {
  if (!globalFactory) {
    globalFactory = new ProviderFactory();
  }
  return globalFactory;
}

/**
 * Reset the global provider factory (useful for testing)
 */
export function resetProviderFactory(): void {
  globalFactory = null;
}

/**
 * Convenience function to register a provider globally
 * 
 * @param registration - Provider registration details
 */
export function registerProvider(registration: ProviderRegistration): void {
  getProviderFactory().registerProvider(registration);
}

/**
 * Convenience function to get a provider globally
 * 
 * @param providerId - ID of the provider to get
 * @param config - Configuration for the provider
 * @returns The provider instance
 */
export function getProvider(
  providerId: LLMProviderId,
  config: ProviderConfig
): LLMProvider {
  return getProviderFactory().getProvider(providerId, config);
}

/**
 * Convenience function to get the default provider globally
 * 
 * @param config - Configuration for the provider
 * @returns The default provider instance
 */
export function getDefaultProvider(config: ProviderConfig): LLMProvider {
  return getProviderFactory().getDefaultProvider(config);
}