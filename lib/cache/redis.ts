/**
 * Redis cache implementation for distributed caching
 * Falls back to memory cache if Redis is not available
 */

import { memoryCache } from './memory';

// Redis client interface (minimal)
interface RedisClient {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, mode?: string, duration?: number): Promise<unknown>;
  del(key: string): Promise<number>;
  keys(pattern: string): Promise<string[]>;
  expire(key: string, seconds: number): Promise<number>;
}

let redisClient: RedisClient | null = null;

/**
 * Initialize Redis client (call this once at app startup)
 */
export function initRedisClient(client: RedisClient): void {
  redisClient = client;
}

/**
 * Check if Redis is available
 */
export function isRedisAvailable(): boolean {
  return redisClient !== null;
}

/**
 * Get a value from Redis cache
 */
export async function get<T>(key: string): Promise<T | null> {
  if (!redisClient) {
    return memoryCache.get<T>(key);
  }

  try {
    const data = await redisClient.get(key);
    if (!data) return null;
    return JSON.parse(data) as T;
  } catch (error) {
    console.error('[RedisCache] Get error:', error);
    return memoryCache.get<T>(key);
  }
}

/**
 * Set a value in Redis cache with TTL in seconds
 */
export async function set<T>(key: string, value: T, ttlSeconds: number = 300): Promise<void> {
  if (!redisClient) {
    memoryCache.set(key, value, ttlSeconds);
    return;
  }

  try {
    await redisClient.set(key, JSON.stringify(value), 'EX', ttlSeconds);
  } catch (error) {
    console.error('[RedisCache] Set error:', error);
    memoryCache.set(key, value, ttlSeconds);
  }
}

/**
 * Delete a value from cache
 */
export async function del(key: string): Promise<boolean> {
  if (!redisClient) {
    return memoryCache.delete(key);
  }

  try {
    const result = await redisClient.del(key);
    return result > 0;
  } catch (error) {
    console.error('[RedisCache] Delete error:', error);
    return memoryCache.delete(key);
  }
}

/**
 * Delete all keys matching a pattern
 */
export async function delPattern(pattern: string): Promise<number> {
  if (!redisClient) {
    return memoryCache.deletePattern(pattern);
  }

  try {
    const keys = await redisClient.keys(pattern);
    if (keys.length === 0) return 0;
    
    let deleted = 0;
    for (const key of keys) {
      await redisClient.del(key);
      deleted++;
    }
    return deleted;
  } catch (error) {
    console.error('[RedisCache] Delete pattern error:', error);
    return memoryCache.deletePattern(pattern);
  }
}

/**
 * Get or set a value (cache-aside pattern)
 */
export async function getOrSet<T>(
  key: string,
  factory: () => Promise<T>,
  ttlSeconds: number = 300
): Promise<T> {
  const cached = await get<T>(key);
  if (cached !== null) {
    return cached;
  }

  const value = await factory();
  await set(key, value, ttlSeconds);
  return value;
}

/**
 * Cache key builder for consistent key naming
 */
export const cacheKeys = {
  dashboard: (tenantId: string) => `dashboard:${tenantId}`,
  website: (websiteId: string) => `website:${websiteId}`,
  analytics: (tenantId: string) => `analytics:${tenantId}`,
  subscription: (tenantId: string) => `subscription:${tenantId}`,
  tenant: (subdomain: string) => `tenant:${subdomain}`,
};