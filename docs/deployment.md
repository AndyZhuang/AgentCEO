# Production Deployment Guide

This guide covers deploying AgentCEO to Vercel with production-ready configuration.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Variables](#environment-variables)
3. [Database Setup](#database-setup)
4. [Vercel Project Setup](#vercel-project-setup)
5. [Deployment Steps](#deployment-steps)
6. [Post-Deployment Verification](#post-deployment-verification)
7. [Monitoring Setup](#monitoring-setup)
8. [Troubleshooting](#troubleshooting)

---

## Prerequisites

Before deploying, ensure you have:

- [ ] Vercel account (Pro recommended for production)
- [ ] PostgreSQL database (Vercel Postgres, Supabase, Neon, or external)
- [ ] OpenAI API key with sufficient credits
- [ ] Stripe account (live mode for production)
- [ ] Domain name configured (optional but recommended)
- [ ] Redis instance (optional, for distributed caching)

---

## Environment Variables

### Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@host:5432/db?schema=public` |
| `NEXTAUTH_SECRET` | Secret for JWT signing (32+ chars) | Generate: `openssl rand -base64 32` |
| `NEXTAUTH_URL` | Production URL | `https://agentceo.com` |
| `OPENAI_API_KEY` | OpenAI API key | `sk-...` |
| `STRIPE_SECRET_KEY` | Stripe live secret key | `sk_live_...` |
| `STRIPE_WEBHOOK_SECRET` | Stripe webhook signing secret | `whsec_...` |
| `STRIPE_PRICE_ID` | Stripe price ID for subscription | `price_...` |
| `VERCEL_TOKEN` | Vercel API token for deployments | Generate in Vercel settings |
| `MAIN_DOMAIN` | Primary domain | `agentceo.com` |

### Optional Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `REDIS_URL` | Redis connection string | Falls back to memory cache |
| `VERCEL_TEAM_ID` | Vercel team ID | Personal account |
| `OPENAI_DEFAULT_MODEL` | Default AI model | `gpt-4o-mini` |
| `OPENAI_MAX_INPUT_TOKENS` | Max input tokens per request | `100000` |
| `OPENAI_MAX_OUTPUT_TOKENS` | Max output tokens per request | `16000` |

### Setting Environment Variables in Vercel

1. Go to **Project Settings** > **Environment Variables**
2. Add each variable for **Production**, **Preview**, and **Development** environments
3. Use different values for each environment (e.g., test Stripe keys for preview)

### Security Best Practices

- **Never commit `.env` files** to version control
- Use **Vercel's encrypted environment variables** for secrets
- Rotate secrets periodically (especially `NEXTAUTH_SECRET`)
- Use separate Stripe keys for test/production environments
- Restrict API key permissions to minimum required scope

---

## Database Setup

### Option 1: Vercel Postgres (Recommended)

```bash
# Create Vercel Postgres storage
vercel postgres create agentceo-db

# Link to your project
vercel postgres link agentceo-db

# Pull environment variables
vercel env pull .env.local
```

### Option 2: External PostgreSQL (Supabase, Neon, Railway)

1. Create a PostgreSQL database on your preferred provider
2. Copy the connection string to `DATABASE_URL`
3. Ensure the database allows connections from Vercel's IP ranges (or use connection pooling)

### Database Migrations

Run Prisma migrations before first deployment:

```bash
# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate deploy

# (Optional) Seed initial data
npx prisma db seed
```

### Connection Pooling

For serverless environments, use connection pooling:

```
# Example with Supabase/Neon
DATABASE_URL="postgresql://user:pass@host:5432/db?pgbouncer=true&schema=public"
```

---

## Vercel Project Setup

### 1. Create Project

```bash
# Install Vercel CLI
npm i -g vercel

# Link project
vercel link

# Follow prompts to select/create project
```

### 2. Configure Project Settings

In Vercel Dashboard:

1. **Framework Preset**: Next.js (auto-detected)
2. **Root Directory**: `./` (default)
3. **Build Command**: `npm run build` (default)
4. **Output Directory**: `.next` (default)
5. **Install Command**: `npm install` (default)

### 3. Domain Configuration

For multi-tenant subdomain routing:

1. Add your main domain in **Settings** > **Domains**
2. Add a wildcard domain: `*.agentceo.com`
3. Configure DNS:
   - A record: `@` → Vercel IP
   - CNAME: `www` → `cname.vercel-dns.com`
   - CNAME: `*` → `cname.vercel-dns.com`

### 4. Build Settings

The project uses Next.js 16 with the following optimizations:

- **React Strict Mode**: Enabled
- **Image Optimization**: AVIF/WebP with aggressive caching
- **Security Headers**: Pre-configured in `next.config.ts`
- **Package Imports**: Optimized for `lucide-react`

---

## Deployment Steps

### Step 1: Pre-Deployment Checklist

```bash
# 1. Run tests
npm test

# 2. Run linting
npm run lint

# 3. Build locally to catch errors
npm run build

# 4. Check for TypeScript errors
npx tsc --noEmit
```

### Step 2: Deploy to Production

```bash
# Deploy to production
vercel --prod

# Or use Git integration (recommended)
git push origin main
```

### Step 3: Run Database Migrations

After first deployment:

```bash
# Using Vercel CLI
vercel env pull .env.production.local
npx prisma migrate deploy

# Or use a migration script in package.json
npm run db:migrate:prod
```

### Step 4: Configure Stripe Webhooks

1. Go to Stripe Dashboard > Webhooks
2. Add endpoint: `https://your-domain.com/api/webhooks/stripe`
3. Select events:
   - `checkout.session.completed`
   - `customer.subscription.created`
   - `customer.subscription.updated`
   - `customer.subscription.deleted`
   - `invoice.paid`
   - `invoice.payment_failed`
4. Copy signing secret to `STRIPE_WEBHOOK_SECRET`

---

## Post-Deployment Verification

### 1. Health Check

```bash
# Check main app
curl -I https://your-domain.com

# Check API health
curl https://your-domain.com/api/health
```

### 2. Authentication Flow

- [ ] User registration works
- [ ] Login redirects correctly
- [ ] Session persists across page reloads
- [ ] Logout clears session

### 3. Database Connectivity

- [ ] User creation persists to database
- [ ] Tenant resolution works for subdomains
- [ ] Website generation saves to database

### 4. AI Integration

- [ ] Website generation completes
- [ ] OpenAI API calls succeed
- [ ] Error handling works (rate limits, etc.)

### 5. Payment Flow

- [ ] Stripe checkout redirects
- [ ] Webhook receives events
- [ ] Subscription status updates

### 6. Multi-Tenant Routing

Test subdomain routing:

```bash
# Test tenant subdomain
curl -H "Host: tenant.your-domain.com" https://your-domain.com

# Verify tenant headers are set
curl -I -H "Host: tenant.your-domain.com" https://your-domain.com
```

---

## Monitoring Setup

### Vercel Analytics (Built-in)

Enable in Vercel Dashboard:
1. Go to **Analytics** tab
2. Enable Web Analytics
3. Add the provided script to your layout

### Recommended Monitoring Tools

#### 1. Sentry (Error Tracking)

```bash
npm install @sentry/nextjs
```

```javascript
// sentry.client.config.ts
import * as Sentry from '@sentry/nextjs';

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
  tracesSampleRate: 0.1,
  environment: process.env.VERCEL_ENV,
});
```

#### 2. Vercel Speed Insights

Enable in Vercel Dashboard under **Speed Insights** tab.

#### 3. Log Monitoring

Vercel provides built-in logs. For advanced logging:

- **Axiom**: Real-time log analysis
- **Datadog**: Full observability platform
- **Better Stack**: Log management and alerting

#### 4. Uptime Monitoring

- **Vercel Status Page**: Built-in status monitoring
- **UptimeRobot**: Free external monitoring
- **Pingdom**: Enterprise monitoring

### Key Metrics to Monitor

| Metric | Threshold | Action |
|--------|-----------|--------|
| Error Rate | > 1% | Investigate immediately |
| Response Time (p95) | > 2s | Optimize slow endpoints |
| Database Connections | > 80% pool | Scale connection pool |
| OpenAI API Errors | > 5% | Check API status/limits |
| Stripe Webhook Failures | Any | Check webhook configuration |

---

## Troubleshooting

### Common Issues

#### Build Failures

```bash
# Check build logs in Vercel dashboard
# Common causes:
# - Missing environment variables
# - TypeScript errors
# - Dependency issues
```

#### Database Connection Errors

```
Error: P1001: Can't reach database server
```

**Solutions:**
1. Verify `DATABASE_URL` is correct
2. Check if database allows external connections
3. Use connection pooling for serverless
4. Check Vercel's IP is whitelisted

#### Subdomain Routing Not Working

**Check:**
1. Wildcard domain is configured in Vercel
2. DNS records are properly set
3. `MAIN_DOMAIN` environment variable matches your domain

#### Stripe Webhook Failures

**Check:**
1. Webhook URL is accessible (not behind auth)
2. `STRIPE_WEBHOOK_SECRET` matches Stripe dashboard
3. Raw body is being used for signature verification

#### OpenAI Rate Limits

**Solutions:**
1. Implement exponential backoff (already in code)
2. Reduce token limits per request
3. Use cheaper models for non-critical tasks
4. Monitor usage in OpenAI dashboard

### Debug Mode

Enable debug logging:

```bash
# In Vercel environment variables
DEBUG=prisma:*
LOG_LEVEL=debug
```

### Rollback Procedure

```bash
# List deployments
vercel list

# Rollback to previous deployment
vercel rollback [deployment-url]
```

---

## Security Checklist

- [ ] All secrets stored in Vercel environment variables
- [ ] `NEXTAUTH_SECRET` is 32+ characters
- [ ] Stripe live keys (not test keys) in production
- [ ] Database uses SSL connection
- [ ] Security headers configured (see `next.config.ts`)
- [ ] Rate limiting enabled on API routes
- [ ] CORS configured for API routes
- [ ] Input validation on all user inputs (Zod schemas)
- [ ] SQL injection protection (Prisma parameterized queries)

---

## Cost Estimation

### Vercel Costs

| Plan | Price | Features |
|------|-------|----------|
| Hobby | Free | 100GB bandwidth, 100 builds/day |
| Pro | $20/user/month | 1TB bandwidth, team features |
| Enterprise | Custom | Unlimited, SLA, SSO |

### External Service Costs

| Service | Free Tier | Paid Tier |
|---------|-----------|-----------|
| PostgreSQL (Neon) | 0.5GB | From $19/month |
| OpenAI | Pay per use | ~$0.15-10 per 1M tokens |
| Stripe | 2.9% + $0.30 | Volume discounts |
| Sentry | 5K errors/month | From $26/month |
| Redis (Upstash) | 10K commands/day | From $10/month |

---

## Support Resources

- [Vercel Documentation](https://vercel.com/docs)
- [Next.js Deployment Docs](https://nextjs.org/docs/deployment)
- [Prisma Deployment Guide](https://www.prisma.io/docs/guides/deployment)
- [Stripe Integration Guide](https://stripe.com/docs/development/quickstart)

---

*Last updated: March 2026*