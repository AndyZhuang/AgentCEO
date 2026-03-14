import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { prisma } from '@/lib/db'
import { resolveTenantFromSubdomain } from '@/lib/middleware/subdomain'

interface PageProps {
  params: Promise<{
    subdomain: string
  }>
}

interface WebsiteContent {
  hero?: {
    title?: string
    subtitle?: string
    cta?: string
  }
  sections?: Array<{
    type: string
    title?: string
    content?: string
    items?: Array<{ title: string; description: string }>
  }>
  footer?: {
    copyright?: string
    links?: Array<{ label: string; href: string }>
  }
}

export async function generateMetadata({ params }: PageProps) {
  const { subdomain } = await params
  
  const tenant = await resolveTenantFromSubdomain(subdomain)
  
  if (!tenant) {
    return { title: 'Site Not Found' }
  }
  
  return {
    title: tenant.name,
    description: `Website for ${tenant.name}`,
  }
}

export default async function TenantPage({ params }: PageProps) {
  const { subdomain } = await params
  const headersList = await headers()
  const tenantId = headersList.get('x-tenant-id')
  const tenantName = headersList.get('x-tenant-name')
  
  let tenant = tenantId ? { id: tenantId, name: tenantName || subdomain, slug: subdomain } : null
  
  if (!tenant) {
    tenant = await resolveTenantFromSubdomain(subdomain)
  }
  
  if (!tenant) {
    notFound()
  }
  
  const website = await prisma.website.findFirst({
    where: { tenantId: tenant.id },
    select: {
      id: true,
      subdomain: true,
      content: true,
      status: true,
    },
    orderBy: { createdAt: 'desc' },
  })
  
  if (!website) {
    return <ComingSoonState tenantName={tenant.name} />
  }
  
  if (website.status === 'draft') {
    return <DraftState tenantName={tenant.name} />
  }
  
  if (website.status === 'failed') {
    return <FailedState tenantName={tenant.name} />
  }
  
  const content = website.content as WebsiteContent | null
  
  if (!content) {
    return <NoContentState />
  }
  
  return <WebsiteContentRenderer content={content} tenantName={tenant.name} />
}

function ComingSoonState({ tenantName }: { tenantName: string }) {
  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-white mb-4">Website Coming Soon</h1>
        <p className="text-zinc-400">
          {tenantName}&apos;s website is being set up. Check back soon!
        </p>
      </div>
    </div>
  )
}

function DraftState({ tenantName }: { tenantName: string }) {
  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-white mb-4">Website in Progress</h1>
        <p className="text-zinc-400">
          {tenantName}&apos;s website is currently being generated.
        </p>
      </div>
    </div>
  )
}

function FailedState({ tenantName }: { tenantName: string }) {
  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-white mb-4">Something Went Wrong</h1>
        <p className="text-zinc-400">
          There was an error generating {tenantName}&apos;s website. Please contact support.
        </p>
      </div>
    </div>
  )
}

function NoContentState() {
  return (
    <div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-white mb-4">Content Unavailable</h1>
        <p className="text-zinc-400">
          The website content could not be loaded.
        </p>
      </div>
    </div>
  )
}

function WebsiteContentRenderer({ 
  content, 
  tenantName 
}: { 
  content: WebsiteContent
  tenantName: string 
}) {
  return (
    <div className="min-h-screen bg-white">
      {content.hero && (
        <section className="bg-gradient-to-br from-slate-900 to-slate-800 text-white py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-5xl font-bold mb-6">
              {content.hero.title || tenantName}
            </h1>
            {content.hero.subtitle && (
              <p className="text-xl text-slate-300 mb-8 max-w-2xl mx-auto">
                {content.hero.subtitle}
              </p>
            )}
            {content.hero.cta && (
              <button className="px-8 py-3 bg-blue-600 hover:bg-blue-700 rounded-lg font-semibold transition-colors">
                {content.hero.cta}
              </button>
            )}
          </div>
        </section>
      )}
      
      {content.sections?.map((section, index) => (
        <section key={index} className="py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {section.title && (
              <h2 className="text-3xl font-bold text-slate-900 mb-8 text-center">
                {section.title}
              </h2>
            )}
            {section.content && (
              <p className="text-lg text-slate-600 text-center max-w-3xl mx-auto">
                {section.content}
              </p>
            )}
            {section.items && section.items.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mt-12">
                {section.items.map((item, itemIndex) => (
                  <div key={itemIndex} className="bg-slate-50 rounded-lg p-6">
                    <h3 className="text-xl font-semibold text-slate-900 mb-3">
                      {item.title}
                    </h3>
                    <p className="text-slate-600">
                      {item.description}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      ))}
      
      <footer className="bg-slate-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-slate-400">
              {content.footer?.copyright || `© ${new Date().getFullYear()} ${tenantName}. All rights reserved.`}
            </p>
            {content.footer?.links && content.footer.links.length > 0 && (
              <div className="flex gap-6 mt-4 md:mt-0">
                {content.footer.links.map((link, index) => (
                  <a
                    key={index}
                    href={link.href}
                    className="text-slate-400 hover:text-white transition-colors"
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            )}
          </div>
        </div>
      </footer>
    </div>
  )
}