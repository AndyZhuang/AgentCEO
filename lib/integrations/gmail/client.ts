// Gmail API Client Implementation

import { google, gmail_v1 } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { 
  GmailClientConfig, 
  GmailTokens, 
  GmailMessage, 
  GmailThread, 
  GmailLabel,
  GmailUserProfile,
  GmailListOptions,
  GmailGetOptions,
  GmailSendOptions,
  GmailSearchResult,
  GmailWatchOptions,
  GmailWatchResponse,
  GmailHistory,
  GmailAttachment,
} from './types';
import { GmailOAuthConfig } from './config';

/**
 * Gmail API Client
 * Provides comprehensive Gmail operations with OAuth2 authentication
 */
export class GmailClient {
  private oauthConfig: GmailOAuthConfig;
  private oauth2Client: OAuth2Client;
  private gmail: gmail_v1.Gmail;
  private tokens?: GmailTokens;

  constructor(config: GmailClientConfig) {
    this.oauthConfig = new GmailOAuthConfig(config.credentials);
    this.oauth2Client = this.oauthConfig.getOAuth2Client();
    
    if (config.tokens) {
      this.tokens = config.tokens;
      this.oauthConfig.setCredentials(config.tokens);
    }

    this.gmail = google.gmail({ version: 'v1', auth: this.oauth2Client });
  }

  /**
   * Update tokens for the client
   */
  setTokens(tokens: GmailTokens): void {
    this.tokens = tokens;
    this.oauthConfig.setCredentials(tokens);
  }

  /**
   * Get current tokens
   */
  getTokens(): GmailTokens | undefined {
    return this.tokens;
  }

  /**
   * Refresh access token if needed
   */
  private async ensureValidToken(): Promise<void> {
    if (!this.tokens) {
      throw new Error('No tokens available. Please authenticate first.');
    }

    // Check if token is expired or will expire in next 5 minutes
    const now = Date.now();
    const bufferMs = 5 * 60 * 1000; // 5 minutes

    if (this.tokens.expiryDate <= now + bufferMs) {
      const newTokens = await this.oauthConfig.refreshAccessToken(this.tokens.refreshToken);
      this.setTokens(newTokens);
    }
  }

  // ==========================================================================
  // Profile Operations
  // ==========================================================================

  /**
   * Get user profile
   */
  async getProfile(): Promise<GmailUserProfile> {
    await this.ensureValidToken();
    
    const response = await this.gmail.users.getProfile({
      userId: 'me',
    });

    return {
      emailAddress: response.data.emailAddress || '',
      messagesTotal: response.data.messagesTotal || 0,
      threadsTotal: response.data.threadsTotal || 0,
      historyId: response.data.historyId || '',
    };
  }

  // ==========================================================================
  // Message Operations
  // ==========================================================================

  /**
   * List messages
   */
  async listMessages(options?: GmailListOptions): Promise<GmailSearchResult> {
    await this.ensureValidToken();

    const response = await this.gmail.users.messages.list({
      userId: 'me',
      maxResults: options?.maxResults || 100,
      pageToken: options?.pageToken,
      q: options?.q,
      labelIds: options?.labelIds,
      includeSpamTrash: options?.includeSpamTrash,
    });

    return {
      messages: (response.data.messages ?? []).map(m => ({ id: m.id!, threadId: m.threadId! })),
      nextPageToken: response.data.nextPageToken || undefined,
      resultSizeEstimate: response.data.resultSizeEstimate || 0,
    };
  }

  /**
   * Get a single message
   */
  async getMessage(messageId: string, options?: GmailGetOptions): Promise<GmailMessage> {
    await this.ensureValidToken();

    const response = await this.gmail.users.messages.get({
      userId: 'me',
      id: messageId,
      format: options?.format || 'full',
      metadataHeaders: options?.metadataHeaders,
    });

    return response.data as GmailMessage;
  }

  /**
   * Get multiple messages
   */
  async getMessages(messageIds: string[], options?: GmailGetOptions): Promise<GmailMessage[]> {
    const messages = await Promise.all(
      messageIds.map(id => this.getMessage(id, options))
    );
    return messages;
  }

