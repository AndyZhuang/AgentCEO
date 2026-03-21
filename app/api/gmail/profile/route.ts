// Gmail Profile API Route
// GET /api/gmail/profile - Get user's Gmail profile

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { createGmailClient, GmailTokens } from '@/lib/integrations/gmail';
import { prisma } from '@/lib/db';

/**
 * Get Gmail client for authenticated user
 */
async function getGmailClientForUser(userId: string) {
  const gmailToken = await prisma.gmailToken.findUnique({
    where: { userId },
  });

  if (!gmailToken) {
    throw new Error('Gmail not connected. Please connect your Gmail account first.');
  }

  const tokens: GmailTokens = {
    accessToken: gmailToken.accessToken,
    refreshToken: gmailToken.refreshToken,
    expiryDate: gmailToken.expiryDate.getTime(),
    scope: gmailToken.scope,
    tokenType: gmailToken.tokenType,
  };

  return createGmailClient({
    credentials: {
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
      redirectUri: process.env.GOOGLE_REDIRECT_URI || '',
    },
    tokens,
  });
}

/**
 * GET /api/gmail/profile - Get user's Gmail profile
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

    // Get Gmail client
    const gmailClient = await getGmailClientForUser(session.user.id);

    // Get profile
    const profile = await gmailClient.getProfile();

    return NextResponse.json(profile);
  } catch (error) {
    console.error('Error getting Gmail profile:', error);
    
    if (error instanceof Error) {
      if (error.message.includes('Gmail not connected')) {
        return NextResponse.json(
          { error: error.message },
          { status: 404 }
        );
      }
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to get Gmail profile' },
      { status: 500 }
    );
  }
}