# Technology Validation Report

**Date:** March 13, 2026  
**Purpose:** Validate technical decisions for AgentCEO website generation platform

---

## 1. Prisma Connection Pooling for Serverless Next.js

### Problem Statement
Serverless functions (like Vercel Functions) create new database connections on each invocation. This can exhaust connection limits during traffic spikes, causing "too many connections" errors.

### Solution Options

#### Option A: Singleton Pattern (Basic)
```typescript
// lib/prisma.ts
import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

export const prisma = globalForPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma
```

**Pros:**
- No additional cost
- Simple implementation
- Works for low-traffic applications

**Cons:**
- Limited effectiveness in true serverless (each container still creates connections)
- Connection limits can still be hit during cold starts or high concurrency
- Not suitable for edge runtime

#### Option B: Prisma Accelerate (Recommended)
Prisma Accelerate provides a managed connection pool with global caching.

**Connection Limits by Plan:**
| Plan | Direct Connections | Pooled Connections |
|------|-------------------|-------------------|
| Free | 10 | 10 |
| Starter | 10 | 100 |
| Pro | 50 | 500 |
| Business | 100 | 1000 |

**Pros:**
- Managed connection pooling (no infrastructure)
- Global caching layer (300+ edge locations)
- Works with any PostgreSQL database
- Ideal for serverless/edge deployments
- Idle connections closed after 60 minutes

**Cons:**
- Additional cost (paid plans)
- External dependency

### Recommendation

**For Production:** Use Prisma Accelerate with pooled connections.

**Configuration:**
```env
# Direct connection (for migrations, CLI)
DATABASE_URL="postgres://USER:PASSWORD@db.prisma.io:5432/?sslmode=require"

# Pooled connection (for application runtime)
DATABASE_URL="postgres://USER:PASSWORD@pooled.db.prisma.io:5432/?sslmode=require"
```

**For Edge Runtime:** Use driver adapters:
- `@prisma/adapter-neon` for Neon/Vercel Postgres
- `@prisma/adapter-planetscale` for PlanetScale

---

## 2. Vercel API Rate Limits

### Key Limits for Website Generation Platform

#### Deployment Limits
| Metric | Hobby | Pro | Enterprise |
|--------|-------|-----|------------|
| Deployments/day | 100 | 6,000 | 24,000 |
| Deployments/hour | 100 | 450 | 1,800 |
| Concurrent builds | 1 | 12 | Custom |
| Build time | 45 min | 45 min | 45 min |

#### Function Execution Limits
| Metric | Hobby | Pro |
|--------|-------|-----|
| Function invocations | 1M included | Pay per use |
| Active CPU | 4 CPU-hrs | N/A |
| Provisioned Memory | 360 GB-hrs | N/A |
| Request timeout | 120s | 120s |

#### API Rate Limits (Relevant Endpoints)
| Action | Limit | Duration |
|--------|-------|----------|
| Deployments retrieval | 500/min | 60s |
| Deployments list | 1,000/min | 60s |
| Project env var updates | 120/min | 60s |
| Domain creation | 120/hour | 3,600s |

### Recommendations

1. **Plan Selection:** Start with Pro plan for production workloads
   - 6,000 deployments/day covers most use cases
   - 12 concurrent builds for faster CI/CD
   - Pay-as-you-go for function invocations

2. **Rate Limit Mitigation:**
   - Implement exponential backoff for API calls
   - Cache deployment status locally
   - Use webhooks instead of polling when possible

3. **Function Optimization:**
   - Keep functions under 120s execution time
   - Use streaming for long-running AI generation
   - Implement proper error handling for timeouts

---

## 3. OpenAI API Cost Estimation

### Pricing Models (Current Rates)

| Model | Input (per 1M tokens) | Output (per 1M tokens) |
|-------|----------------------|------------------------|
| GPT-4o | $2.50 | $10.00 |
| GPT-4o-mini | $0.15 | $0.60 |
| GPT-4 Turbo | $10.00 | $30.00 |
| GPT-3.5 Turbo | $0.50 | $1.50 |

### Website Generation Cost Estimates

#### Assumptions
- Average website: 5 pages
- Input prompt: ~2,000 tokens (business info + template instructions)
- Output per page: ~1,500 tokens (HTML/CSS/content)
- Total output: ~7,500 tokens per website

#### Cost Per Website

| Model | Input Cost | Output Cost | Total |
|-------|-----------|-------------|-------|
| GPT-4o | $0.005 | $0.075 | **$0.08** |
| GPT-4o-mini | $0.0003 | $0.0045 | **$0.005** |
| GPT-4 Turbo | $0.02 | $0.225 | **$0.25** |
| GPT-3.5 Turbo | $0.001 | $0.011 | **$0.012** |

#### Monthly Cost Projections

| Websites/Month | GPT-4o | GPT-4o-mini | GPT-3.5 Turbo |
|----------------|--------|-------------|---------------|
| 100 | $8 | $0.50 | $1.20 |
| 1,000 | $80 | $5 | $12 |
| 10,000 | $800 | $50 | $120 |
| 100,000 | $8,000 | $500 | $1,200 |

### Recommendations

1. **Model Selection:**
   - **Default:** GPT-4o-mini for cost efficiency ($0.005/website)
   - **Premium tier:** GPT-4o for higher quality ($0.08/website)
   - Avoid GPT-4 Turbo (expensive, GPT-4o is better value)

2. **Cost Optimization Strategies:**
   - Cache generated templates to reduce regeneration
   - Use streaming to handle timeouts gracefully
   - Implement token counting before API calls
   - Store common page structures as reusable components

3. **Budget Planning:**
   - Allocate $50-100/month for 10,000 websites with GPT-4o-mini
   - Set up OpenAI usage limits to prevent runaway costs
   - Monitor token usage per generation

---

## 4. Additional Technical Recommendations

### Database Strategy
- Use Prisma Postgres or Neon for serverless PostgreSQL
- Enable connection pooling from day one
- Set up read replicas for analytics queries

### Caching Strategy
- Implement Redis (Upstash) for:
  - Session management
  - Rate limiting
  - Generated content caching
- Use Vercel Edge Config for feature flags

### Error Handling
- Implement retry logic with exponential backoff
- Use dead letter queues for failed generations
- Set up alerting for API failures

### Security
- Store API keys in Vercel Environment Variables
- Use Vercel's Edge Middleware for auth
- Implement rate limiting per user

---

## Summary

| Component | Recommendation | Est. Monthly Cost |
|-----------|---------------|-------------------|
| Database | Prisma Postgres (Pro) | $15-50 |
| Connection Pooling | Prisma Accelerate (included) | $0 |
| Hosting | Vercel Pro | $20 |
| AI Generation | GPT-4o-mini | $50-100 (10K sites) |
| Caching | Upstash Redis | $10-30 |
| **Total** | | **$95-200/month** |

---

*Document generated as part of AgentCEO technology validation spike.*