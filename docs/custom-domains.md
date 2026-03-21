# Custom Domain Configuration

## Overview

AgentCEO supports custom domains for tenant websites. This document describes how to configure custom domains.

## Prerequisites

- Pro or Enterprise subscription
- Domain ownership
- DNS management access

## Configuration Steps

### 1. Add Domain in Dashboard

Navigate to `/dashboard/settings/domain` and enter your custom domain.

### 2. Configure DNS Records

Add the following DNS records to your domain:

#### For Subdomains (e.g., `www.yoursite.com`)

| Type | Name | Value |
|------|------|-------|
| CNAME | www | cname.vercel-dns.com |

#### For Apex Domains (e.g., `yoursite.com`)

| Type | Name | Value |
|------|------|-------|
| A | @ | 76.76.21.21 |

### 3. Verify Domain

After DNS propagation (can take up to 48 hours), click "Verify" in the dashboard.

### 4. SSL Certificate

Vercel automatically provisions SSL certificates via Let's Encrypt. This typically completes within minutes of verification.

## API Endpoints

### Add Domain
```http
POST /api/domains
Content-Type: application/json

{
  "domain": "example.com"
}
```

### Verify Domain
```http
POST /api/domains/{domain}/verify
```

### Remove Domain
```http
DELETE /api/domains/{domain}
```

## Vercel API Integration

Custom domains are managed through Vercel's API:

```typescript
// Add domain to Vercel project
await vercelDomains.addDomain({
  name: 'example.com',
  projectId: process.env.VERCEL_PROJECT_ID,
});

// Verify domain
await vercelDomains.verifyDomain({
  name: 'example.com',
});
```

## Troubleshooting

### DNS Not Propagating
Check propagation status at [dnschecker.org](https://dnschecker.org)

### SSL Certificate Pending
Wait up to 10 minutes after verification. If still pending, contact support.

### Domain Already in Use
Remove the domain from other Vercel projects before adding to AgentCEO.

## Limitations

- Free tier: Not available
- Basic tier: 1 custom domain
- Pro tier: 5 custom domains
- Enterprise tier: Unlimited custom domains

## Support

For domain-related issues, contact support@agentceo.dev
