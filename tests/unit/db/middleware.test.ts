import { describe, it, expect, beforeEach } from 'vitest'
import {
  createTenantExtension,
  withTenant,
  withSuperAdmin,
  getTenantId,
  isSuperAdmin,
  setTenantContext,
  resolveTenantFromRequest,
} from '../../../lib/db/middleware'

describe('Tenant Context', () => {
  beforeEach(() => {
    // Reset context between tests
  })

  describe('getTenantId', () => {
    it('returns null when no tenant context is set', () => {
      expect(getTenantId()).toBeNull()
    })

    it('returns tenant ID when context is set', () => {
      const result = withTenant('tenant-123', () => {
        return getTenantId()
      })
      expect(result).toBe('tenant-123')
    })

    it('returns null in super admin context', () => {
      const result = withSuperAdmin(() => {
        return getTenantId()
      })
      expect(result).toBeNull()
    })
  })

  describe('isSuperAdmin', () => {
    it('returns false when no context is set', () => {
      expect(isSuperAdmin()).toBe(false)
    })

    it('returns true in super admin context', () => {
      const result = withSuperAdmin(() => {
        return isSuperAdmin()
      })
      expect(result).toBe(true)
    })

    it('returns false in tenant context', () => {
      const result = withTenant('tenant-123', () => {
        return isSuperAdmin()
      })
      expect(result).toBe(false)
    })
  })

  describe('setTenantContext', () => {
    it('sets tenant context for callback execution', () => {
      let capturedTenantId: string | null = null
      
      setTenantContext('tenant-456', false, () => {
        capturedTenantId = getTenantId()
      })
      
      expect(capturedTenantId).toBe('tenant-456')
    })

    it('restores previous context after callback', () => {
      withTenant('tenant-outer', () => {
        expect(getTenantId()).toBe('tenant-outer')
        
        withTenant('tenant-inner', () => {
          expect(getTenantId()).toBe('tenant-inner')
        })
        
        expect(getTenantId()).toBe('tenant-outer')
      })
    })
  })
})

describe('Tenant Extension', () => {
  describe('createTenantExtension', () => {
    it('creates extension function', () => {
      const extension = createTenantExtension('tenant-123', false)
      expect(typeof extension).toBe('function')
    })

    it('creates extension for super admin', () => {
      const extension = createTenantExtension(null, true)
      expect(typeof extension).toBe('function')
    })

    it('creates extension without tenant (returns empty for safety)', () => {
      const extension = createTenantExtension(null, false)
      expect(typeof extension).toBe('function')
    })
  })
})

