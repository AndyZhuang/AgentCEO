// Stripe client wrapper for subscription payments
// Singleton pattern ensures single Stripe instance across the app

import Stripe from "stripe";
import { type TierName } from "../subscription/tiers";

// Validate required environment variables
const stripeSecretKey = process.env.STRIPE_SECRET_KEY;

if (!stripeSecretKey) {
  throw new Error("STRIPE_SECRET_KEY is required in environment variables");
}

// Create singleton Stripe client
// In test mode, Stripe uses test keys (sk_test_...)
export const stripe = new Stripe(stripeSecretKey, {
  apiVersion: "2026-02-25.clover",
  typescript: true,
});

// Helper to get price ID from environment
export function getPriceId(): string {
  const priceId = process.env.STRIPE_PRICE_ID;
  if (!priceId) {
    throw new Error("STRIPE_PRICE_ID is required in environment variables");
  }
  return priceId;
}

// Multi-tier price ID configuration
export const STRIPE_PRICE_IDS: Record<TierName, string | null> = {
  FREE: null, // Free tier has no Stripe price
  BASIC: process.env.STRIPE_PRICE_ID_BASIC || null,
  PRO: process.env.STRIPE_PRICE_ID_PRO || null,
  ENTERPRISE: process.env.STRIPE_PRICE_ID_ENTERPRISE || null,
};

/**
 * Get the Stripe price ID for a tier
 * @param tier - The tier name to get price ID for
 * @returns The Stripe price ID or null if tier is FREE
 */
export function getPriceIdForTier(tier: TierName): string | null {
  return STRIPE_PRICE_IDS[tier];
}

/**
 * Get tier from Stripe price ID
 * @param priceId - The Stripe price ID
 * @returns The corresponding tier name, defaults to FREE if not found
 */
export function getTierFromPriceId(priceId: string): TierName {
  for (const [tier, id] of Object.entries(STRIPE_PRICE_IDS)) {
    if (id === priceId) {
      return tier as TierName;
    }
  }
  return 'FREE'; // Default to FREE if not found
}

/**
 * Create a checkout session for a specific tier
 * @param tier - The tier to create checkout for
 * @param customerId - The Stripe customer ID
 * @param successUrl - URL to redirect on success
 * @param cancelUrl - URL to redirect on cancel
 * @returns The checkout session URL and ID
 */
export async function createCheckoutSessionForTier(
  tier: TierName,
  customerId: string,
  successUrl: string,
  cancelUrl: string
): Promise<{ sessionUrl: string; sessionId: string }> {
  const priceId = getPriceIdForTier(tier);
  
  if (!priceId) {
    throw new Error(`No Stripe price ID configured for tier: ${tier}`);
  }

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: 'subscription',
    line_items: [
      {
        price: priceId,
        quantity: 1,
      },
    ],
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      tier,
    },
  });

  return {
    sessionUrl: session.url || '',
    sessionId: session.id,
  };
}

// Helper to get webhook secret
export function getWebhookSecret(): string {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    throw new Error("STRIPE_WEBHOOK_SECRET is required in environment variables");
  }
  return secret;
}

// Subscription status type matching Prisma schema
export type SubscriptionStatus = "active" | "canceled" | "past_due" | "inactive";

// Map Stripe subscription status to our internal status
export function mapStripeStatus(stripeStatus: Stripe.Subscription.Status): SubscriptionStatus {
  switch (stripeStatus) {
    case "active":
    case "trialing":
      return "active";
    case "canceled":
    case "unpaid":
      return "canceled";
    case "past_due":
      return "past_due";
    default:
      return "inactive";
  }
}

/**
 * Get the active subscription for a customer
 */
export async function getSubscriptionByCustomerId(customerId: string): Promise<Stripe.Subscription | null> {
  const subscriptions = await stripe.subscriptions.list({
    customer: customerId,
    limit: 1,
    status: 'all',
  });
  
  // Return the most recent subscription
  return subscriptions.data[0] || null;
}

/**
 * Helper to get current period end from subscription
 * Uses subscription item's current_period_end as fallback
 */
function getSubscriptionPeriodEnd(subscription: Stripe.Subscription): number {
  // Try to get from subscription item first
  const item = subscription.items.data[0];
  if (item && 'current_period_end' in item) {
    return (item as { current_period_end: number }).current_period_end;
  }
  // Fallback: cast subscription to access current_period_end
  return (subscription as unknown as { current_period_end: number }).current_period_end;
}

/**
 * Upgrade subscription immediately with proration
 */
export async function upgradeSubscription(
  subscriptionId: string,
  newTier: TierName
): Promise<{ success: boolean; prorationAmount?: number }> {
  const newPriceId = getPriceIdForTier(newTier);
  
  if (!newPriceId) {
    throw new Error(`No price ID for tier: ${newTier}`);
  }

  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  
  const updated = await stripe.subscriptions.update(subscriptionId, {
    items: [{
      id: subscription.items.data[0].id,
      price: newPriceId,
    }],
    proration_behavior: 'always_invoice', // Immediate charge for upgrade
    payment_behavior: 'pending_if_incomplete',
  });

  return {
    success: updated.status === 'active',
    prorationAmount: undefined, // Could extract from invoice
  };
}

/**
 * Downgrade subscription (takes effect at period end)
 */
export async function downgradeSubscription(
  subscriptionId: string,
  newTier: TierName
): Promise<{ success: boolean; effectiveDate: Date }> {
  const newPriceId = getPriceIdForTier(newTier);
  
  if (!newPriceId) {
    throw new Error(`No price ID for tier: ${newTier}`);
  }

  const subscription = await stripe.subscriptions.retrieve(subscriptionId);
  const periodEnd = getSubscriptionPeriodEnd(subscription);
  
  await stripe.subscriptions.update(subscriptionId, {
    items: [{
      id: subscription.items.data[0].id,
      price: newPriceId,
    }],
    proration_behavior: 'none', // No proration for downgrade
    cancel_at_period_end: false,
  });

  return {
    success: true,
    effectiveDate: new Date(periodEnd * 1000),
  };
}

/**
 * Cancel subscription at period end
 */
export async function cancelSubscriptionAtPeriodEnd(
  subscriptionId: string
): Promise<{ success: boolean; effectiveDate: Date }> {
  const subscription = await stripe.subscriptions.update(subscriptionId, {
    cancel_at_period_end: true,
  });

  const periodEnd = getSubscriptionPeriodEnd(subscription);

  return {
    success: true,
    effectiveDate: new Date(periodEnd * 1000),
  };
}

/**
 * Reactivate a cancelled subscription
 */
export async function reactivateSubscription(
  subscriptionId: string
): Promise<{ success: boolean }> {
  const subscription = await stripe.subscriptions.update(subscriptionId, {
    cancel_at_period_end: false,
  });

  return { success: subscription.cancel_at_period_end === false };
}