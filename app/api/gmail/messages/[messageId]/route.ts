// Gmail Message API Route
// GET /api/gmail/messages/[messageId] - Get a single message
// DELETE /api/gmail/messages/[messageId] - Delete a message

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
 * GET /api/gmail/messages/[messageId] - Get a single message
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ messageId: string }> }
) {
  try {
    // Verify user is authenticated
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { messageId } = await params;

    // Get Gmail client
    const gmailClient = await getGmailClientForUser(session.user.id);

    // Parse query parameters
    const searchParams = request.nextUrl.searchParams;
    const format = (searchParams.get('format') as 'minimal' | 'full' | 'raw' | 'metadata') || 'full';

    // Get message
    const message = await gmailClient.getMessage(messageId, { format });

    return NextResponse.json(message);
  } catch (error) {
    console.error('Error getting Gmail message:', error);
    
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
      { error: 'Failed to get Gmail message' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/gmail/messages/[messageId] - Delete a message
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ messageId: string }> }
) {
  try {
    // Verify user is authenticated
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const { messageId } = await params;

    // Get Gmail client
    const gmailClient = await getGmailClientForUser(session.user.id);

    // Delete message
    await gmailClient.deleteMessage(messageId);

    return NextResponse.json({ 
      success: true,
      message: 'Message deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting Gmail message:', error);
    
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
      { error: 'Failed to delete Gmail message' },
      { status: 500 }
    );
  }
}