  /**
   * Send a message
   */
  async sendMessage(options: GmailSendOptions): Promise<GmailMessage> {
    await this.ensureValidToken();

    const raw = await this.createMessageRaw(options);

    const response = await this.gmail.users.messages.send({
      userId: 'me',
      requestBody: {
        raw,
      },
    });

    return response.data as GmailMessage;
  }

  /**
   * Create draft
   */
  async createDraft(options: GmailSendOptions): Promise<{ id: string; message: GmailMessage }> {
    await this.ensureValidToken();

    const raw = await this.createMessageRaw(options);

    const response = await this.gmail.users.drafts.create({
      userId: 'me',
      requestBody: {
        message: {
          raw,
        },
      },
    });

    return {
      id: response.data.id || '',
      message: response.data.message as GmailMessage,
    };
  }

  /**
   * Delete a message
   */
  async deleteMessage(messageId: string): Promise<void> {
    await this.ensureValidToken();

    await this.gmail.users.messages.delete({
      userId: 'me',
      id: messageId,
    });
  }

  /**
   * Trash a message
   */
  async trashMessage(messageId: string): Promise<GmailMessage> {
    await this.ensureValidToken();

    const response = await this.gmail.users.messages.trash({
      userId: 'me',
      id: messageId,
    });

    return response.data as GmailMessage;
  }

  /**
   * Untrash a message
   */
  async untrashMessage(messageId: string): Promise<GmailMessage> {
    await this.ensureValidToken();

    const response = await this.gmail.users.messages.untrash({
      userId: 'me',
      id: messageId,
    });

    return response.data as GmailMessage;
  }

  /**
   * Modify message labels
   */
  async modifyMessageLabels(
    messageId: string,
    options: {
      addLabelIds?: string[];
      removeLabelIds?: string[];
    }
  ): Promise<GmailMessage> {
    await this.ensureValidToken();

    const response = await this.gmail.users.messages.modify({
      userId: 'me',
      id: messageId,
      requestBody: {
        addLabelIds: options.addLabelIds,
        removeLabelIds: options.removeLabelIds,
      },
    });

    return response.data as GmailMessage;
  }

  /**
   * Mark message as read
   */
  async markAsRead(messageId: string): Promise<GmailMessage> {
    return this.modifyMessageLabels(messageId, {
      removeLabelIds: ['UNREAD'],
    });
  }

  /**
   * Mark message as unread
   */
  async markAsUnread(messageId: string): Promise<GmailMessage> {
    return this.modifyMessageLabels(messageId, {
      addLabelIds: ['UNREAD'],
    });
  }

  /**
   * Star a message
   */
  async starMessage(messageId: string): Promise<GmailMessage> {
    return this.modifyMessageLabels(messageId, {
      addLabelIds: ['STARRED'],
    });
  }

  /**
   * Unstar a message
   */
  async unstarMessage(messageId: string): Promise<GmailMessage> {
    return this.modifyMessageLabels(messageId, {
      removeLabelIds: ['STARRED'],
    });
  }

  // ==========================================================================
  // Thread Operations
  // ==========================================================================

  /**
   * List threads
   */
  async listThreads(options?: GmailListOptions): Promise<{
    threads: GmailThread[];
    nextPageToken?: string;
    resultSizeEstimate: number;
  }> {
    await this.ensureValidToken();

    const response = await this.gmail.users.threads.list({
      userId: 'me',
      maxResults: options?.maxResults || 100,
      pageToken: options?.pageToken,
      q: options?.q,
      labelIds: options?.labelIds,
      includeSpamTrash: options?.includeSpamTrash,
    });

    return {
      threads: (response.data.threads || []) as GmailThread[],
      nextPageToken: response.data.nextPageToken || undefined,
      resultSizeEstimate: response.data.resultSizeEstimate || 0,
    };
  }

  /**
   * Get a thread
   */
  async getThread(threadId: string, options?: GmailGetOptions): Promise<GmailThread> {
    await this.ensureValidToken();

    const response = await this.gmail.users.threads.get({
      userId: 'me',
      id: threadId,
      format: options?.format || 'full',
      metadataHeaders: options?.metadataHeaders,
    });

    return response.data as GmailThread;
  }

  /**
   * Delete a thread
   */
  async deleteThread(threadId: string): Promise<void> {
    await this.ensureValidToken();

    await this.gmail.users.threads.delete({
      userId: 'me',
      id: threadId,
    });
  }

