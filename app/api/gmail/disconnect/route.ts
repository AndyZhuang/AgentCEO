// Gmail Disconnect Route
// DELETE /api/gmail/disconnect - Disconnects Gmail integration

import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth/config';
import { createGmailOAuthConfig } from '@/lib/integrations/gmail';
import { prisma } from '@/lib/db';

export async function DELETE(request: NextRequest) {
  try {
    // Verify user is authenticated
    const session = await getServerSession(authOptions);
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    // Get stored tokens
    const gmailToken = await prisma.gmailToken.findUnique({
      where: { userId: session.user.id },
    });

    if (!gmailToken) {
      return NextResponse.json(
        { error: 'Gmail not connected' },
        { status: 404 }
      );
    }

    try {
      // Revoke tokens with Google
      const oauthConfig = createGmailOAuthConfig();
      await oauthConfig.revokeToken(gmailToken.accessToken);
    } catch (revokeError) {
      // Log error but continue with deletion
      console.error('Error revoking Gmail token:', revokeError);
    }

    // Delete tokens from database
    await prisma.gmailToken.delete({
      where: { userId: session.user.id },
    });

    return NextResponse.json({ 
      success: true,
      message: 'Gmail integration disconnected successfully',
    });
  } catch (error) {
    console.error('Error disconnecting Gmail:', error);
    
    if (error instanceof Error) {
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to disconnect Gmail' },
      { status: 500 }
    );
  }
}