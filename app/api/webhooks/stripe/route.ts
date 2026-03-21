// Stripe webhook handler for subscription events
// POST /api/webhooks/stripe
// Handles: checkout.session.completed, customer.subscription.*

import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { stripe, getWebhookSecret, mapStripeStatus } from "@/lib/stripe";
import { prisma } from "@/lib/db";

// Disable body parsing - we need raw body for signature verification
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const body = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return NextResponse.json(
      { error: "Missing stripe-signature header" },
      { status: 400 }
    );
  }

  let event: Stripe.Event;

  try {
    // Verify webhook signature using raw body
    const webhookSecret = getWebhookSecret();
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch (error) {
    console.error("Webhook signature verification failed:", error);
    return NextResponse.json(
      { error: "Invalid signature" },
      { status: 400 }
    );
  }

  // Handle the event
  try {
    switch (event.type) {
      case "checkout.session.completed": {
        await handleCheckoutCompleted(event.data.object as Stripe.Checkout.Session);
        break;
      }

      case "customer.subscription.created":
      case "customer.subscription.updated": {
        await handleSubscriptionUpdated(event.data.object as Stripe.Subscription);
        break;
      }

      case "customer.subscription.deleted": {
        await handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
        break;
      }

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error(`Error handling webhook event ${event.type}:`, error);
    return NextResponse.json(
      { error: "Webhook handler failed" },
      { status: 500 }
    );
  }
}

// Helper to get current period end from subscription
// Uses subscription item's current_period_end as fallback
function getCurrentPeriodEnd(subscription: Stripe.Subscription): Date | null {
  // Try to get from subscription item first
  const item = subscription.items.data[0];
  if (item && 'current_period_end' in item) {
    const periodEnd = (item as { current_period_end: number }).current_period_end;
    return periodEnd ? new Date(periodEnd * 1000) : null;
  }
  // Fallback: cast subscription to access current_period_end
  const periodEnd = (subscription as unknown as { current_period_end?: number }).current_period_end;
  return periodEnd ? new Date(periodEnd * 1000) : null;
}

// Handle successful checkout - create/update subscription record
async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const tenantId = session.metadata?.tenantId;
  const customerId = session.customer as string;
  const subscriptionId = session.subscription as string;

  if (!tenantId) {
    console.error("No tenantId in checkout session metadata");
    return;
  }

  // Retrieve the subscription to get full details
  const subscription = await stripe.subscriptions.retrieve(subscriptionId);

  // Update or create subscription record
  await prisma.subscription.upsert({
    where: {
      stripeCustomerId: customerId,
    },
    update: {
      stripePriceId: subscription.items.data[0]?.price.id,
      status: mapStripeStatus(subscription.status),
      currentPeriodEnd: getCurrentPeriodEnd(subscription),
    },
    create: {
      tenantId,
      stripeCustomerId: customerId,
      stripePriceId: subscription.items.data[0]?.price.id,
      status: mapStripeStatus(subscription.status),
      currentPeriodEnd: getCurrentPeriodEnd(subscription),
    },
  });

  console.log(`Checkout completed for tenant ${tenantId}, subscription ${subscriptionId}`);
}

// Handle subscription updates (plan changes, payment status, scheduled cancellations)
async function handleSubscriptionUpdated(subscription: Stripe.Subscription) {
  const customerId = subscription.customer as string;
  const tenantId = subscription.metadata?.tenantId;

  if (!tenantId) {
    console.error("No tenantId in subscription metadata");
    return;
  }

  const status = mapStripeStatus(subscription.status);
  if (subscription.cancel_at_period_end && subscription.status === 'active') {
    // Subscription is scheduled for cancellation at period end
    console.log(`Subscription scheduled for cancellation at period end for tenant ${tenantId}`);
  }

  await prisma.subscription.update({
    where: {
      stripeCustomerId: customerId,
    },
    data: {
      stripePriceId: subscription.items.data[0]?.price.id,
      status,
      currentPeriodEnd: getCurrentPeriodEnd(subscription),
    },
  });

  // Log plan changes
  const priceId = subscription.items.data[0]?.price.id;
  console.log(`Subscription updated for tenant ${tenantId}, status: ${subscription.status}, priceId: ${priceId}, cancelAtPeriodEnd: ${subscription.cancel_at_period_end}`);
}

// Handle subscription cancellation/deletion
async function handleSubscriptionDeleted(subscription: Stripe.Subscription) {
  const customerId = subscription.customer as string;
  const tenantId = subscription.metadata?.tenantId;

  if (!tenantId) {
    console.error("No tenantId in subscription metadata");
    return;
  }

  await prisma.subscription.update({
    where: {
      stripeCustomerId: customerId,
    },
    data: {
      status: "canceled",
      currentPeriodEnd: getCurrentPeriodEnd(subscription),
    },
  });

  console.log(`Subscription canceled for tenant ${tenantId}`);
}