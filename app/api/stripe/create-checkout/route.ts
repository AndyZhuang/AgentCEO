// Create Stripe checkout session for subscription
// POST /api/stripe/create-checkout
// Rate limited: 10 requests per minute per IP/tenant

import { NextRequest, NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth/config";
import { stripe, createCheckoutSessionForTier } from "@/lib/stripe/client";
import { prisma } from "@/lib/db";
import { checkCheckoutRateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  // Check rate limit first
  const rateLimit = checkCheckoutRateLimit(request);
  if (!rateLimit.allowed) {
    return rateLimit.response;
  }

  try {
    // Verify user is authenticated
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
      );
    }

    const userId = session.user.id;
    const tenantId = session.user.tenantId;

    if (!tenantId) {
      return NextResponse.json(
        { error: "No tenant associated with user" },
        { status: 400 }
      );
    }

    // Get or create subscription record
    let subscription = await prisma.subscription.findFirst({
      where: { tenantId },
    });

    // Get or create Stripe customer
    let customerId = subscription?.stripeCustomerId;

    if (!customerId) {
      // Create new Stripe customer
      const customer = await stripe.customers.create({
        email: session.user.email,
        metadata: {
          userId,
          tenantId,
        },
      });
      
      customerId = customer.id;

      // Create or update subscription record with customer ID
      if (subscription) {
        subscription = await prisma.subscription.update({
          where: { id: subscription.id },
          data: { stripeCustomerId: customerId },
        });
      } else {
        subscription = await prisma.subscription.create({
          data: {
            tenantId,
            stripeCustomerId: customerId,
            status: "inactive",
          },
        });
      }
    }

    // Get tier from request body (default to PRO for backward compatibility)
    const { tier: tierParam } = await request.json().catch(() => ({}));
    const tier = (tierParam && ['BASIC', 'PRO', 'ENTERPRISE'].includes(tierParam)) ? tierParam : 'PRO';

    // Get the origin for success/cancel URLs
    const origin = request.headers.get("origin") || process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const successUrl = `${origin}/dashboard?session_id={CHECKOUT_SESSION_ID}`;
    const cancelUrl = `${origin}/dashboard?canceled=true`;

    // Create checkout session for the specified tier
    const { sessionUrl, sessionId } = await createCheckoutSessionForTier(
      tier as 'BASIC' | 'PRO' | 'ENTERPRISE',
      customerId,
      successUrl,
      cancelUrl
    );

    return NextResponse.json({ 
      url: sessionUrl,
      sessionId,
    });
  } catch (error) {
    console.error("Error creating checkout session:", error);
    
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json(
      { error: "Failed to create checkout session" },
      { status: 500 }
    );
  }
}