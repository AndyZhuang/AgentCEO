// Gmail Messages API Route
// GET /api/gmail/messages - List messages
// POST /api/gmail/messages - Send a message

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
 * GET /api/gmail/messages - List messages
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

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const maxResults = parseInt(searchParams.get('maxResults') || '20');
    const pageToken = searchParams.get('pageToken') || undefined;
    const q = searchParams.get('q') || undefined;
    const labelIds = searchParams.get('labelIds')?.split(',') || undefined;

    // List messages
    const result = await gmailClient.listMessages({
      maxResults,
      pageToken,
      q,
      labelIds,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error listing Gmail messages:', error);
    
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
      { error: 'Failed to list Gmail messages' },
      { status: 500 }
    );
  }
}

/**
 * POST /api/gmail/messages - Send a message
 */
export async function POST(request: NextRequest) {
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

    // Parse request body
    const body = await request.json();
    const { to, cc, bcc, subject, body: messageBody, isHtml, replyTo, inReplyTo, references } = body;

    // Validate required fields
    if (!to || !Array.isArray(to) || to.length === 0) {
      return NextResponse.json(
        { error: 'Recipient (to) is required and must be an array' },
        { status: 400 }
      );
    }

    if (!subject) {
      return NextResponse.json(
        { error: 'Subject is required' },
        { status: 400 }
      );
    }

    if (!messageBody) {
      return NextResponse.json(
        { error: 'Message body is required' },
        { status: 400 }
      );
    }

    // Send message
    const message = await gmailClient.sendMessage({
      to,
      cc,
      bcc,
      subject,
      body: messageBody,
      isHtml: isHtml || false,
      replyTo,
      inReplyTo,
      references,
    });

    return NextResponse.json({ 
      success: true,
      message,
    });
  } catch (error) {
    console.error('Error sending Gmail message:', error);
    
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
      { error: 'Failed to send Gmail message' },
      { status: 500 }
    );
  }
}