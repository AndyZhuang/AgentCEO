// Subscription Tier Logic with Limit Enforcement
// Handles tier checking, generation limits, and quota management

import { prisma } from '../db';
import type { Subscription } from '@prisma/client';
import { getTierFromPriceId } from '../stripe/client';

// LLM Provider IDs available in the system
export type LLMProviderId = 'openai' | 'claude' | 'alibaba' | 'minimax' | 'google';

// Tier definitions with 4-tier structure
export const TIER_LIMITS = {
  FREE: {
    name: 'Free',
    price: 0,
    maxWebsites: 1,
    features: ['1 website', 'Basic templates', 'OpenAI only'],
    llmProviders: ['openai'] as LLMProviderId[],
    emailAgent: false,
    customDomain: false,
  },
  BASIC: {
    name: 'Basic',
    price: 19,
    maxWebsites: 5,
    features: ['5 websites', 'All templates', 'OpenAI + Claude', 'Email support'],
    llmProviders: ['openai', 'claude'] as LLMProviderId[],
    emailAgent: false,
    customDomain: false,
  },
  PRO: {
    name: 'Pro',
    price: 49,
    maxWebsites: 20,
    features: ['20 websites', 'All templates', 'All LLM providers', 'AI Email Agent', 'Priority support'],
    llmProviders: ['openai', 'claude', 'alibaba', 'minimax', 'google'] as LLMProviderId[],
    emailAgent: true,
    customDomain: false,
  },
  ENTERPRISE: {
    name: 'Enterprise',
    price: 199,
    maxWebsites: Infinity,
    features: ['Unlimited websites', 'All features', 'Custom integrations', 'Dedicated support'],
    llmProviders: ['openai', 'claude', 'alibaba', 'minimax', 'google'] as LLMProviderId[],
    emailAgent: true,
    customDomain: true,
  },
} as const;

export type TierName = keyof typeof TIER_LIMITS;

export interface TierInfo {
  tier: TierName;
  name: string;
  price: number;
  maxWebsites: number;
  features: string[];
  llmProviders: LLMProviderId[];
  emailAgent: boolean;
  customDomain?: boolean;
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
 * Returns the appropriate tier based on subscription status
 */
export async function getSubscriptionTier(tenantId: string): Promise<TierInfo> {
  const subscription = await prisma.subscription.findFirst({
    where: {
      tenantId,
      status: 'active',
      currentPeriodEnd: {
        gte: new Date(),
      },
    },
  });

  if (subscription && subscription.status === 'active') {
    // Determine tier from Stripe price ID
    const tierName = subscription.stripePriceId 
      ? getTierFromPriceId(subscription.stripePriceId)
      : 'PRO'; // Default to PRO if price ID not found
    
    const tierConfig = TIER_LIMITS[tierName];

    return {
      tier: tierName,
      name: tierConfig.name,
      price: tierConfig.price,
      maxWebsites: tierConfig.maxWebsites,
      features: [...tierConfig.features],
      llmProviders: [...tierConfig.llmProviders],
      emailAgent: tierConfig.emailAgent,
      customDomain: tierConfig.customDomain,
    };
  }

  // Default to FREE tier
  return {
    tier: 'FREE',
    name: TIER_LIMITS.FREE.name,
    price: TIER_LIMITS.FREE.price,
    maxWebsites: TIER_LIMITS.FREE.maxWebsites,
    features: [...TIER_LIMITS.FREE.features],
    llmProviders: [...TIER_LIMITS.FREE.llmProviders],
    emailAgent: TIER_LIMITS.FREE.emailAgent,
    customDomain: TIER_LIMITS.FREE.customDomain || false,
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
 * Check if tenant has an active paid subscription (BASIC, PRO or ENTERPRISE)
 */
export async function hasActiveSubscription(tenantId: string): Promise<boolean> {
  const tier = await getSubscriptionTier(tenantId);
  return tier.tier === 'PRO' || tier.tier === 'ENTERPRISE' || tier.tier === 'BASIC';
}

/**
 * Check if tier has access to a specific LLM provider
 * @param tier - The tier name to check
 * @param providerId - The LLM provider ID to check access for
 * @returns true if the tier has access to the provider
 */
export function hasLLMAccess(tier: TierName, providerId: LLMProviderId): boolean {
  const tierConfig = TIER_LIMITS[tier];
  return tierConfig.llmProviders.includes(providerId);
}

/**
 * Check if tier has AI Email Agent access
 * @param tier - The tier name to check
 * @returns true if the tier includes AI Email Agent
 */
export function hasEmailAgentAccess(tier: TierName): boolean {
  const tierConfig = TIER_LIMITS[tier];
  return tierConfig.emailAgent;
}

/**
 * Get tier by price
 * Maps a subscription price to the corresponding tier name
 * @param price - The subscription price
 * @returns The corresponding TierName
 */
export function getTierByPrice(price: number): TierName {
  if (price >= 199) return 'ENTERPRISE';
  if (price >= 49) return 'PRO';
  if (price >= 19) return 'BASIC';
  return 'FREE';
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