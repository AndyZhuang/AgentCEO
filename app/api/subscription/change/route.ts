import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/db';
import { 
  upgradeSubscription, 
  downgradeSubscription,
  cancelSubscriptionAtPeriodEnd,
  reactivateSubscription,
  getSubscriptionByCustomerId
} from '@/lib/stripe/client';
import type { TierName } from '@/lib/subscription/tiers';

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const tenantId = session.user.tenantId;
    if (!tenantId) {
      return NextResponse.json({ error: 'No tenant associated with user' }, { status: 400 });
    }

    const { action, newTier } = await request.json();

    // Get the subscription for the tenant
    const dbSubscription = await prisma.subscription.findFirst({
      where: { tenantId },
    });

    if (!dbSubscription?.stripeCustomerId) {
      return NextResponse.json({ error: 'No active subscription' }, { status: 400 });
    }

    // Get the Stripe subscription from the customer ID
    const stripeSubscription = await getSubscriptionByCustomerId(dbSubscription.stripeCustomerId);
    
    if (!stripeSubscription) {
      return NextResponse.json({ error: 'No Stripe subscription found' }, { status: 400 });
    }

    const subscriptionId = stripeSubscription.id;
    let result;

    switch (action) {
      case 'upgrade':
        if (!newTier) {
          return NextResponse.json({ error: 'newTier required' }, { status: 400 });
        }
        result = await upgradeSubscription(subscriptionId, newTier as TierName);
        break;
      case 'downgrade':
        if (!newTier) {
          return NextResponse.json({ error: 'newTier required' }, { status: 400 });
        }
        result = await downgradeSubscription(subscriptionId, newTier as TierName);
        break;
      case 'cancel':
        result = await cancelSubscriptionAtPeriodEnd(subscriptionId);
        break;
      case 'reactivate':
        result = await reactivateSubscription(subscriptionId);
        break;
      default:
        return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (error) {
    console.error('Subscription change error:', error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to change subscription' },
      { status: 500 }
    );
  }
}