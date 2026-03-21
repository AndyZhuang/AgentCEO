// Dashboard API - Get user's websites, analytics, and subscription info
// GET /api/dashboard

/* eslint-disable @typescript-eslint/no-unused-vars */
// Above disable is required because Next.js API routes require the request parameter
// even if unused, for consistent API signature
import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/config";
import { prisma } from "@/lib/db";
import { getSubscriptionTier, checkGenerationLimit } from "@/lib/subscription";
import { cacheHeaders } from "@/lib/cache";

export async function GET(_request: NextRequest) {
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

    // Fetch all data in parallel
    const [websites, tierInfo, limitCheck] = await Promise.all([
      prisma.website.findMany({
        where: { tenantId },
        select: {
          id: true,
          prompt: true,
          status: true,
          subdomain: true,
          pageViewCount: true,
          createdAt: true,
          updatedAt: true,
        },
        orderBy: { createdAt: "desc" },
      }),
      getSubscriptionTier(tenantId),
      checkGenerationLimit(tenantId),
    ]);

    // Calculate total page views
    const totalPageViews = websites.reduce((sum, w) => sum + w.pageViewCount, 0);

    // Get subscription details if not FREE tier
    let subscriptionDetails = null;
    if (tierInfo.tier !== "FREE") {
      const subscription = await prisma.subscription.findFirst({
        where: { tenantId, status: "active" },
        select: {
          id: true,
          status: true,
          currentPeriodEnd: true,
        },
      });
      subscriptionDetails = subscription;
    }

    // Build response data
    const responseData = {
      websites,
      analytics: {
        totalPageViews,
        websiteCount: websites.length,
      },
      subscription: {
        tier: tierInfo.tier,
        name: tierInfo.name,
        price: tierInfo.price,
        maxWebsites: tierInfo.maxWebsites,
        features: tierInfo.features,
        details: subscriptionDetails,
      },
      limits: {
        canGenerate: limitCheck.canGenerate,
        currentCount: limitCheck.currentCount,
        maxAllowed: limitCheck.maxAllowed,
        remaining: limitCheck.remaining,
      },
    };

    // Cache the response for 60 seconds (private to user)
    const response = NextResponse.json(responseData);
    response.headers.set('Cache-Control', cacheHeaders.private(60));
    return response;
  } catch (error) {
    console.error("Dashboard API error:", error);
    return NextResponse.json(
      { error: "Failed to fetch dashboard data" },
      { status: 500 }
    );
  }
}