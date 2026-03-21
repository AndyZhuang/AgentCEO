// Gmail OAuth Configuration

import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { GmailCredentials, GmailTokens, GmailScope, DEFAULT_GMAIL_SCOPES } from './types';

/**
 * Gmail OAuth Configuration Manager
 * Handles OAuth2 client creation and token management
 */
export class GmailOAuthConfig {
  private credentials: GmailCredentials;
  private oauth2Client: OAuth2Client;

  constructor(credentials?: Partial<GmailCredentials>) {
    this.credentials = {
      clientId: credentials?.clientId || process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: credentials?.clientSecret || process.env.GOOGLE_CLIENT_SECRET || '',
      redirectUri: credentials?.redirectUri || process.env.GOOGLE_REDIRECT_URI || this.getDefaultRedirectUri(),
    };

    if (!this.credentials.clientId || !this.credentials.clientSecret) {
      throw new Error('Google OAuth credentials not configured. Please set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET environment variables.');
    }

    this.oauth2Client = new google.auth.OAuth2(
      this.credentials.clientId,
      this.credentials.clientSecret,
      this.credentials.redirectUri
    );
  }

  /**
   * Get default redirect URI based on environment
   */
  private getDefaultRedirectUri(): string {
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
    return `${baseUrl}/api/gmail/oauth/callback`;
  }

  /**
   * Get OAuth2 client instance
   */
  getOAuth2Client(): OAuth2Client {
    return this.oauth2Client;
  }

  /**
   * Generate authorization URL for Gmail access
   */
  generateAuthUrl(options?: {
    scopes?: GmailScope[];
    state?: string;
    accessType?: 'online' | 'offline';
    prompt?: 'consent' | 'select_account' | 'login';
  }): string {
    const scopes = options?.scopes || DEFAULT_GMAIL_SCOPES;
    
    return this.oauth2Client.generateAuthUrl({
      access_type: options?.accessType || 'offline',
      scope: scopes,
      state: options?.state,
      prompt: options?.prompt || 'consent',
      include_granted_scopes: true,
    });
  }

  /**
   * Exchange authorization code for tokens
   */
  async getTokensFromCode(code: string): Promise<GmailTokens> {
    const { tokens } = await this.oauth2Client.getToken(code);
    
    if (!tokens.access_token || !tokens.refresh_token) {
      throw new Error('Failed to obtain access token or refresh token from Google');
    }

    return {
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
      expiryDate: tokens.expiry_date || Date.now() + 3600000, // Default 1 hour
      scope: tokens.scope || '',
      tokenType: tokens.token_type || 'Bearer',
    };
  }

  /**
   * Set credentials on OAuth2 client
   */
  setCredentials(tokens: GmailTokens): void {
    this.oauth2Client.setCredentials({
      access_token: tokens.accessToken,
      refresh_token: tokens.refreshToken,
      expiry_date: tokens.expiryDate,
      scope: tokens.scope,
      token_type: tokens.tokenType,
    });
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshAccessToken(refreshToken: string): Promise<GmailTokens> {
    this.oauth2Client.setCredentials({
      refresh_token: refreshToken,
    });

    const { credentials } = await this.oauth2Client.refreshAccessToken();
    
    if (!credentials.access_token) {
      throw new Error('Failed to refresh access token');
    }

    return {
      accessToken: credentials.access_token,
      refreshToken: credentials.refresh_token || refreshToken,
      expiryDate: credentials.expiry_date || Date.now() + 3600000,
      scope: credentials.scope || '',
      tokenType: credentials.token_type || 'Bearer',
    };
  }

  /**
   * Verify and get token info
   */
  async verifyToken(accessToken: string): Promise<{
    userId: string;
    expiresAt: number;
    scope: string;
  }> {
    const oauth2 = google.oauth2('v2');
    
    this.oauth2Client.setCredentials({
      access_token: accessToken,
    });

    const tokenInfo = await oauth2.tokeninfo({
      access_token: accessToken,
    });

    return {
      userId: tokenInfo.data.user_id || '',
      expiresAt: (typeof tokenInfo.data.expires_in === 'number' ? tokenInfo.data.expires_in : parseInt(tokenInfo.data.expires_in || '0')) * 1000 + Date.now(),
      scope: tokenInfo.data.scope || '',
    };
  }

  /**
   * Revoke access token
   */
  async revokeToken(token: string): Promise<void> {
    await this.oauth2Client.revokeToken(token);
  }

  /**
   * Get credentials
   */
  getCredentials(): GmailCredentials {
    return { ...this.credentials };
  }
}

/**
 * Create Gmail OAuth configuration instance
 */
export function createGmailOAuthConfig(credentials?: Partial<GmailCredentials>): GmailOAuthConfig {
  return new GmailOAuthConfig(credentials);
}

/**
 * Check if Gmail OAuth is configured
 */
export function isGmailOAuthConfigured(): boolean {
  return !!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}