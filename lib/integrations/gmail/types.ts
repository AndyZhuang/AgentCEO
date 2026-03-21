// Gmail API Types and Interfaces

export interface GmailCredentials {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export interface GmailTokens {
  accessToken: string;
  refreshToken: string;
  expiryDate: number;
  scope: string;
  tokenType: string;
}

export interface GmailUserProfile {
  emailAddress: string;
  messagesTotal: number;
  threadsTotal: number;
  historyId: string;
}

export interface GmailMessage {
  id: string;
  threadId: string;
  labelIds?: string[];
  snippet: string;
  historyId: string;
  internalDate: string;
  payload: {
    partId?: string;
    mimeType?: string;
    filename?: string;
    headers?: GmailHeader[];
    body?: {
      size?: number;
      data?: string;
    };
    parts?: GmailMessagePart[];
  };
  sizeEstimate: number;
  raw?: string;
}

export interface GmailMessagePart {
  partId?: string;
  mimeType?: string;
  filename?: string;
  headers?: GmailHeader[];
  body?: {
    size?: number;
    data?: string;
  };
  parts?: GmailMessagePart[];
}

export interface GmailHeader {
  name: string;
  value: string;
}

export interface GmailThread {
  id: string;
  snippet: string;
  historyId: string;
  messages?: GmailMessage[];
}

export interface GmailLabel {
  id: string;
  name: string;
  messageListVisibility?: 'show' | 'hide';
  labelListVisibility?: 'labelShow' | 'labelHide';
  type: 'system' | 'user';
  messagesTotal?: number;
  messagesUnread?: number;
  threadsTotal?: number;
  threadsUnread?: number;
  color?: {
    textColor: string;
    backgroundColor: string;
  };
}

export interface GmailListOptions {
  maxResults?: number;
  pageToken?: string;
  q?: string;
  labelIds?: string[];
  includeSpamTrash?: boolean;
}

export interface GmailGetOptions {
  format?: 'minimal' | 'full' | 'raw' | 'metadata';
  metadataHeaders?: string[];
}

export interface GmailSendOptions {
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  body: string;
  isHtml?: boolean;
  attachments?: GmailAttachment[];
  replyTo?: string;
  inReplyTo?: string;
  references?: string[];
}

export interface GmailAttachment {
  filename: string;
  mimeType: string;
  content: Buffer | string;
}

export interface GmailSearchResult {
  messages: { id: string; threadId: string }[];
  nextPageToken?: string;
  resultSizeEstimate: number;
}

export interface GmailWatchOptions {
  topicName: string;
  labelIds?: string[];
  labelFilterAction?: 'include' | 'exclude';
}

export interface GmailWatchResponse {
  historyId: string;
  expiration: string;
}

export interface GmailHistory {
  id: string;
  messages?: { id: string; threadId: string }[];
  messagesAdded?: { message: GmailMessage }[];
  messagesDeleted?: { message: GmailMessage }[];
  labelsAdded?: {
    message: GmailMessage;
    labelIds: string[];
  }[];
  labelsRemoved?: {
    message: GmailMessage;
    labelIds: string[];
  }[];
}

export interface GmailClientConfig {
  credentials: GmailCredentials;
  tokens?: GmailTokens;
}

export interface GmailError {
  error: {
    code: number;
    message: string;
    errors: Array<{
      domain: string;
      reason: string;
      message: string;
    }>;
  };
}

export type GmailScope = 
  | 'https://www.googleapis.com/auth/gmail.readonly'
  | 'https://www.googleapis.com/auth/gmail.send'
  | 'https://www.googleapis.com/auth/gmail.compose'
  | 'https://www.googleapis.com/auth/gmail.modify'
  | 'https://www.googleapis.com/auth/gmail.labels'
  | 'https://mail.google.com/';

export const GMAIL_SCOPES = {
  READONLY: 'https://www.googleapis.com/auth/gmail.readonly',
  SEND: 'https://www.googleapis.com/auth/gmail.send',
  COMPOSE: 'https://www.googleapis.com/auth/gmail.compose',
  MODIFY: 'https://www.googleapis.com/auth/gmail.modify',
  LABELS: 'https://www.googleapis.com/auth/gmail.labels',
  FULL: 'https://mail.google.com/',
} as const;

export const DEFAULT_GMAIL_SCOPES: GmailScope[] = [
  GMAIL_SCOPES.READONLY,
  GMAIL_SCOPES.SEND,
  GMAIL_SCOPES.COMPOSE,
  GMAIL_SCOPES.MODIFY,
  GMAIL_SCOPES.LABELS,
];