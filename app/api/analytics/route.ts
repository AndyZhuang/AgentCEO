// Analytics API - track and retrieve page view counts
// POST /api/analytics - Record a page view
// GET /api/analytics?websiteId=xxx - Get analytics for a website
// GET /api/analytics?tenant=true - Get all analytics for tenant

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/config";
import { trackPageView, getTenantPageViews, getWebsiteAnalytics } from "@/lib/analytics/tracker";
import { prisma } from "@/lib/db";
import { cacheHeaders } from "@/lib/cache";

export async function POST(request: NextRequest) {
  try {
    // Verify user is authenticated
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const tenantId = session.user.tenantId;
    
    if (!tenantId) {
      return NextResponse.json(
        { error: "No tenant associated with user" },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { websiteId } = body as { websiteId?: string };

    if (!websiteId) {
      return NextResponse.json(
        { error: "Website ID is required" },
        { status: 400 }
      );
    }

    // Verify website belongs to tenant
    const website = await prisma.website.findFirst({
      where: { id: websiteId, tenantId }
    });

    if (!website) {
      return NextResponse.json(
        { error: "Website not found or access denied" },
        { status: 404 }
      );
    }

    const newCount = await trackPageView(websiteId);

    return NextResponse.json({
      success: true,
      websiteId,
      pageViewCount: newCount
    });
  } catch (error) {
    console.error("Analytics tracking error:", error);
    return NextResponse.json(
      { error: "Failed to track page view" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // Verify user is authenticated
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const tenantId = session.user.tenantId;
    
    if (!tenantId) {
      return NextResponse.json(
        { error: "No tenant associated with user" },
        { status: 400 }
      );
    }

    const { searchParams } = new URL(request.url);
    const websiteId = searchParams.get("websiteId");
    const tenant = searchParams.get("tenant");

    // Get analytics for specific website
    if (websiteId) {
      // Verify website belongs to tenant
      const website = await prisma.website.findFirst({
        where: { id: websiteId, tenantId }
      });

      if (!website) {
        return NextResponse.json(
          { error: "Website not found or access denied" },
          { status: 404 }
        );
      }

      const analytics = await getWebsiteAnalytics(websiteId);
      const response = NextResponse.json({ analytics });
      response.headers.set('Cache-Control', cacheHeaders.private(30));
      return response;
    }

    // Get all analytics for tenant
    if (tenant === "true") {
      const pageViews = await getTenantPageViews(tenantId);
      
      // Get website details
      const websites = await prisma.website.findMany({
        where: { tenantId },
        select: { id: true, subdomain: true, status: true }
      });

      const analytics = websites.map(w => {
        const pv = pageViews.find(p => p.websiteId === w.id);
        return {
          websiteId: w.id,
          subdomain: w.subdomain,
          status: w.status,
          pageViewCount: pv?.pageViewCount ?? 0
        };
      });

      const response = NextResponse.json({ analytics });
      response.headers.set('Cache-Control', cacheHeaders.private(30));
      return response;
    }

    // Default: return tenant summary
    const pageViews = await getTenantPageViews(tenantId);
    const totalViews = pageViews.reduce((sum, pv) => sum + pv.pageViewCount, 0);

    const response = NextResponse.json({
      tenantId,
      totalPageViews: totalViews,
      websiteCount: pageViews.length
    });
    response.headers.set('Cache-Control', cacheHeaders.private(60));
    return response;
  } catch (error) {
    console.error("Analytics retrieval error:", error);
    return NextResponse.json(
      { error: "Failed to retrieve analytics" },
      { status: 500 }
    );
  }
}
