// Gmail OAuth Configuration Tests

import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { GmailOAuthConfig, createGmailOAuthConfig, isGmailOAuthConfigured } from '@/lib/integrations/gmail';

// Mock environment variables
const originalEnv = process.env;

describe('GmailOAuthConfig', () => {
  beforeEach(() => {
    vi.resetModules();
    process.env = {
      ...originalEnv,
      GOOGLE_CLIENT_ID: 'test-client-id.apps.googleusercontent.com',
      GOOGLE_CLIENT_SECRET: 'test-client-secret',
      GOOGLE_REDIRECT_URI: 'http://localhost:3000/api/gmail/oauth/callback',
    };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  describe('constructor', () => {
    it('should create instance with environment variables', () => {
      const config = new GmailOAuthConfig();
      const credentials = config.getCredentials();
      
      expect(credentials.clientId).toBe('test-client-id.apps.googleusercontent.com');
      expect(credentials.clientSecret).toBe('test-client-secret');
      expect(credentials.redirectUri).toBe('http://localhost:3000/api/gmail/oauth/callback');
    });

    it('should create instance with custom credentials', () => {
      const config = new GmailOAuthConfig({
        clientId: 'custom-client-id',
        clientSecret: 'custom-client-secret',
        redirectUri: 'http://custom.com/callback',
      });
      
      const credentials = config.getCredentials();
      
      expect(credentials.clientId).toBe('custom-client-id');
      expect(credentials.clientSecret).toBe('custom-client-secret');
      expect(credentials.redirectUri).toBe('http://custom.com/callback');
    });

    it('should throw error if credentials are missing', () => {
      process.env.GOOGLE_CLIENT_ID = '';
      process.env.GOOGLE_CLIENT_SECRET = '';
      
      expect(() => new GmailOAuthConfig()).toThrow(
        'Google OAuth credentials not configured'
      );
    });
  });

  describe('generateAuthUrl', () => {
    it('should generate authorization URL', () => {
      const config = new GmailOAuthConfig();
      const authUrl = config.generateAuthUrl();
      
      expect(authUrl).toContain('https://accounts.google.com/o/oauth2/v2/auth');
      expect(authUrl).toContain('client_id=test-client-id');
      expect(authUrl).toContain('redirect_uri=http');
      expect(authUrl).toContain('access_type=offline');
      expect(authUrl).toContain('prompt=consent');
    });

    it('should include custom state parameter', () => {
      const config = new GmailOAuthConfig();
      const authUrl = config.generateAuthUrl({ state: 'custom-state' });
      
      expect(authUrl).toContain('state=custom-state');
    });

    it('should include custom scopes', () => {
      const config = new GmailOAuthConfig();
      const authUrl = config.generateAuthUrl({
        scopes: ['https://www.googleapis.com/auth/gmail.readonly'],
      });
      
      expect(authUrl).toContain('scope=');
      expect(authUrl).toContain('gmail.readonly');
    });
  });

  describe('getTokensFromCode', () => {
    it('should exchange authorization code for tokens', async () => {
      const config = new GmailOAuthConfig();
      
      // Mock the getToken method
      const mockGetToken = vi.fn().mockResolvedValue({
        tokens: {
          access_token: 'test-access-token',
          refresh_token: 'test-refresh-token',
          expiry_date: Date.now() + 3600000,
          scope: 'https://www.googleapis.com/auth/gmail.readonly',
          token_type: 'Bearer',
        },
      });
      
      config.getOAuth2Client().getToken = mockGetToken;
      
      const tokens = await config.getTokensFromCode('test-auth-code');
      
      expect(tokens.accessToken).toBe('test-access-token');
      expect(tokens.refreshToken).toBe('test-refresh-token');
      expect(tokens.tokenType).toBe('Bearer');
    });

    it('should throw error if tokens are missing', async () => {
      const config = new GmailOAuthConfig();
      
      const mockGetToken = vi.fn().mockResolvedValue({
        tokens: {},
      });
      
      config.getOAuth2Client().getToken = mockGetToken;
      
      await expect(config.getTokensFromCode('test-auth-code')).rejects.toThrow(
        'Failed to obtain access token or refresh token'
      );
    });
  });

  describe('refreshAccessToken', () => {
    it('should refresh access token', async () => {
      const config = new GmailOAuthConfig();
      
      const mockRefreshAccessToken = vi.fn().mockResolvedValue({
        credentials: {
          access_token: 'new-access-token',
          refresh_token: 'new-refresh-token',
          expiry_date: Date.now() + 3600000,
          scope: 'https://www.googleapis.com/auth/gmail.readonly',
          token_type: 'Bearer',
        },
      });
      
      config.getOAuth2Client().refreshAccessToken = mockRefreshAccessToken;
      
      const tokens = await config.refreshAccessToken('old-refresh-token');
      
      expect(tokens.accessToken).toBe('new-access-token');
    });
  });
});

describe('createGmailOAuthConfig', () => {
  it('should create GmailOAuthConfig instance', () => {
    const config = createGmailOAuthConfig();
    expect(config).toBeInstanceOf(GmailOAuthConfig);
  });
});

describe('isGmailOAuthConfigured', () => {
  it('should return true when credentials are set', () => {
    process.env.GOOGLE_CLIENT_ID = 'test-client-id';
    process.env.GOOGLE_CLIENT_SECRET = 'test-client-secret';
    
    expect(isGmailOAuthConfigured()).toBe(true);
  });

  it('should return false when credentials are missing', () => {
    process.env.GOOGLE_CLIENT_ID = '';
    process.env.GOOGLE_CLIENT_SECRET = '';
    
    expect(isGmailOAuthConfigured()).toBe(false);
  });
});