describe('resolveTenantFromRequest', () => {
  describe('Subdomain extraction', () => {
    it('extracts tenant from subdomain', () => {
      const request = new Request('https://tenant1.agentceo.com/api/users')
      const tenantId = resolveTenantFromRequest(request)
      expect(tenantId).toBe('tenant1')
    })

    it('extracts tenant from nested subdomain', () => {
      const request = new Request('https://tenant1.staging.agentceo.com/api/users')
      const tenantId = resolveTenantFromRequest(request)
      expect(tenantId).toBe('tenant1')
    })

    it('returns null for apex domain', () => {
      const request = new Request('https://agentceo.com/api/users')
      const tenantId = resolveTenantFromRequest(request)
      expect(tenantId).toBeNull()
    })

    it('extracts tenant from localhost with subdomain', () => {
      const request = new Request('https://tenant1.localhost:3000/api/users')
      const tenantId = resolveTenantFromRequest(request)
      expect(tenantId).toBe('tenant1')
    })

    it('extracts tenant from query param on localhost', () => {
      const request = new Request('http://localhost:3000/api/users?tenant=tenant1')
      const tenantId = resolveTenantFromRequest(request)
      expect(tenantId).toBe('tenant1')
    })

    it('returns null for localhost without tenant param', () => {
      const request = new Request('http://localhost:3000/api/users')
      const tenantId = resolveTenantFromRequest(request)
      expect(tenantId).toBeNull()
    })
  })

  describe('Header extraction', () => {
    it('extracts tenant from x-tenant-id header', () => {
      const request = new Request('https://agentceo.com/api/users', {
        headers: { 'x-tenant-id': 'tenant-from-header' },
      })
      const tenantId = resolveTenantFromRequest(request)
      expect(tenantId).toBe('tenant-from-header')
    })
  })

  describe('JWT token extraction', () => {
    it('extracts tenant from JWT token', () => {
      // Create a mock JWT with tenantId in payload
      const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
      const payload = Buffer.from(JSON.stringify({ tenantId: 'tenant-from-jwt' })).toString('base64url')
      const signature = 'mock-signature'
      const token = `${header}.${payload}.${signature}`

      const request = new Request('https://agentceo.com/api/users', {
        headers: { authorization: `Bearer ${token}` },
      })
      const tenantId = resolveTenantFromRequest(request)
      expect(tenantId).toBe('tenant-from-jwt')
    })

    it('extracts tenant from JWT with namespaced claim', () => {
      const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url')
      const payload = Buffer.from(JSON.stringify({ 'https://agentceo.com/tenantId': 'tenant-namespaced' })).toString('base64url')
      const signature = 'mock-signature'
      const token = `${header}.${payload}.${signature}`

      const request = new Request('https://agentceo.com/api/users', {
        headers: { authorization: `Bearer ${token}` },
      })
      const tenantId = resolveTenantFromRequest(request)
      expect(tenantId).toBe('tenant-namespaced')
    })

    it('returns null for invalid JWT', () => {
      const request = new Request('https://agentceo.com/api/users', {
        headers: { authorization: 'Bearer invalid-token' },
      })
      const tenantId = resolveTenantFromRequest(request)
      expect(tenantId).toBeNull()
    })

    it('returns null for malformed JWT', () => {
      const request = new Request('https://agentceo.com/api/users', {
        headers: { authorization: 'Bearer not.a.valid.jwt.token' },
      })
      const tenantId = resolveTenantFromRequest(request)
      expect(tenantId).toBeNull()
    })
  })

  describe('Priority order', () => {
    it('prioritizes subdomain over header', () => {
      const request = new Request('https://tenant-subdomain.agentceo.com/api/users', {
        headers: { 'x-tenant-id': 'tenant-header' },
      })
      const tenantId = resolveTenantFromRequest(request)
      expect(tenantId).toBe('tenant-subdomain')
    })

    it('uses header when no subdomain', () => {
      const request = new Request('https://agentceo.com/api/users', {
        headers: { 'x-tenant-id': 'tenant-header' },
      })
      const tenantId = resolveTenantFromRequest(request)
      expect(tenantId).toBe('tenant-header')
    })
  })
})

describe('Integration: Tenant Context with Prisma', () => {
  it('demonstrates tenant isolation pattern', () => {
    // This test demonstrates the full pattern
    // In real usage, this would be wrapped in request handling
    
    const tenant1Data = withTenant('tenant-1', () => {
      // All Prisma queries here would be filtered by tenant-1
      return getTenantId()
    })
    
    const tenant2Data = withTenant('tenant-2', () => {
      // All Prisma queries here would be filtered by tenant-2
      return getTenantId()
    })
    
    const adminData = withSuperAdmin(() => {
      // All Prisma queries here would NOT be filtered
      return { tenantId: getTenantId(), isSuperAdmin: isSuperAdmin() }
    })
    
    expect(tenant1Data).toBe('tenant-1')
    expect(tenant2Data).toBe('tenant-2')
    expect(adminData).toEqual({ tenantId: null, isSuperAdmin: true })
  })

  it('demonstrates nested context isolation', () => {
    withTenant('outer-tenant', () => {
      expect(getTenantId()).toBe('outer-tenant')
      
      withTenant('inner-tenant', () => {
        expect(getTenantId()).toBe('inner-tenant')
      })
      
      expect(getTenantId()).toBe('outer-tenant')
    })
    
    // Context should be cleared after all callbacks
    expect(getTenantId()).toBeNull()
  })
})