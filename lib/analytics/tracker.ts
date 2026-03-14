// Analytics tracker for page views on tenant websites
import { prisma } from '@/lib/db'

/**
 * Increment page view count for a website
 */
export async function trackPageView(websiteId: string): Promise<number> {
  const updated = await prisma.website.update({
    where: { id: websiteId },
    data: {
      pageViewCount: { increment: 1 }
    },
    select: { pageViewCount: true }
  })
  return updated.pageViewCount
}

/**
 * Get page view count for a website
 */
export async function getPageViewCount(websiteId: string): Promise<number> {
  const website = await prisma.website.findUnique({
    where: { id: websiteId },
    select: { pageViewCount: true }
  })
  return website?.pageViewCount ?? 0
}

/**
 * Get page view counts for all websites in a tenant
 */
export async function getTenantPageViews(tenantId: string): Promise<{ websiteId: string; pageViewCount: number }[]> {
  const websites = await prisma.website.findMany({
    where: { tenantId },
    select: { id: true, pageViewCount: true }
  })
  return websites.map(w => ({ websiteId: w.id, pageViewCount: w.pageViewCount }))
}

/**
 * Get analytics summary for a website
 */
export async function getWebsiteAnalytics(websiteId: string) {
  const website = await prisma.website.findUnique({
    where: { id: websiteId },
    select: {
      id: true,
      subdomain: true,
      pageViewCount: true,
      createdAt: true,
      updatedAt: true
    }
  })
  return website
}
