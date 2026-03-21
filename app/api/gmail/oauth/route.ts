// Gmail OAuth Initiation Route
// GET /api/gmail/oauth - Initiates Gmail OAuth flow

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { createGmailOAuthConfig, isGmailOAuthConfigured } from '@/lib/integrations/gmail';

export async function GET(request: NextRequest) {
  try {
    // Check if Gmail OAuth is configured
    if (!isGmailOAuthConfigured()) {
      return NextResponse.json(
        { error: 'Gmail integration is not configured. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET environment variables.' },
        { status: 503 }
      );
    }

    // Verify user is authenticated
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Create OAuth config
    const oauthConfig = createGmailOAuthConfig();

    // Generate state for CSRF protection
    const state = Buffer.from(JSON.stringify({
      userId: session.user.id,
      timestamp: Date.now(),
    })).toString('base64');

    // Generate authorization URL
    const authUrl = oauthConfig.generateAuthUrl({
      state,
      accessType: 'offline',
      prompt: 'consent',
    });

    return NextResponse.json({ 
      url: authUrl,
      message: 'Redirect user to the provided URL to authorize Gmail access',
    });
  } catch (error) {
    console.error('Error initiating Gmail OAuth:', error);
    
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to initiate Gmail OAuth' },
      { status: 500 }
    );
  }
}