  /**
   * Modify thread labels
   */
  async modifyThreadLabels(
    threadId: string,
    options: {
      addLabelIds?: string[];
      removeLabelIds?: string[];
    }
  ): Promise<GmailThread> {
    await this.ensureValidToken();

    const response = await this.gmail.users.threads.modify({
      userId: 'me',
      id: threadId,
      requestBody: {
        addLabelIds: options.addLabelIds,
        removeLabelIds: options.removeLabelIds,
      },
    });

    return response.data as GmailThread;
  }

  // ==========================================================================
  // Label Operations
  // ==========================================================================

  /**
   * List labels
   */
  async listLabels(): Promise<GmailLabel[]> {
    await this.ensureValidToken();

    const response = await this.gmail.users.labels.list({
      userId: 'me',
    });

    return (response.data.labels || []) as GmailLabel[];
  }

  /**
   * Get a label
   */
  async getLabel(labelId: string): Promise<GmailLabel> {
    await this.ensureValidToken();

    const response = await this.gmail.users.labels.get({
      userId: 'me',
      id: labelId,
    });

    return response.data as GmailLabel;
  }

  /**
   * Create a label
   */
  async createLabel(options: {
    name: string;
    messageListVisibility?: 'show' | 'hide';
    labelListVisibility?: 'labelShow' | 'labelHide';
    color?: {
      textColor: string;
      backgroundColor: string;
    };
  }): Promise<GmailLabel> {
    await this.ensureValidToken();

    const response = await this.gmail.users.labels.create({
      userId: 'me',
      requestBody: {
        name: options.name,
        messageListVisibility: options.messageListVisibility,
        labelListVisibility: options.labelListVisibility,
        color: options.color,
      },
    });

    return response.data as GmailLabel;
  }

  /**
   * Update a label
   */
  async updateLabel(
    labelId: string,
    options: {
      name?: string;
      messageListVisibility?: 'show' | 'hide';
      labelListVisibility?: 'labelShow' | 'labelHide';
      color?: {
        textColor: string;
        backgroundColor: string;
      };
    }
  ): Promise<GmailLabel> {
    await this.ensureValidToken();

    const response = await this.gmail.users.labels.update({
      userId: 'me',
      id: labelId,
      requestBody: options,
    });

    return response.data as GmailLabel;
  }

  /**
   * Delete a label
   */
  async deleteLabel(labelId: string): Promise<void> {
    await this.ensureValidToken();

    await this.gmail.users.labels.delete({
      userId: 'me',
      id: labelId,
    });
  }

  // ==========================================================================
  // History Operations
  // ==========================================================================

  /**
   * Get history
   */
  async getHistory(options: {
    startHistoryId: string;
    maxResults?: number;
    pageToken?: string;
    labelId?: string;
  }): Promise<{
    history: GmailHistory[];
    nextPageToken?: string;
    historyId: string;
  }> {
    await this.ensureValidToken();

    const response = await this.gmail.users.history.list({
      userId: 'me',
      startHistoryId: options.startHistoryId,
      maxResults: options.maxResults,
      pageToken: options.pageToken,
      labelId: options.labelId,
    });

    return {
      history: (response.data.history || []) as GmailHistory[],
      nextPageToken: response.data.nextPageToken || undefined,
      historyId: response.data.historyId || '',
    };
  }

  // ==========================================================================
  // Watch Operations (Push Notifications)
  // ==========================================================================

  /**
   * Setup watch for push notifications
   */
  async watch(options: GmailWatchOptions): Promise<GmailWatchResponse> {
    await this.ensureValidToken();

    const response = await this.gmail.users.watch({
      userId: 'me',
      requestBody: {
        topicName: options.topicName,
        labelIds: options.labelIds,
        labelFilterAction: options.labelFilterAction,
      },
    });

    return {
      historyId: response.data.historyId || '',
      expiration: response.data.expiration || '',
    };
  }

  /**
   * Stop watch
   */
  async stopWatch(): Promise<void> {
    await this.ensureValidToken();

    await this.gmail.users.stop({
      userId: 'me',
    });
  }

  // ==========================================================================
  // Attachment Operations
  // ==========================================================================

