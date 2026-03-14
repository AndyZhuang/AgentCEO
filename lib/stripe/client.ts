// Stripe client wrapper for subscription payments
// Singleton pattern ensures single Stripe instance across the app

import Stripe from "stripe";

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