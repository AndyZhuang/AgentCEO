/**
 * Rate limiting utilities for API routes
 * Provides IP-based and tenant-based rate limiting with standard headers
 */

import { NextResponse } from 'next/server';
import { 
  memoryRateLimiter, 
  RATE_LIMITS,
  type RateLimitConfig, 
  type RateLimitResult 
} from './memory';

// Re-export for convenience
export { memoryRateLimiter, RATE_LIMITS, type RateLimitConfig, type RateLimitResult };

/**
 * Extract client IP address from request
 * Handles various proxy headers and fallbacks
 */
export function getClientIp(request: Request): string {
  // Check for forwarded headers (reverse proxy, load balancer)
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    // x-forwarded-for may contain multiple IPs, first is client
    const ips = forwarded.split(',').map(ip => ip.trim());
    return ips[0] || 'unknown';
  }
  
  // Check for real IP header (some proxies)
  const realIp = request.headers.get('x-real-ip');
  if (realIp) {
    return realIp;
  }
  
  // Check for Cloudflare specific header
  const cfIp = request.headers.get('cf-connecting-ip');
  if (cfIp) {
    return cfIp;
  }
  
  // Fallback for development/testing
  return 'unknown';
}

/**
 * Extract tenant ID from request
 * Uses tenant context resolution
 */
export function getTenantIdFromRequest(request: Request): string | null {
  // Try to get tenant from various sources
  // 1. Check for tenant in URL query params (for development)
  const url = new URL(request.url);
  const tenantParam = url.searchParams.get('tenant');
  if (tenantParam) {
    return tenantParam;
  }
  
  // 2. Check for tenant header
  const tenantHeader = request.headers.get('x-tenant-id');
  if (tenantHeader) {
    return tenantHeader;
  }
  
  // 3. Try to extract from subdomain
  const hostname = url.hostname;
  if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
    const parts = hostname.split('.');
    if (parts.length >= 3) {
      return parts[0];
    }
    if (parts.length === 2 && parts[1].includes('local')) {
      return parts[0];
    }
  }
  
  return null;
}

/**
 * Generate rate limit key combining IP and optionally tenant
 * This allows for both IP-based and tenant-based limiting
 */
export function generateRateLimitKey(
  request: Request, 
  options?: { includeTenant?: boolean }
): string {
  const ip = getClientIp(request);
  
  if (options?.includeTenant) {
    const tenantId = getTenantIdFromRequest(request);
    if (tenantId) {
      return `${ip}:${tenantId}`;
    }
  }
  
  return ip;
}

/**
 * Rate limit headers to include in responses
 */
export interface RateLimitHeaders {
  'X-RateLimit-Limit': string;
  'X-RateLimit-Remaining': string;
  'X-RateLimit-Reset': string;
}

/**
 * Create rate limit headers from result
 */
export function createRateLimitHeaders(result: RateLimitResult): RateLimitHeaders {
  return {
    'X-RateLimit-Limit': String(result.limit),
    'X-RateLimit-Remaining': String(result.remaining),
    'X-RateLimit-Reset': String(Math.floor(result.reset / 1000)), // Unix timestamp in seconds
  };
}

/**
 * Create a 429 Too Many Requests response
 */
export function createRateLimitResponse(result: RateLimitResult): NextResponse {
  const headers = createRateLimitHeaders(result);
  const retryAfter = Math.ceil((result.reset - Date.now()) / 1000);
  
  return NextResponse.json(
    {
      error: 'Too Many Requests',
      message: `Rate limit exceeded. Please try again in ${retryAfter} seconds.`,
      retryAfter,
    },
    { 
      status: 429,
      headers: {
        ...headers,
        'Retry-After': String(retryAfter),
      },
    }
  );
}

/**
 * Apply rate limiting to a request
 * Returns null if allowed, or a 429 response if rate limited
 */
export function applyRateLimit(
  request: Request,
  config: RateLimitConfig,
  options?: {
    /** Include tenant ID in rate limit key */
    includeTenant?: boolean;
    /** Custom key (overrides IP/tenant extraction) */
    customKey?: string;
  }
): { allowed: true; result: RateLimitResult; headers: RateLimitHeaders } | { allowed: false; response: NextResponse } {
  const key = options?.customKey ?? generateRateLimitKey(request, options);
  const result = memoryRateLimiter.check(key, config);
  
  if (!result.success) {
    return { 
      allowed: false, 
      response: createRateLimitResponse(result) 
    };
  }
  
  return { 
    allowed: true, 
    result,
    headers: createRateLimitHeaders(result),
  };
}

/**
 * Higher-order function to wrap API handlers with rate limiting
 * Automatically adds rate limit headers to successful responses
 */
export function withRateLimit(
  config: RateLimitConfig,
  options?: {
    includeTenant?: boolean;
    customKeyFn?: (request: Request) => string;
  }
) {
  return function<T extends Request>(
    handler: (request: T) => Promise<NextResponse>
  ): (request: T) => Promise<NextResponse> {
    return async (request: T) => {
      const key = options?.customKeyFn 
        ? options.customKeyFn(request)
        : generateRateLimitKey(request, options);
      
      const rateLimitResult = memoryRateLimiter.check(key, config);
      
      if (!rateLimitResult.success) {
        return createRateLimitResponse(rateLimitResult);
      }
      
      // Execute the handler
      const response = await handler(request);
      
      // Add rate limit headers to response
      const headers = createRateLimitHeaders(rateLimitResult);
      Object.entries(headers).forEach(([key, value]) => {
        response.headers.set(key, value);
      });
      
      return response;
    };
  };
}

/**
 * Convenience function for registration rate limiting
 * Uses IP-based limiting (5 requests per minute)
 */
export function checkRegistrationRateLimit(request: Request): 
  | { allowed: true; headers: RateLimitHeaders }
  | { allowed: false; response: NextResponse } {
  const result = applyRateLimit(request, RATE_LIMITS.REGISTER);
  
  if (!result.allowed) {
    return { allowed: false, response: result.response };
  }
  
  return { allowed: true, headers: result.headers };
}

/**
 * Convenience function for website generation rate limiting
 * Uses IP + tenant based limiting (10 requests per minute)
 */
export function checkGenerateRateLimit(request: Request):
  | { allowed: true; headers: RateLimitHeaders }
  | { allowed: false; response: NextResponse } {
  const result = applyRateLimit(request, RATE_LIMITS.WEBSITE_GENERATE, { includeTenant: true });
  
  if (!result.allowed) {
    return { allowed: false, response: result.response };
  }
  
  return { allowed: true, headers: result.headers };
}

/**
 * Convenience function for Stripe checkout rate limiting
 * Uses IP + tenant based limiting (10 requests per minute)
 */
export function checkCheckoutRateLimit(request: Request):
  | { allowed: true; headers: RateLimitHeaders }
  | { allowed: false; response: NextResponse } {
  const result = applyRateLimit(request, RATE_LIMITS.STRIPE_CHECKOUT, { includeTenant: true });
  
  if (!result.allowed) {
    return { allowed: false, response: result.response };
  }
  
  return { allowed: true, headers: result.headers };
}