  /**
   * Get attachment
   */
  async getAttachment(messageId: string, attachmentId: string): Promise<{
    data: string;
    size: number;
  }> {
    await this.ensureValidToken();

    const response = await this.gmail.users.messages.attachments.get({
      userId: 'me',
      messageId,
      id: attachmentId,
    });

    return {
      data: response.data.data || '',
      size: response.data.size || 0,
    };
  }

  // ==========================================================================
  // Helper Methods
  // ==========================================================================

  /**
   * Create raw message for sending
   */
  private async createMessageRaw(options: GmailSendOptions): Promise<string> {
    const lines: string[] = [];

    // Headers
    lines.push(`To: ${options.to.join(', ')}`);
    
    if (options.cc && options.cc.length > 0) {
      lines.push(`Cc: ${options.cc.join(', ')}`);
    }
    
    if (options.bcc && options.bcc.length > 0) {
      lines.push(`Bcc: ${options.bcc.join(', ')}`);
    }
    
    lines.push(`Subject: ${this.encodeSubject(options.subject)}`);
    
    if (options.replyTo) {
      lines.push(`Reply-To: ${options.replyTo}`);
    }
    
    if (options.inReplyTo) {
      lines.push(`In-Reply-To: ${options.inReplyTo}`);
    }
    
    if (options.references && options.references.length > 0) {
      lines.push(`References: ${options.references.join(' ')}`);
    }

    // Handle attachments
    if (options.attachments && options.attachments.length > 0) {
      const boundary = `boundary_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      lines.push(`Content-Type: multipart/mixed; boundary="${boundary}"`);
      lines.push('MIME-Version: 1.0');
      lines.push('');
      
      // Body part
      lines.push(`--${boundary}`);
      lines.push(`Content-Type: ${options.isHtml ? 'text/html' : 'text/plain'}; charset="UTF-8"`);
      lines.push('Content-Transfer-Encoding: quoted-printable');
      lines.push('');
      lines.push(options.body);
      lines.push('');

      // Attachment parts
      for (const attachment of options.attachments) {
        const content = typeof attachment.content === 'string' 
          ? attachment.content 
          : attachment.content.toString('base64');
        
        lines.push(`--${boundary}`);
        lines.push(`Content-Type: ${attachment.mimeType}; name="${attachment.filename}"`);
        lines.push('Content-Transfer-Encoding: base64');
        lines.push(`Content-Disposition: attachment; filename="${attachment.filename}"`);
        lines.push('');
        lines.push(content);
        lines.push('');
      }
      
      lines.push(`--${boundary}--`);
    } else {
      lines.push(`Content-Type: ${options.isHtml ? 'text/html' : 'text/plain'}; charset="UTF-8"`);
      lines.push('MIME-Version: 1.0');
      lines.push('Content-Transfer-Encoding: quoted-printable');
      lines.push('');
      lines.push(options.body);
    }

    const message = lines.join('\r\n');
    return Buffer.from(message).toString('base64url');
  }

  /**
   * Encode subject line
   */
  private encodeSubject(subject: string): string {
    // Check if subject contains non-ASCII characters
    if (/^[\x00-\x7F]*$/.test(subject)) {
      return subject;
    }
    return `=?UTF-8?B?${Buffer.from(subject).toString('base64')}?=`;
  }

  /**
   * Parse email address from header
   */
  static parseEmailAddress(header: string): { name?: string; email: string } {
    const match = header.match(/(?:"?([^"]*)"?\s)?(?:<)?([^>]+@[^>]+)(?:>)?/);
    if (match) {
      return {
        name: match[1]?.trim(),
        email: match[2].trim(),
      };
    }
    return { email: header.trim() };
  }

  /**
   * Get header value from message
   */
  static getHeader(message: GmailMessage, name: string): string | undefined {
    return message.payload.headers?.find(h => h.name.toLowerCase() === name.toLowerCase())?.value;
  }

  /**
   * Decode message body
   */
  static decodeBody(body: string): string {
    return Buffer.from(body, 'base64').toString('utf-8');
  }
}

/**
 * Create Gmail client instance
 */
export function createGmailClient(config: GmailClientConfig): GmailClient {
  return new GmailClient(config);
}