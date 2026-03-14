// Subscription Tier Logic with Limit Enforcement
// Handles tier checking, generation limits, and quota management

import { prisma } from '../db';
import type { Subscription } from '@prisma/client';

// Tier definitions
export const TIER_LIMITS = {
  FREE: {
    name: 'Free',
    price: 0,
    maxWebsites: 1,
    features: ['1 website generation', 'Basic templates'],
  },
  PAID: {
    name: 'Pro',
    price: 49,
    maxWebsites: Infinity, // Unlimited
    features: ['Unlimited website generations', 'Premium templates', 'Priority support'],
  },
} as const;

export type TierName = keyof typeof TIER_LIMITS;

export interface TierInfo {
  tier: TierName;
  name: string;
  price: number;
  maxWebsites: number;
  features: string[];
}

export interface GenerationLimitResult {
  canGenerate: boolean;
  currentCount: number;
  maxAllowed: number;
  remaining: number;
  tier: TierInfo;
}

export class LimitExceededError extends Error {
  constructor(
    public readonly tier: TierInfo,
    public readonly currentCount: number,
    public readonly maxAllowed: number
  ) {
    super(
      `Generation limit exceeded. You have reached the maximum of ${maxAllowed} website${maxAllowed === 1 ? '' : 's'} on the ${tier.name} plan. Upgrade to Pro for unlimited generations.`
    );
    this.name = 'LimitExceededError';
  }
}

/**
 * Get the subscription tier for a tenant
 * Returns 'PAID' if subscription is active, 'FREE' otherwise
 */
export async function getSubscriptionTier(tenantId: string): Promise<TierInfo> {
  const subscription = await prisma.subscription.findFirst({
    where: {
      tenantId,
      status: 'active',
      currentPeriodEnd: {
        gte: new Date(), // Subscription hasn't expired
      },
    },
  });

  // If active subscription exists, return PAID tier
  if (subscription && subscription.status === 'active') {
    return {
      tier: 'PAID',
      name: TIER_LIMITS.PAID.name,
      price: TIER_LIMITS.PAID.price,
      maxWebsites: TIER_LIMITS.PAID.maxWebsites,
      features: [...TIER_LIMITS.PAID.features],
    };
  }

  // Default to FREE tier
  return {
    tier: 'FREE',
    name: TIER_LIMITS.FREE.name,
    price: TIER_LIMITS.FREE.price,
    maxWebsites: TIER_LIMITS.FREE.maxWebsites,
    features: [...TIER_LIMITS.FREE.features],
  };
}

/**
 * Get the current website count for a tenant
 */
export async function getWebsiteCount(tenantId: string): Promise<number> {
  const count = await prisma.website.count({
    where: {
      tenantId,
    },
  });
  return count;
}

/**
 * Check if a tenant can generate more websites
 * Returns detailed limit information
 */
export async function checkGenerationLimit(
  tenantId: string
): Promise<GenerationLimitResult> {
  const [tier, currentCount] = await Promise.all([
    getSubscriptionTier(tenantId),
    getWebsiteCount(tenantId),
  ]);

  const maxAllowed = tier.maxWebsites;
  const remaining = maxAllowed === Infinity ? Infinity : Math.max(0, maxAllowed - currentCount);
  const canGenerate = maxAllowed === Infinity || currentCount < maxAllowed;

  return {
    canGenerate,
    currentCount,
    maxAllowed,
    remaining,
    tier,
  };
}

/**
 * Enforce generation limits - throws error if limit exceeded
 * Use this before allowing a new website generation
 */
export async function enforceLimits(tenantId: string): Promise<void> {
  const limitCheck = await checkGenerationLimit(tenantId);

  if (!limitCheck.canGenerate) {
    throw new LimitExceededError(
      limitCheck.tier,
      limitCheck.currentCount,
      limitCheck.maxAllowed
    );
  }
}

/**
 * Check if tenant has an active paid subscription
 */
export async function hasActiveSubscription(tenantId: string): Promise<boolean> {
  const tier = await getSubscriptionTier(tenantId);
  return tier.tier === 'PAID';
}

/**
 * Get subscription details for a tenant
 * Returns null if no subscription exists
 */
export async function getSubscriptionDetails(
  tenantId: string
): Promise<{
  subscription: Subscription | null;
  tier: TierInfo;
  websiteCount: number;
}> {
  const [subscription, tier, websiteCount] = await Promise.all([
    prisma.subscription.findFirst({
      where: { tenantId },
    }),
    getSubscriptionTier(tenantId),
    getWebsiteCount(tenantId),
  ]);

  return {
    subscription,
    tier,
    websiteCount,
  };
}

/**
 * Validate tenant exists before checking limits
 * Throws error if tenant not found
 */
export async function validateTenantExists(tenantId: string): Promise<boolean> {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { id: true },
  });

  if (!tenant) {
    throw new Error(`Tenant not found: ${tenantId}`);
  }

  return true;
}