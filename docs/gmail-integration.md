# Gmail Integration

This document provides comprehensive documentation for the Gmail API integration in AgentCEO.

## Overview

The Gmail integration allows users to connect their Gmail accounts and perform various email operations through the AgentCEO platform. This integration uses OAuth 2.0 for secure authentication and the Gmail API for email operations.

## Features

- **OAuth 2.0 Authentication**: Secure authentication flow with Google
- **Email Operations**: List, read, send, and delete emails
- **Thread Management**: Access and manage email threads
- **Label Management**: Create, update, and delete labels
- **Profile Access**: Get user's Gmail profile information
- **Token Management**: Automatic token refresh and secure storage

## Setup

### 1. Google Cloud Console Setup

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the Gmail API:
   - Navigate to "APIs & Services" > "Library"
   - Search for "Gmail API"
   - Click "Enable"

4. Create OAuth 2.0 credentials:
   - Navigate to "APIs & Services" > "Credentials"
   - Click "Create Credentials" > "OAuth client ID"
   - Select "Web application"
   - Add authorized redirect URIs:
     - Development: `http://localhost:3000/api/gmail/oauth/callback`
     - Production: `https://your-domain.com/api/gmail/oauth/callback`
   - Copy the Client ID and Client Secret

5. Configure OAuth consent screen:
   - Navigate to "APIs & Services" > "OAuth consent screen"
   - Configure the consent screen with your app details
   - Add the required scopes:
     - `https://www.googleapis.com/auth/gmail.readonly`
     - `https://www.googleapis.com/auth/gmail.send`
     - `https://www.googleapis.com/auth/gmail.compose`
     - `https://www.googleapis.com/auth/gmail.modify`
     - `https://www.googleapis.com/auth/gmail.labels`

### 2. Environment Variables

Add the following environment variables to your `.env` file:

```env
# Google OAuth
GOOGLE_CLIENT_ID="your-client-id.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="your-client-secret"
GOOGLE_REDIRECT_URI="http://localhost:3000/api/gmail/oauth/callback"
```

### 3. Database Migration

Run the Prisma migration to create the `GmailToken` table:

```bash
npx prisma migrate dev --name add_gmail_tokens
```

## API Endpoints

### OAuth Endpoints

#### Initiate OAuth Flow
```
GET /api/gmail/oauth
```

Initiates the Gmail OAuth flow. Returns a URL to redirect the user to Google's consent screen.

**Response:**
```json
{
  "url": "https://accounts.google.com/o/oauth2/v2/auth?...",
  "message": "Redirect user to the provided URL to authorize Gmail access"
}
```

#### OAuth Callback
```
GET /api/gmail/oauth/callback?code=...&state=...
```

Handles the OAuth callback from Google. Exchanges the authorization code for tokens and stores them securely.

**Query Parameters:**
- `code`: Authorization code from Google
- `state`: CSRF protection state parameter

**Response:** Redirects to dashboard with success/error message

#### Disconnect Gmail
```
DELETE /api/gmail/disconnect
```

Disconnects the Gmail integration by revoking tokens and removing them from the database.

**Response:**
```json
{
  "success": true,
  "message": "Gmail integration disconnected successfully"
}
```

### Status Endpoint

#### Check Connection Status
```
GET /api/gmail/status
```

Returns the current Gmail connection status for the authenticated user.

**Response:**
```json
{
  "configured": true,
  "connected": true,
  "tokenExpired": false,
  "scope": "https://www.googleapis.com/auth/gmail.readonly ...",
  "connectedAt": "2024-01-15T10:30:00.000Z",
  "message": "Gmail is connected and ready to use."
}
```

### Profile Endpoint

#### Get Gmail Profile
```
GET /api/gmail/profile
```

Returns the user's Gmail profile information.

**Response:**
```json
{
  "emailAddress": "user@gmail.com",
  "messagesTotal": 1234,
  "threadsTotal": 567,
  "historyId": "123456"
}
```

### Message Endpoints

#### List Messages
```
GET /api/gmail/messages
```

Lists messages in the user's mailbox.

**Query Parameters:**
- `maxResults` (optional): Maximum number of messages to return (default: 20)
- `pageToken` (optional): Token for pagination
- `q` (optional): Search query
- `labelIds` (optional): Comma-separated list of label IDs to filter by

**Response:**
```json
{
  "messages": [
    { "id": "msg123", "threadId": "thread123" },
    { "id": "msg456", "threadId": "thread456" }
  ],
  "nextPageToken": "next_token_here",
  "resultSizeEstimate": 100
}
```

#### Get Message
```
GET /api/gmail/messages/[messageId]
```

Gets a single message by ID.

**Query Parameters:**
- `format` (optional): Format of the message (minimal, full, raw, metadata) - default: full

