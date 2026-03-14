import { prisma } from '../db'

export const RESERVED_SUBDOMAINS = [
  'www',
  'api',
  'app',
  'admin',
  'dashboard',
  'mail',
  'email',
  'smtp',
  'imap',
  'pop',
  'ftp',
  'sftp',
  'ssh',
  'cdn',
  'static',
  'assets',
  'img',
  'images',
  'media',
  'blog',
  'docs',
  'help',
  'support',
  'status',
  'staging',
  'dev',
  'test',
  'localhost',
] as const

export type ReservedSubdomain = typeof RESERVED_SUBDOMAINS[number]

export const MAIN_DOMAIN = process.env.MAIN_DOMAIN || 'agentceo.com'

export function isReservedSubdomain(subdomain: string): boolean {
  return RESERVED_SUBDOMAINS.includes(subdomain.toLowerCase() as ReservedSubdomain)
}

export function extractSubdomain(hostname: string): string | null {
  const normalizedHost = hostname.toLowerCase().trim()
  
  if (normalizedHost === 'localhost' || normalizedHost === '127.0.0.1') {
    const parts = normalizedHost.split('.')
    if (parts.length >= 2 && parts[0] !== 'localhost' && !parts[0].match(/^\d+$/)) {
      return parts[0]
    }
    return null
  }
  
  if (normalizedHost.includes('.vercel.app')) {
    return null
  }
  
  if (normalizedHost === MAIN_DOMAIN || normalizedHost === `www.${MAIN_DOMAIN}`) {
    return null
  }
  
  const mainDomainParts = MAIN_DOMAIN.split('.')
  const hostParts = normalizedHost.split('.')
  
  const subdomainPosition = hostParts.length - mainDomainParts.length - 1
  
  if (subdomainPosition < 0) {
    return null
  }
  
  const subdomain = hostParts[0]
  
  if (subdomain === 'www') {
    return null
  }
  
  if (isReservedSubdomain(subdomain)) {
    return null
  }
  
  return subdomain
}

interface TenantCache {
  slug: string
  id: string
  name: string
  cachedAt: number
}

const tenantCache = new Map<string, TenantCache>()
const CACHE_TTL = 60 * 1000

export async function resolveTenantFromSubdomain(
  subdomain: string
): Promise<{ id: string; slug: string; name: string } | null> {
  const cached = tenantCache.get(subdomain)
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL) {
    return {
      id: cached.id,
      slug: cached.slug,
      name: cached.name,
    }
  }
  
  try {
    const tenant = await prisma.tenant.findUnique({
      where: { slug: subdomain },
      select: { id: true, slug: true, name: true },
    })
    
    if (!tenant) {
      return null
    }
    
    tenantCache.set(subdomain, {
      ...tenant,
      cachedAt: Date.now(),
    })
    
    return tenant
  } catch (error) {
    console.error('Error resolving tenant from subdomain:', error)
    return null
  }
}

export async function getTenantWebsite(
  tenantId: string
): Promise<{ subdomain: string | null; content: unknown; status: string } | null> {
  try {
    const website = await prisma.website.findFirst({
      where: { tenantId },
      select: { subdomain: true, content: true, status: true },
      orderBy: { createdAt: 'desc' },
    })
    
    return website
  } catch (error) {
    console.error('Error fetching tenant website:', error)
    return null
  }
}

export function buildTenantUrl(subdomain: string, path: string = ''): string {
  const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http'
  return `${protocol}://${subdomain}.${MAIN_DOMAIN}${path}`
}

export function clearTenantCache(): void {
  tenantCache.clear()
}