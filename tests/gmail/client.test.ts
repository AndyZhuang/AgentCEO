// Gmail Client Tests

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { GmailClient, createGmailClient } from '@/lib/integrations/gmail';
import type { GmailClientConfig, GmailTokens, GmailMessage } from '@/lib/integrations/gmail';

// Mock the googleapis module
vi.mock('googleapis', () => ({
  google: {
    auth: {
      OAuth2: vi.fn().mockImplementation(() => ({
        generateAuthUrl: vi.fn(),
        getToken: vi.fn(),
        setCredentials: vi.fn(),
        refreshAccessToken: vi.fn(),
      })),
    },
    gmail: vi.fn().mockReturnValue({
      users: {
        getProfile: vi.fn(),
        messages: {
          list: vi.fn(),
          get: vi.fn(),
          send: vi.fn(),
          delete: vi.fn(),
          trash: vi.fn(),
          untrash: vi.fn(),
          modify: vi.fn(),
          attachments: {
            get: vi.fn(),
          },
        },
        threads: {
          list: vi.fn(),
          get: vi.fn(),
          delete: vi.fn(),
          modify: vi.fn(),
        },
        labels: {
          list: vi.fn(),
          get: vi.fn(),
          create: vi.fn(),
          update: vi.fn(),
          delete: vi.fn(),
        },
        history: {
          list: vi.fn(),
        },
        watch: vi.fn(),
        stop: vi.fn(),
      },
    }),
  },
}));