**Response:**
```json
{
  "id": "msg123",
  "threadId": "thread123",
  "labelIds": ["INBOX", "UNREAD"],
  "snippet": "This is the message snippet...",
  "payload": {
    "headers": [
      { "name": "Subject", "value": "Hello World" },
      { "name": "From", "value": "sender@example.com" }
    ],
    "body": { "data": "base64-encoded-content" }
  }
}
```

#### Send Message
```
POST /api/gmail/messages
```

Sends a new email message.

**Request Body:**
```json
{
  "to": ["recipient@example.com"],
  "cc": ["cc@example.com"],
  "bcc": ["bcc@example.com"],
  "subject": "Hello World",
  "body": "This is the email body",
  "isHtml": false,
  "replyTo": "reply-to@example.com",
  "inReplyTo": "message-id-to-reply-to",
  "references": ["previous-message-id"]
}
```

**Response:**
```json
{
  "success": true,
  "message": {
    "id": "msg789",
    "threadId": "thread789"
  }
}
```

#### Delete Message
```
DELETE /api/gmail/messages/[messageId]
```

Permanently deletes a message.

**Response:**
```json
{
  "success": true,
  "message": "Message deleted successfully"
}
```

## Usage Examples

### Connecting Gmail

```typescript
// Frontend: Redirect user to OAuth URL
const connectGmail = async () => {
  const response = await fetch('/api/gmail/oauth');
  const { url } = await response.json();
  window.location.href = url;
};
```

### Checking Connection Status

```typescript
const checkGmailStatus = async () => {
  const response = await fetch('/api/gmail/status');
  const status = await response.json();
  
  if (status.connected) {
    console.log('Gmail is connected!');
  } else {
    console.log('Please connect Gmail');
  }
};
```

### Listing Messages

```typescript
const listMessages = async (query?: string) => {
  const url = query 
    ? `/api/gmail/messages?q=${encodeURIComponent(query)}`
    : '/api/gmail/messages';
  
  const response = await fetch(url);
  const data = await response.json();
  
  return data.messages;
};
```

### Sending an Email

```typescript
const sendEmail = async (to: string[], subject: string, body: string) => {
  const response = await fetch('/api/gmail/messages', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      to,
      subject,
      body,
      isHtml: false,
    }),
  });
  
  const result = await response.json();
  return result;
};
```

## Security Considerations

1. **Token Storage**: Tokens are stored securely in the database with encryption at rest
2. **CSRF Protection**: OAuth state parameter prevents CSRF attacks
3. **Token Expiration**: Access tokens are automatically refreshed when expired
4. **Scope Limitation**: Only request the minimum required scopes
5. **User Consent**: Users must explicitly grant permission through Google's consent screen

## Error Handling

The API returns appropriate HTTP status codes:

- `200`: Success
- `400`: Bad request (missing parameters, invalid input)
- `401`: Unauthorized (user not authenticated)
- `404`: Not found (Gmail not connected, message not found)
- `500`: Internal server error

Error responses include a descriptive error message:

```json
{
  "error": "Gmail not connected. Please connect your Gmail account first."
}
```

## Rate Limits

The Gmail API has the following rate limits:
- 1 billion queries per day
- 25 queries per second per user

The client automatically handles rate limiting with exponential backoff.

## Troubleshooting

### Common Issues

1. **"Gmail integration is not configured"**
   - Ensure `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are set in `.env`

2. **"Redirect URI mismatch"**
   - Verify the redirect URI in Google Cloud Console matches your application URL

3. **"Token expired"**
   - Tokens are automatically refreshed, but if refresh fails, user needs to reconnect

4. **"Insufficient permissions"**
   - User may have denied some scopes during OAuth consent

### Debug Mode

Enable debug logging by setting:

```env
DEBUG=gmail:*
```

## Architecture

```
lib/integrations/gmail/
├── types.ts          # TypeScript types and interfaces
├── config.ts         # OAuth configuration and token management
├── client.ts         # Gmail API client implementation
└── index.ts          # Main exports

app/api/gmail/
├── oauth/
│   ├── route.ts      # OAuth initiation
│   └── callback/
│       └── route.ts  # OAuth callback handler
├── disconnect/
│   └── route.ts      # Disconnect Gmail
├── status/
│   └── route.ts      # Connection status
├── profile/
│   └── route.ts      # User profile
└── messages/
    ├── route.ts      # List and send messages
    └── [messageId]/
        └── route.ts  # Get and delete messages
```

## Contributing

When contributing to the Gmail integration:

1. Follow the existing code style
2. Add appropriate error handling
3. Update documentation for new features
4. Write tests for new functionality
5. Ensure backward compatibility

## License

This integration is part of AgentCEO and is licensed under the same license as the main project.