import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import {
  extractSubdomain,
  resolveTenantFromSubdomain,
  isReservedSubdomain,
} from './lib/middleware/subdomain'

const MAIN_APP_PATHS = [
  '/api',
  '/_next',
  '/favicon.ico',
  '/robots.txt',
  '/sitemap.xml',
  '/manifest.json',
  '/sw.js',
  '/workbox',
]

const TENANT_ALLOWED_PATHS = [
  '/api/health',
]

function isMainAppPath(pathname: string): boolean {
  return MAIN_APP_PATHS.some((prefix) => pathname.startsWith(prefix))
}

function isAllowedTenantPath(pathname: string): boolean {
  return TENANT_ALLOWED_PATHS.some((prefix) => pathname.startsWith(prefix))
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const hostname = request.headers.get('host') || ''
  
  const subdomain = extractSubdomain(hostname)
  
  if (process.env.NODE_ENV === 'development') {
    console.log(`[Middleware] Hostname: ${hostname}, Subdomain: ${subdomain}, Path: ${pathname}`)
  }
  
  if (!subdomain) {
    return NextResponse.next()
  }
  
  if (isReservedSubdomain(subdomain)) {
    return NextResponse.next()
  }
  
  if (isMainAppPath(pathname) && !isAllowedTenantPath(pathname)) {
    return NextResponse.next()
  }
  
  try {
    const tenant = await resolveTenantFromSubdomain(subdomain)
    
    if (!tenant) {
      const url = request.nextUrl.clone()
      url.pathname = '/not-found'
      url.searchParams.set('subdomain', subdomain)
      return NextResponse.rewrite(url)
    }
    
    const url = request.nextUrl.clone()
    
    const response = NextResponse.rewrite(url)
    response.headers.set('x-tenant-id', tenant.id)
    response.headers.set('x-tenant-slug', tenant.slug)
    response.headers.set('x-tenant-name', tenant.name)
    
    url.pathname = `/${subdomain}${pathname === '/' ? '' : pathname}`
    
    return NextResponse.rewrite(url)
  } catch (error) {
    console.error('[Middleware] Error resolving tenant:', error)
    
    const url = new URL('/', `https://${process.env.MAIN_DOMAIN || 'agentceo.com'}`)
    return NextResponse.redirect(url)
  }
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|public/).*)',
  ],
}