/**
 * In-memory rate limiter implementation
 * Uses sliding window algorithm for accurate rate limiting
 */

export interface RateLimitConfig {
  /** Maximum number of requests allowed in the window */
  limit: number;
  /** Window duration in seconds */
  windowSeconds: number;
  /** Key prefix for namespacing */
  keyPrefix?: string;
}

export interface RateLimitResult {
  /** Whether the request is allowed */
  success: boolean;
  /** Current limit */
  limit: number;
  /** Remaining requests in current window */
  remaining: number;
  /** Unix timestamp when the rate limit resets */
  reset: number;
  /** Unix timestamp of the current window start */
  windowStart: number;
}

interface RateLimitEntry {
  timestamps: number[];
  windowStart: number;
}

/**
 * In-memory rate limiter using sliding window algorithm
 * Suitable for single-instance deployments or development
 */
class MemoryRateLimiter {
  private store = new Map<string, RateLimitEntry>();
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor() {
    // Run cleanup every minute to remove expired entries
    if (typeof window === 'undefined') {
      this.cleanupInterval = setInterval(() => this.cleanup(), 60 * 1000);
    }
  }

  /**
   * Check rate limit for a given key
   * @param key - Unique identifier (e.g., IP address, tenant ID)
   * @param config - Rate limit configuration
   * @returns Rate limit result with remaining requests and reset time
   */
  check(key: string, config: RateLimitConfig): RateLimitResult {
    const fullKey = config.keyPrefix ? `${config.keyPrefix}:${key}` : key;
    const now = Date.now();
    const windowMs = config.windowSeconds * 1000;
    const windowStart = now - windowMs;

    // Get or create entry
    let entry = this.store.get(fullKey);
    
    if (!entry) {
      entry = { timestamps: [], windowStart: now };
      this.store.set(fullKey, entry);
    }

    // Filter out timestamps outside the current window (sliding window)
    entry.timestamps = entry.timestamps.filter(ts => ts > windowStart);

    // Calculate remaining requests
    const currentCount = entry.timestamps.length;
    const remaining = Math.max(0, config.limit - currentCount);
    const reset = now + windowMs;

    // Check if request is allowed
    if (currentCount < config.limit) {
      // Add current request timestamp
      entry.timestamps.push(now);
      
      return {
        success: true,
        limit: config.limit,
        remaining: remaining - 1, // Account for current request
        reset,
        windowStart: entry.windowStart,
      };
    }

    // Rate limit exceeded
    return {
      success: false,
      limit: config.limit,
      remaining: 0,
      reset,
      windowStart: entry.windowStart,
    };
  }

  /**
   * Reset rate limit for a specific key
   * @param key - Key to reset
   * @param keyPrefix - Optional key prefix
   */
  reset(key: string, keyPrefix?: string): void {
    const fullKey = keyPrefix ? `${keyPrefix}:${key}` : key;
    this.store.delete(fullKey);
  }

  /**
   * Reset all rate limits matching a pattern
   * @param pattern - Pattern to match (supports * wildcard)
   */
  resetPattern(pattern: string): number {
    const regex = new RegExp(`^${pattern.replace(/\*/g, '.*')}$`);
    let deleted = 0;
    
    for (const key of this.store.keys()) {
      if (regex.test(key)) {
        this.store.delete(key);
        deleted++;
      }
    }
    
    return deleted;
  }

  /**
   * Get current count for a key (without incrementing)
   * @param key - Key to check
   * @param config - Rate limit configuration
   */
  getCount(key: string, config: RateLimitConfig): number {
    const fullKey = config.keyPrefix ? `${config.keyPrefix}:${key}` : key;
    const entry = this.store.get(fullKey);
    
    if (!entry) return 0;
    
    const windowMs = config.windowSeconds * 1000;
    const windowStart = Date.now() - windowMs;
    
    return entry.timestamps.filter(ts => ts > windowStart).length;
  }

  /**
   * Cleanup expired entries
   */
  private cleanup(): void {
    const now = Date.now();
    
    for (const [key, entry] of this.store.entries()) {
      // Remove entries with no timestamps or all timestamps expired
      if (entry.timestamps.length === 0) {
        this.store.delete(key);
        continue;
      }
      
      // Find the most recent timestamp
      const mostRecent = Math.max(...entry.timestamps);
      const maxWindowMs = 3600 * 1000; // 1 hour max retention
      
      // Remove if the most recent timestamp is older than max window
      if (now - mostRecent > maxWindowMs) {
        this.store.delete(key);
      }
    }
  }

  /**
   * Get statistics about the rate limiter
   */
  stats(): { totalKeys: number; keys: string[] } {
    return {
      totalKeys: this.store.size,
      keys: Array.from(this.store.keys()),
    };
  }

  /**
   * Clear all rate limit entries
   */
  clear(): void {
    this.store.clear();
  }
}

// Singleton instance
export const memoryRateLimiter = new MemoryRateLimiter();

// Predefined rate limit configurations
export const RATE_LIMITS = {
  /** Registration: 5 requests per minute */
  REGISTER: {
    limit: 5,
    windowSeconds: 60,
    keyPrefix: 'register',
  } as RateLimitConfig,
  
  /** Website generation: 10 requests per minute */
  WEBSITE_GENERATE: {
    limit: 10,
    windowSeconds: 60,
    keyPrefix: 'generate',
  } as RateLimitConfig,
  
  /** Stripe checkout: 10 requests per minute */
  STRIPE_CHECKOUT: {
    limit: 10,
    windowSeconds: 60,
    keyPrefix: 'checkout',
  } as RateLimitConfig,
  
  /** General API: 100 requests per minute */
  API_GENERAL: {
    limit: 100,
    windowSeconds: 60,
    keyPrefix: 'api',
  } as RateLimitConfig,
} as const;