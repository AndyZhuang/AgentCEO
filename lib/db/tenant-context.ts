// Tenant Context - AsyncLocalStorage for per-request tenant isolation
// Resolves tenant from subdomain or JWT token

import { AsyncLocalStorage } from 'async_hooks'

// Tenant context stored per request
interface TenantContext {
  tenantId: string | null
  isSuperAdmin: boolean
}

// AsyncLocalStorage for tenant context
const tenantStorage = new AsyncLocalStorage<TenantContext>()

/**
 * Get the current tenant context
 */
export function getTenantContext(): TenantContext {
  const store = tenantStorage.getStore()
  return store ?? { tenantId: null, isSuperAdmin: false }
}

/**
 * Get the current tenant ID
 * Returns null if no tenant is set (super admin context)
 */
export function getTenantId(): string | null {
  return getTenantContext().tenantId
}

/**
 * Check if current context is super admin (can access all tenants)
 */
export function isSuperAdmin(): boolean {
  return getTenantContext().isSuperAdmin
}

/**
 * Set the tenant context for the current async execution
 * Use this to wrap request handlers
 */
export function setTenantContext<T>(
  tenantId: string | null,
  isSuperAdmin: boolean,
  callback: () => T
): T {
  const context: TenantContext = { tenantId, isSuperAdmin }
  return tenantStorage.run(context, callback)
}

/**
 * Run code with a specific tenant context
 */
export function withTenant<T>(tenantId: string, callback: () => T): T {
  return setTenantContext(tenantId, false, callback)
}

/**
 * Run code with super admin context (access all tenants)
 */
export function withSuperAdmin<T>(callback: () => T): T {
  return setTenantContext(null, true, callback)
}

/**
 * Resolve tenant from HTTP request
 * Priority: subdomain > JWT token > header
 * 
 * @param request - Next.js Request object
 * @returns tenant ID or null if not found
 */
export function resolveTenantFromRequest(request: Request): string | null {
  // 1. Try subdomain extraction
  const tenantFromSubdomain = extractTenantFromSubdomain(request)
  if (tenantFromSubdomain) {
    return tenantFromSubdomain
  }

  // 2. Try JWT token (Authorization header)
  const tenantFromToken = extractTenantFromToken(request)
  if (tenantFromToken) {
    return tenantFromToken
  }

  // 3. Try custom header (for testing/internal use)
  const tenantFromHeader = request.headers.get('x-tenant-id')
  if (tenantFromHeader) {
    return tenantFromHeader
  }

  return null
}

/**
 * Extract tenant from subdomain
 * e.g., tenant1.app.com -> tenant1
 */
function extractTenantFromSubdomain(request: Request): string | null {
  const url = new URL(request.url)
  const hostname = url.hostname

  // Handle localhost for development
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    // Check for tenant in query param for local dev
    const tenantParam = url.searchParams.get('tenant')
    if (tenantParam) {
      return tenantParam
    }
    return null
  }

  // Extract subdomain (first part before the main domain)
  // e.g., "tenant1.app.com" -> "tenant1"
  // e.g., "tenant1.localhost:3000" -> "tenant1"
  const parts = hostname.split('.')
  
  // If we have at least 3 parts (subdomain.domain.tld), first is subdomain
  // For production: tenant1.agentceo.com
  // For staging: tenant1.staging.agentceo.com
  if (parts.length >= 3) {
    return parts[0]
  }

  // For 2 parts, check if it's a known domain
  // e.g., "agentceo.com" -> no subdomain
  // e.g., "tenant1.localhost" -> tenant1 (for local dev with /etc/hosts)
  if (parts.length === 2) {
    // Check if second part is a known TLD or localhost variant
    const secondPart = parts[1]
    if (secondPart === 'localhost' || secondPart.includes('local')) {
      return parts[0]
    }
  }

  return null
}

/**
 * Extract tenant from JWT token in Authorization header
 * Note: This extracts tenantId from the token payload
 * Actual JWT verification should happen in auth middleware
 */
function extractTenantFromToken(request: Request): string | null {
  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return null
  }

  try {
    const token = authHeader.slice(7)
    // Decode JWT payload (base64)
    // Note: This does NOT verify the signature - that should be done by auth middleware
    const payload = decodeJwtPayload(token)
    if (!payload) return null
    const tenantId = payload.tenantId ?? payload['https://agentceo.com/tenantId']
    return typeof tenantId === 'string' ? tenantId : null
  } catch {
    return null
  }
}
/**
 * Decode JWT payload without verification
 * Only use for extracting claims - verification must happen elsewhere
 */
function decodeJwtPayload(token: string): Record<string, unknown> | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) {
      return null
    }
    const payload = parts[1]
    const decoded = Buffer.from(payload, 'base64url').toString('utf-8')
    return JSON.parse(decoded)
  } catch {
    return null
  }
}

/**
 * Check if request has super admin token
 */
export function isSuperAdminRequest(request: Request): boolean {
  const authHeader = request.headers.get('authorization')
  if (!authHeader?.startsWith('Bearer ')) {
    return false
  }

  try {
    const token = authHeader.slice(7)
    const payload = decodeJwtPayload(token)
    return payload?.role === 'super_admin' || payload?.['https://agentceo.com/role'] === 'super_admin'
  } catch {
    return false
  }
}