describe('GmailClient', () => {
  let client: GmailClient;
  let mockConfig: GmailClientConfig;

  beforeEach(() => {
    mockConfig = {
      credentials: {
        clientId: 'test-client-id',
        clientSecret: 'test-client-secret',
        redirectUri: 'http://localhost:3000/callback',
      },
      tokens: {
        accessToken: 'test-access-token',
        refreshToken: 'test-refresh-token',
        expiryDate: Date.now() + 3600000,
        scope: 'https://www.googleapis.com/auth/gmail.readonly',
        tokenType: 'Bearer',
      },
    };

    client = createGmailClient(mockConfig);
  });

  describe('constructor', () => {
    it('should create client instance', () => {
      expect(client).toBeInstanceOf(GmailClient);
    });

    it('should store tokens', () => {
      const tokens = client.getTokens();
      expect(tokens).toEqual(mockConfig.tokens);
    });
  });

  describe('setTokens', () => {
    it('should update tokens', () => {
      const newTokens: GmailTokens = {
        accessToken: 'new-access-token',
        refreshToken: 'new-refresh-token',
        expiryDate: Date.now() + 7200000,
        scope: 'https://www.googleapis.com/auth/gmail.send',
        tokenType: 'Bearer',
      };

      client.setTokens(newTokens);
      const tokens = client.getTokens();

      expect(tokens).toEqual(newTokens);
    });
  });

  describe('getProfile', () => {
    it('should return user profile', async () => {
      const mockProfile = {
        data: {
          emailAddress: 'test@gmail.com',
          messagesTotal: 100,
          threadsTotal: 50,
          historyId: '12345',
        },
      };

      // Mock the gmail.users.getProfile method
      const gmail = (client as any).gmail;
      gmail.users.getProfile.mockResolvedValue(mockProfile);

      const profile = await client.getProfile();

      expect(profile.emailAddress).toBe('test@gmail.com');
      expect(profile.messagesTotal).toBe(100);
      expect(profile.threadsTotal).toBe(50);
    });
  });

  describe('listMessages', () => {
    it('should list messages', async () => {
      const mockResponse = {
        data: {
          messages: [
            { id: 'msg1', threadId: 'thread1' },
            { id: 'msg2', threadId: 'thread2' },
          ],
          nextPageToken: 'next-token',
          resultSizeEstimate: 100,
        },
      };

      const gmail = (client as any).gmail;
      gmail.users.messages.list.mockResolvedValue(mockResponse);

      const result = await client.listMessages({ maxResults: 10 });

      expect(result.messages).toHaveLength(2);
      expect(result.nextPageToken).toBe('next-token');
      expect(result.resultSizeEstimate).toBe(100);
    });

    it('should pass query parameters', async () => {
      const gmail = (client as any).gmail;
      gmail.users.messages.list.mockResolvedValue({ data: {} });

      await client.listMessages({
        maxResults: 50,
        q: 'from:test@example.com',
        labelIds: ['INBOX'],
      });

      expect(gmail.users.messages.list).toHaveBeenCalledWith(
        expect.objectContaining({
          maxResults: 50,
          q: 'from:test@example.com',
          labelIds: ['INBOX'],
        })
      );
    });
  });

  describe('getMessage', () => {
    it('should get a single message', async () => {
      const mockMessage: GmailMessage = {
        id: 'msg1',
        threadId: 'thread1',
        snippet: 'Test message',
        historyId: '123',
        internalDate: Date.now().toString(),
        payload: {
          headers: [
            { name: 'Subject', value: 'Test Subject' },
            { name: 'From', value: 'sender@example.com' },
          ],
        },
        sizeEstimate: 1000,
      };

      const gmail = (client as any).gmail;
      gmail.users.messages.get.mockResolvedValue({ data: mockMessage });

      const message = await client.getMessage('msg1');

      expect(message.id).toBe('msg1');
      expect(message.snippet).toBe('Test message');
    });
  });

  describe('sendMessage', () => {
    it('should send a message', async () => {
      const mockResponse = {
        data: {
          id: 'sent-msg-1',
          threadId: 'thread-1',
        },
      };

      const gmail = (client as any).gmail;
      gmail.users.messages.send.mockResolvedValue(mockResponse);

      const result = await client.sendMessage({
        to: ['recipient@example.com'],
        subject: 'Test Subject',
        body: 'Test body',
      });

      expect(result.id).toBe('sent-msg-1');
    });
  });

  describe('deleteMessage', () => {
    it('should delete a message', async () => {
      const gmail = (client as any).gmail;
      gmail.users.messages.delete.mockResolvedValue({});

      await expect(client.deleteMessage('msg1')).resolves.not.toThrow();
    });
  });

  describe('modifyMessageLabels', () => {
    it('should modify message labels', async () => {
      const mockResponse = {
        data: {
          id: 'msg1',
          labelIds: ['INBOX', 'STARRED'],
        },
      };

      const gmail = (client as any).gmail;
      gmail.users.messages.modify.mockResolvedValue(mockResponse);

      const result = await client.modifyMessageLabels('msg1', {
        addLabelIds: ['STARRED'],
        removeLabelIds: ['UNREAD'],
      });

      expect(result.id).toBe('msg1');
    });
  });

  describe('markAsRead', () => {
    it('should mark message as read', async () => {
      const gmail = (client as any).gmail;
      gmail.users.messages.modify.mockResolvedValue({ data: { id: 'msg1' } });

      await client.markAsRead('msg1');

      expect(gmail.users.messages.modify).toHaveBeenCalledWith(
        expect.objectContaining({
          requestBody: {
            removeLabelIds: ['UNREAD'],
          },
        })
      );
    });
  });

  describe('listLabels', () => {
    it('should list labels', async () => {
      const mockResponse = {
        data: {
          labels: [
            { id: 'INBOX', name: 'INBOX', type: 'system' },
            { id: 'STARRED', name: 'STARRED', type: 'system' },
          ],
        },
      };

      const gmail = (client as any).gmail;
      gmail.users.labels.list.mockResolvedValue(mockResponse);

      const labels = await client.listLabels();

      expect(labels).toHaveLength(2);
      expect(labels[0].name).toBe('INBOX');
    });
  });

  describe('createLabel', () => {
    it('should create a label', async () => {
      const mockResponse = {
        data: {
          id: 'Label_1',
          name: 'Custom Label',
          type: 'user',
        },
      };

      const gmail = (client as any).gmail;
      gmail.users.labels.create.mockResolvedValue(mockResponse);

      const label = await client.createLabel({
        name: 'Custom Label',
      });

      expect(label.name).toBe('Custom Label');
      expect(label.type).toBe('user');
    });
  });

  describe('static methods', () => {
    describe('parseEmailAddress', () => {
      it('should parse email with name', () => {
        const result = GmailClient.parseEmailAddress('John Doe <john@example.com>');
        
        expect(result.name).toBe('John Doe');
        expect(result.email).toBe('john@example.com');
      });

      it('should parse email without name', () => {
        const result = GmailClient.parseEmailAddress('john@example.com');
        
        expect(result.name).toBeUndefined();
        expect(result.email).toBe('john@example.com');
      });
    });

    describe('getHeader', () => {
      it('should get header value', () => {
        const message: GmailMessage = {
          id: 'msg1',
          threadId: 'thread1',
          snippet: '',
          historyId: '',
          internalDate: '',
          payload: {
            headers: [
              { name: 'Subject', value: 'Test Subject' },
              { name: 'From', value: 'sender@example.com' },
            ],
          },
          sizeEstimate: 0,
        };

        const subject = GmailClient.getHeader(message, 'Subject');
        expect(subject).toBe('Test Subject');
      });

      it('should return undefined for missing header', () => {
        const message: GmailMessage = {
          id: 'msg1',
          threadId: 'thread1',
          snippet: '',
          historyId: '',
          internalDate: '',
          payload: {
            headers: [],
          },
          sizeEstimate: 0,
        };

        const subject = GmailClient.getHeader(message, 'Subject');
        expect(subject).toBeUndefined();
      });
    });

    describe('decodeBody', () => {
      it('should decode base64 body', () => {
        const encoded = Buffer.from('Hello World').toString('base64');
        const decoded = GmailClient.decodeBody(encoded);
        
        expect(decoded).toBe('Hello World');
      });
    });
  });
});

describe('createGmailClient', () => {
  it('should create GmailClient instance', () => {
    const config: GmailClientConfig = {
      credentials: {
        clientId: 'test',
        clientSecret: 'test',
        redirectUri: 'http://localhost:3000/callback',
      },
    };

    const client = createGmailClient(config);
    expect(client).toBeInstanceOf(GmailClient);
  });
});