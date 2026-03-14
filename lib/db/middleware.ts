// Prisma Client Extensions for Multi-Tenant Isolation
// Automatically injects tenantId filtering into all queries

import { Prisma, PrismaClient } from '@prisma/client'
import { getTenantId, isSuperAdmin } from './tenant-context'

// Models that have tenantId field (should be filtered)
const TENANT_SCOPED_MODELS = ['User', 'Website', 'Subscription'] as const

type TenantScopedModel = typeof TENANT_SCOPED_MODELS[number]

/**
 * Check if a model is tenant-scoped
 */
function isTenantScopedModel(model: string): model is TenantScopedModel {
  return TENANT_SCOPED_MODELS.includes(model as TenantScopedModel)
}

/**
 * Create a Prisma client extension that enforces tenant isolation
 * 
 * This extension:
 * - Automatically adds tenantId filter to all read queries
 * - Automatically adds tenantId to all write operations
 * - Prevents cross-tenant data access
 * - Allows super admins to bypass tenant filtering
 */
export function createTenantExtension(tenantId: string | null, superAdmin: boolean = false) {
  return Prisma.defineExtension({
    name: 'tenantIsolation',
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          // Skip tenant filtering for non-tenant-scoped models
          if (!isTenantScopedModel(model)) {
            return query(args)
          }

          // Super admins can access all data
          if (superAdmin) {
            return query(args)
          }

          // If no tenant context, return empty results for safety
          // This prevents accidental data leaks
          if (!tenantId) {
            // For read operations, return empty results
            if (operation.startsWith('find') || operation === 'count' || operation === 'aggregate') {
              if (operation === 'findMany') return []
              if (operation === 'findUnique' || operation === 'findFirst') return null
              if (operation === 'count') return 0
              if (operation === 'aggregate') return { _count: { _all: 0 } }
            }
            // For write operations, throw error
            throw new Error('Tenant context required for write operations')
          }

          // Inject tenantId into queries
          const enrichedArgs = injectTenantId(args, operation, tenantId)
          
          return query(enrichedArgs)
        },
      },
    },
  })
}

/**
 * Inject tenantId into query arguments based on operation type
 */
function injectTenantId(
  args: Record<string, unknown>,
  operation: string,
  tenantId: string
): Record<string, unknown> {
  const result = { ...args }

  // Read operations - add to where clause
  if (operation.startsWith('find') || operation === 'count' || operation === 'aggregate') {
    result.where = {
      ...((result.where as Record<string, unknown>) || {}),
      tenantId,
    }
  }

  // Create operations - add to data
  if (operation === 'create') {
    result.data = {
      ...((result.data as Record<string, unknown>) || {}),
      tenantId,
    }
  }

  // Create many - add to data
  if (operation === 'createMany') {
    const data = result.data as Array<Record<string, unknown>> | Record<string, unknown>
    if (Array.isArray(data)) {
      result.data = data.map(item => ({ ...item, tenantId }))
    } else {
      result.data = { ...data, tenantId }
    }
  }

  // Update operations - add to where clause
  if (operation === 'update' || operation === 'updateMany') {
    result.where = {
      ...((result.where as Record<string, unknown>) || {}),
      tenantId,
    }
  }

  // Delete operations - add to where clause
  if (operation === 'delete' || operation === 'deleteMany') {
    result.where = {
      ...((result.where as Record<string, unknown>) || {}),
      tenantId,
    }
  }

  // Upsert - add to where and create
  if (operation === 'upsert') {
    result.where = {
      ...((result.where as Record<string, unknown>) || {}),
      tenantId,
    }
    result.create = {
      ...((result.create as Record<string, unknown>) || {}),
      tenantId,
    }
    result.update = {
      ...((result.update as Record<string, unknown>) || {}),
    }
  }

  return result
}

/**
 * Extended Prisma client with tenant isolation
 * Type is inferred from the extension
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type TenantPrismaClient = any

/**
 * Create a tenant-scoped Prisma client
 * Uses the current async context for tenant isolation
 */
export function createTenantClient(prisma: PrismaClient) {
  const tenantId = getTenantId()
  const superAdmin = isSuperAdmin()
  
  return prisma.$extends(createTenantExtension(tenantId, superAdmin))
}

/**
 * Create a Prisma client for a specific tenant
 * Useful for background jobs or scripts
 */
export function createClientForTenant(prisma: PrismaClient, tenantId: string) {
  return prisma.$extends(createTenantExtension(tenantId, false))
}

/**
 * Create a super admin Prisma client (access all tenants)
 * Use with caution - only for admin operations
 */
export function createSuperAdminClient(prisma: PrismaClient) {
  return prisma.$extends(createTenantExtension(null, true))
}

// Re-export tenant context functions for convenience
export { getTenantId, isSuperAdmin, setTenantContext, withTenant, withSuperAdmin, resolveTenantFromRequest } from './tenant-context'