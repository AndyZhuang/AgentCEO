// Gmail Integration - Main Export

export * from './types';
export * from './config';
export * from './client';

// Re-export commonly used items
export { GmailClient, createGmailClient } from './client';
export { GmailOAuthConfig, createGmailOAuthConfig, isGmailOAuthConfigured } from './config';
export { 
  GMAIL_SCOPES, 
  DEFAULT_GMAIL_SCOPES,
  type GmailScope,
  type GmailMessage,
  type GmailThread,
  type GmailLabel,
  type GmailTokens,
  type GmailCredentials,
  type GmailSendOptions,
  type GmailListOptions,
  type GmailGetOptions,
} from './types';