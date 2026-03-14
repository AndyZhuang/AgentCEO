/**
 * Cache utilities for performance optimization
 * 
 * Provides both in-memory and Redis caching with automatic fallback
 * 
 * Usage:
 * ```ts
 * import { cache, cacheKeys } from '@/lib/cache';
 * 
 * // Simple get/set
 * await cache.set('key', data, 60); // 60 seconds TTL
 * const data = await cache.get('key');
 * 
 * // Cache-aside pattern
 * const result = await cache.getOrSet(
 *   cacheKeys.dashboard(tenantId),
 *   () => fetchDashboardData(tenantId),
 *   300 // 5 minutes
 * );
 * ```
 */

export { memoryCache } from './memory';

import {
  get as redisGet,
  set as redisSet,
  del as redisDel,
  delPattern as redisDelPattern,
  getOrSet as redisGetOrSet,
  initRedisClient,
  isRedisAvailable,
  cacheKeys
} from './redis';

export {
  redisGet as get,
  redisSet as set,
  redisDel as del,
  redisDelPattern as delPattern,
  redisGetOrSet as getOrSet,
  initRedisClient,
  isRedisAvailable,
  cacheKeys
};

// Default cache instance with convenient methods
export const cache = {
  get: redisGet,
  set: redisSet,
  delete: redisDel,
  deletePattern: redisDelPattern,
  getOrSet: redisGetOrSet,
  keys: cacheKeys,
};

// Common TTL values in seconds
export const TTL = {
  SHORT: 60,        // 1 minute
  MEDIUM: 300,      // 5 minutes
  LONG: 3600,       // 1 hour
  VERY_LONG: 86400, // 24 hours
} as const;

// Cache header utilities for HTTP responses
export const cacheHeaders = {
  /**
   * Generate cache control header for static assets
   */
  static: 'public, max-age=31536000, immutable',
  
  /**
   * Generate cache control header for semi-static content
   */
  semiStatic: (maxAge: number = 300) => `public, max-age=${maxAge}, stale-while-revalidate=60`,
  
  /**
   * Generate cache control header for dynamic content
   */
  dynamic: (maxAge: number = 60) => `public, max-age=${maxAge}, stale-while-revalidate=30`,
  
  /**
   * No cache header
   */
  noCache: 'no-store, no-cache, must-revalidate, proxy-revalidate',
  
  /**
   * Private cache (user-specific)
   */
  private: (maxAge: number = 60) => `private, max-age=${maxAge}`,
};

/**
 * Apply cache headers to a Next.js response
 */
export function withCacheHeaders(
  response: Response,
  cacheControl: string
): Response {
  response.headers.set('Cache-Control', cacheControl);
  return response;
}