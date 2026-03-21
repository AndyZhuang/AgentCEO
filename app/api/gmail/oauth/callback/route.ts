// Gmail OAuth Callback Route
// GET /api/gmail/oauth/callback - Handles OAuth callback from Google

import { NextRequest, NextResponse } from 'next/server';
import { createGmailOAuthConfig } from '@/lib/integrations/gmail';
import { prisma } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get('code');
    const state = searchParams.get('state');
    const error = searchParams.get('error');

    // Handle OAuth errors
    if (error) {
      console.error('Gmail OAuth error:', error);
      const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
      return NextResponse.redirect(
        `${baseUrl}/dashboard?gmail_error=${encodeURIComponent(error)}`
      );
    }

    // Validate required parameters
    if (!code || !state) {
      return NextResponse.json(
        { error: 'Missing required parameters' },
        { status: 400 }
      );
    }

    // Parse and validate state
    let stateData: { userId: string; timestamp: number };
    try {
      stateData = JSON.parse(Buffer.from(state, 'base64').toString('utf-8'));
    } catch {
      return NextResponse.json(
        { error: 'Invalid state parameter' },
        { status: 400 }
      );
    }

    // Check state timestamp (valid for 10 minutes)
    const stateAge = Date.now() - stateData.timestamp;
    if (stateAge > 10 * 60 * 1000) {
      return NextResponse.json(
        { error: 'OAuth state expired. Please try again.' },
        { status: 400 }
      );
    }

    // Create OAuth config and exchange code for tokens
    const oauthConfig = createGmailOAuthConfig();
    const tokens = await oauthConfig.getTokensFromCode(code);

    // Store tokens in database
    await prisma.gmailToken.upsert({
      where: { userId: stateData.userId },
      create: {
        userId: stateData.userId,
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiryDate: new Date(tokens.expiryDate),
        scope: tokens.scope,
        tokenType: tokens.tokenType,
      },
      update: {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        expiryDate: new Date(tokens.expiryDate),
        scope: tokens.scope,
        tokenType: tokens.tokenType,
      },
    });

    // Redirect to success page
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    return NextResponse.redirect(
      `${baseUrl}/dashboard?gmail_connected=true`
    );
  } catch (error) {
    console.error('Error handling Gmail OAuth callback:', error);
    
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    return NextResponse.redirect(
      `${baseUrl}/dashboard?gmail_error=${encodeURIComponent('Failed to complete Gmail connection')}`
    );
  }
}