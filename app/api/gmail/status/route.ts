// Gmail Status API Route
// GET /api/gmail/status - Check Gmail connection status

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { prisma } from '@/lib/db';
import { isGmailOAuthConfigured } from '@/lib/integrations/gmail';

/**
 * GET /api/gmail/status - Check Gmail connection status
 */
export async function GET(request: NextRequest) {
  try {
    // Verify user is authenticated
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Check if Gmail OAuth is configured
    const isConfigured = isGmailOAuthConfigured();

    if (!isConfigured) {
      return NextResponse.json({
        configured: false,
        connected: false,
        message: 'Gmail integration is not configured on this server',
      });
    }

    // Check if user has connected Gmail
    const gmailToken = await prisma.gmailToken.findUnique({
      where: { userId: session.user.id },
      select: {
        id: true,
        expiryDate: true,
        scope: true,
        createdAt: true,
      },
    });

    if (!gmailToken) {
      return NextResponse.json({
        configured: true,
        connected: false,
        message: 'Gmail not connected. Visit /api/gmail/oauth to connect.',
      });
    }

    // Check if token is expired
    const isExpired = gmailToken.expiryDate < new Date();
    
    return NextResponse.json({
      configured: true,
      connected: true,
      tokenExpired: isExpired,
      scope: gmailToken.scope,
      connectedAt: gmailToken.createdAt,
      message: isExpired 
        ? 'Gmail token expired. Will be refreshed on next API call.'
        : 'Gmail is connected and ready to use.',
    });
  } catch (error) {
    console.error('Error checking Gmail status:', error);
    
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to check Gmail status' },
      { status: 500 }
    );
  }
}