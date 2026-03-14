# AgentCEO MVP - Learnings

## Task 1: Project Scaffolding + Prisma Setup

### Patterns & Conventions
- Next.js 14+ with App Router uses Tailwind CSS v4 with `@import "tailwindcss"` in globals.css
- Prisma v7+ moved database URL to prisma.config.ts - no longer in schema.prisma
- create-next-app interactive mode requires passing "No" to React Compiler prompt

### Successful Approaches
- Used `npx create-next-app@latest agentceo --typescript --tailwind --app --eslint --no-src-dir --import-alias "@/*" --use-npm` with piped "No" to skip React Compiler
- Created lib/db/index.ts with Prisma client singleton pattern to prevent connection exhaustion in dev mode

### What's Next
- Task 2: Multi-tenant schema + middleware (Prisma relations, tenant isolation)
- Task 3: NextAuth integration
- Need to verify DATABASE_URL is valid PostgreSQL before running prisma db push


---

## Task 4: Technology Validation Spike

### Prisma Connection Pooling
- Serverless functions need connection pooling to avoid "too many connections" errors
- Prisma Accelerate provides managed connection pooling with global caching
- Connection limits by plan: Free (10 pooled), Starter (100), Pro (500), Business (1000)
- Use pooled connection string: `postgres://USER:PASSWORD@pooled.db.prisma.io:5432/`
- For edge runtime, use driver adapters: `@prisma/adapter-neon` or `@prisma/adapter-planetscale`

### Vercel Limits
- Hobby: 100 deployments/day, 1 concurrent build, 120s timeout
- Pro: 6,000 deployments/day, 12 concurrent builds, pay-as-you-go functions
- Function invocations: 1M included on Hobby, pay per use on Pro
- Implement exponential backoff for API rate limits

### OpenAI Cost Estimates
- GPT-4o-mini: $0.005 per website (recommended for cost efficiency)
- GPT-4o: $0.08 per website (premium quality)
- 10,000 websites/month with GPT-4o-mini = ~$50/month
- Use streaming for long-running AI generation to handle timeouts

### Recommended Stack Costs
- Prisma Postgres (Pro): $15-50/month
- Vercel Pro: $20/month
- GPT-4o-mini (10K sites): $50-100/month
- Upstash Redis: $10-30/month
- Total: $95-200/month for production workload

---

## Task 5: Responsive UI Layout with Navigation

### Design Decisions
- **Aesthetic**: Industrial/command center with brutalist typography
- **Color Palette**: Deep charcoal (#0a0a0a) base with electric cyan (#00d4ff) accent
- **Typography**: JetBrains Mono for logo/technical elements, Geist for body text
- **Motion**: Staggered slide-out menu animations (75ms delay per link)

### Patterns & Conventions
- Navigation component uses "use client" for state management (mobile menu toggle)
- Fixed navigation with backdrop blur for depth
- CSS custom properties in globals.css for theming consistency
- Grid background pattern using CSS linear-gradients for industrial feel
- Noise texture overlay (0.015 opacity) for visual depth

### Responsive Breakpoints
- Mobile: Hamburger menu with slide-out drawer (w-72)
- Desktop (md:): Horizontal navigation links
- Active states: Cyan accent with glow shadow effect

### Successful Approaches
- Used CSS transitions with staggered delays for mobile menu animation
- Implemented body scroll lock when mobile menu is open
- Created reusable navLinks array for DRY navigation rendering
- Used pathname from usePathname() for active link detection

### Files Created/Modified
- `app/components/Navigation.tsx` - Responsive nav with hamburger menu
- `app/layout.tsx` - Updated with Navigation component and dark mode default
- `app/globals.css` - Custom design tokens, fonts, scrollbar, noise overlay
- `app/dashboard/page.tsx` - Placeholder dashboard with industrial aesthetic
- `app/page.tsx` - Updated home page to match new aesthetic

### Key CSS Techniques
- `backdrop-blur-md` for glassmorphism effect on nav
- `shadow-[0_0_10px_#00d4ff]` for glow effects
- `bg-gradient-to-r from-[#00d4ff]/10 via-[#00ffea]/5 to-[#00d4ff]/10` for gradient backgrounds
- `group-hover:` for interactive hover states


---

## Task 6: Hero Template Component

### Design Decisions
- **Aesthetic**: Industrial/tech-noir with dramatic typography and atmospheric depth
- **Layout Variants**: Default (left-aligned), Centered, Split (two-column)
- **Motion**: Staggered entrance animations (100ms, 200ms, 400ms, 600ms, 800ms delays)
- **Visual Depth**: Gradient meshes, grid pattern overlay, noise texture, backdrop blur

### Component Architecture
- TypeScript interface `HeroSchema` for AI generation compatibility
- Props: title, subtitle, ctaText, ctaLink, secondaryCtaText, secondaryCtaLink, backgroundImage, backgroundOverlay, variant, accentColor, badge, badgeLink
- Client component with mounted state for entrance animations
- Customizable accent color via prop (defaults to #00d4ff)

### Key Features
- **Badge/Announcement**: Optional floating badge with pulse animation
- **Background Support**: Image with overlay options (dark, gradient, none)
- **CTA Buttons**: Primary (gradient fill) and secondary (outline) with hover effects
- **Atmospheric Effects**: Radial gradient meshes, grid pattern, noise texture
- **Responsive**: Mobile-first with text scaling (text-4xl → text-7xl)

### Animation Techniques
- `mounted` state with useEffect for entrance animations
- CSS transitions with staggered delays using `transitionDelay`
- Shimmer effect on primary CTA using CSS keyframes
- Hover scale effects (scale-[1.02] on hover, scale-[0.98] on active)
- Arrow icons with translate-x transition on hover

### CSS Patterns Used
- Gradient meshes: `radial-gradient(circle, ${accentColor}40 0%, transparent 70%)`
- Grid overlay: `linear-gradient` with 60px grid lines at 3% opacity
- Noise texture: SVG data URI with feTurbulence filter
- Glow shadows: `shadow-[0_0_10px_#00d4ff]`
- Backdrop blur: `backdrop-blur-sm` for glassmorphism

### Files Created
- `templates/Hero.tsx` - Hero template component with full TypeScript interface

### AI Generation Schema
```typescript
interface HeroSchema {
  title: string;                    // Main headline
  subtitle?: string;               // Supporting text
  ctaText?: string;                 // Primary CTA text
  ctaLink?: string;                 // Primary CTA link
  secondaryCtaText?: string;        // Secondary CTA text
  secondaryCtaLink?: string;        // Secondary CTA link
  backgroundImage?: string;         // Background image URL
  backgroundOverlay?: "dark" | "gradient" | "none";
  variant?: "default" | "centered" | "split";
  accentColor?: string;             // Custom accent (hex)
  badge?: string;                   // Announcement badge
  badgeLink?: string;               // Badge link
}
```

### What's Next
- Task 7: Features template component (grid of feature cards)
- Task 8: Contact template component (contact form)
- Integration with AI generation pipeline


---

## Task 9: Template Schema Validation System

### Design Decisions
- **Zod v4 API**: Uses `message` option instead of `errorMap` for custom error messages
- **Schema Structure**: Each template has its own schema matching the TypeScript interface
- **Validation Result**: Returns discriminated union `{ success: true, data } | { success: false, errors }`
- **Icon Validation**: Uses `z.enum()` with predefined list of valid lucide-react icons

### Schema Architecture
- `heroSchema` - Validates hero section content (title required, all others optional)
- `featuresSchema` - Validates features section with array of `featureItemSchema`
- `contactSchema` - Validates contact section with email validation
- `pageSchema` - Combined schema for full page with optional sections
- `templateSchemas` - Registry map for dynamic schema lookup by name

### Validation Utilities
- `validateHero()`, `validateFeatures()`, `validateContact()` - Template-specific validators
- `validatePage()` - Validates complete page with multiple sections
- `validateTemplate(name, data)` - Dynamic validation by template name
- `validatePartial()` - Validates individual fields (useful for AI streaming)
- `validateOrThrow()` - Throws on validation failure (for critical paths)

### Type Safety Patterns
- `z.infer<typeof schema>` for deriving TypeScript types from Zod schemas
- Discriminated union `ValidationResult<T>` for type-safe error handling
- Type guards `isValid()` and `hasErrors()` for narrowing result types

### Default Values
- `heroDefaults`, `featuresDefaults`, `contactDefaults` - Default values for each template
- `mergeWithDefaults()` - Utility to merge validated data with defaults

### Files Created
- `lib/ai/schemas.ts` - Zod schemas for all templates
- `lib/ai/validator.ts` - Validation utility functions

### Key Learnings
- Zod v4 uses `message` option instead of `errorMap` for custom error messages
- TypeScript doesn't narrow discriminated unions after `if (!result.success)` - need type assertion
- Union types in `validateTemplate()` require `any` cast due to Zod's internal type inference
- `z.enum()` with `as const` array provides type-safe enum validation

### Validation Error Format
```typescript
interface ValidationErrorItem {
  path: string;    // Dot-notation path (e.g., "features.0.icon")
  message: string; // Human-readable error message
  code: string;    // Zod error code (e.g., "invalid_type")
}
```

### What's Next
- Task 10: OpenAI integration with cost control
- Task 11: Website generation engine using these schemas
- Integration with AI streaming for partial validation


---

## Task 10: OpenAI Client with Cost Control

### Design Decisions
- **Client Wrapper**: Singleton pattern with `getOpenAIClient()` for consistent usage
- **Cost Estimation**: Per-request cost calculation based on model pricing (input/output tokens)
- **Token Limits**: Multi-level enforcement (model limits + tenant limits via env vars)
- **Retry Logic**: Exponential backoff with configurable retryable errors
- **Error Handling**: Custom `OpenAIClientError` class with typed error categories

### Architecture
- `OpenAIClient` class wraps the official OpenAI SDK
- `createCompletion()` - Standard completion with retry logic
- `createStreamingCompletion()` - Async generator for streaming responses
- `executeWithRetry()` - Internal retry handler with exponential backoff
- `classifyError()` - Maps OpenAI errors to typed error categories

### Cost Estimation
- Pricing stored per model in `MODEL_PRICING` constant
- `estimateCost()` calculates cost based on token usage
- `estimateTokensFromText()` provides rough token estimation (~4 chars/token)
- Usage stats returned with every completion for tracking

### Token Limit Enforcement
- Model-level limits: `MODEL_TOKEN_LIMITS` defines max tokens per model
- Tenant-level limits: Environment variables `OPENAI_MAX_INPUT_TOKENS`, etc.
- Per-tenant overrides: `OPENAI_TENANT_{ID}_MAX_INPUT`, etc.
- `validateTokenLimits()` throws before API call if limits exceeded

### Retry Configuration
- Default: 3 retries, 1s initial delay, 30s max delay, 2x backoff
- Retryable errors: `rate_limit`, `timeout`, `network_error`
- `calculateRetryDelay()` implements exponential backoff

### Error Types
- `rate_limit` - 429 errors, retryable
- `token_limit_exceeded` - Tenant/model limits, not retryable
- `context_length_exceeded` - Input too long, not retryable
- `authentication_error` - Invalid API key, not retryable
- `timeout` / `network_error` - Transient issues, retryable

### Environment Variables
```bash
OPENAI_API_KEY=sk-...              # Required
OPENAI_DEFAULT_MODEL=gpt-4o-mini    # Optional, defaults to gpt-4o-mini
OPENAI_MAX_INPUT_TOKENS=100000      # Global input limit
OPENAI_MAX_OUTPUT_TOKENS=16000      # Global output limit
OPENAI_MAX_TOTAL_TOKENS=100000      # Global total limit
OPENAI_TENANT_{ID}_MAX_INPUT=50000  # Per-tenant override
```

### Convenience Functions
- `complete(prompt, options)` - Quick one-off completion
- `completeWithSystem(system, user, options)` - With system prompt
- `getOpenAIClient()` - Get singleton instance

### Files Created/Modified
- `lib/ai/openai.ts` - OpenAI client wrapper (723 lines)
- `lib/ai/index.ts` - Updated exports

### Key Learnings
- OpenAI SDK v4+ uses private identifiers requiring ES2015+ target
- Use `--skipLibCheck` when running tsc on individual files to avoid node_modules errors
- Streaming completions use async generators with `yield` for chunks
- Token estimation is approximate; actual usage comes from API response

### What's Next
- Task 11: Website generation engine using this client
- Integration with template schemas for structured output
- Usage tracking for billing/monitoring


---

## Task 12: Vercel API Client for Deployment

### Design Decisions
- **REST API over SDK**: Simpler implementation, no additional dependencies
- **Singleton Pattern**: `getVercelClient()` for consistent usage across the app
- **Exponential Backoff**: Retry logic for rate limits and transient failures
- **Typed Errors**: Custom `VercelClientError` class with error categories

### Architecture
- `VercelClient` class wraps Vercel REST API v13
- `createProject()` - Create new Vercel project with optional git repo
- `deployProject()` - Trigger deployment with base64-encoded files
- `getDeploymentStatus()` - Get current deployment state
- `getDeploymentUrl()` - Get deployment URL (only when ready)
- `pollDeploymentStatus()` - Poll until ready/error with configurable timeout

### API Endpoints Used
- `POST /v13/projects` - Create project
- `GET /v13/projects/{id}` - Get project details
- `DELETE /v13/projects/{id}` - Delete project
- `POST /v13/deployments` - Create deployment
- `GET /v13/deployments/{id}` - Get deployment status
- `PATCH /v13/deployments/{id}/cancel` - Cancel deployment

### Rate Limit Handling
- Vercel returns 429 with `Retry-After` header
- Client automatically retries with exponential backoff (1s → 2s → 4s)
- Max 3 retries before failing
- Rate limits by plan: Hobby (100/day), Pro (6000/day)

### Deployment Status Flow
```
queued → building → ready
                  ↘ error
                  ↘ canceled
```

### Error Types
- `rate_limit` - 429 errors, retryable
- `authentication_error` - Invalid token, not retryable
- `project_not_found` - 404 errors, not retryable
- `deployment_failed` - Build failed, not retryable
- `timeout` - Polling timeout, retryable
- `network_error` - Connection issues, retryable

### Environment Variables
```bash
VERCEL_TOKEN=xxx              # Required - API token
VERCEL_TEAM_ID=xxx            # Optional - Team scope
```

### Convenience Functions
- `createProject(name, options)` - Create project
- `deployProject(projectId, files)` - Trigger deployment
- `getDeploymentStatus(deploymentId)` - Check status
- `getDeploymentUrl(deploymentId)` - Get URL when ready
- `pollDeployment(deploymentId, options)` - Wait for completion
- `createDeploymentFile(path, content)` - Helper for file encoding
- `createDeploymentFiles(map)` - Batch file creation

### Files Created
- `lib/vercel/client.ts` - Vercel API client (752 lines)
- `lib/vercel/index.ts` - Public exports

### Key Learnings
- Vercel API v13 uses `project` and `deployment` nested objects in responses
- Files must be base64-encoded for deployment API
- Team ID is passed as query parameter, not header
- Deployment polling should use 2s+ intervals to avoid rate limits
- Default timeout of 5 minutes is reasonable for most deployments

### What's Next
- Task 13: Subdomain routing middleware
- Task 14: Live preview component
- Integration with website generation pipeline


---

## Task 13: Subdomain Routing Middleware

### Design Decisions
- **Middleware Location**: Root `middleware.ts` for Next.js middleware (not in lib/)
- **Subdomain Utilities**: Separate `lib/middleware/subdomain.ts` for reusable logic
- **Dynamic Route**: `app/[subdomain]/page.tsx` for tenant website rendering
- **Caching**: In-memory cache with 60s TTL for tenant lookups

### Architecture
- `extractSubdomain(hostname)` - Parses hostname to extract subdomain
- `resolveTenantFromSubdomain(subdomain)` - Database lookup with caching
- `isReservedSubdomain(subdomain)` - Checks against reserved subdomains list
- Middleware rewrites to `/[subdomain]` route for tenant sites

### Reserved Subdomains
- www, api, app, admin, dashboard, mail, email, smtp, imap, pop
- ftp, sftp, ssh, cdn, static, assets, img, images, media
- blog, docs, help, support, status, staging, dev, test, localhost

### Middleware Flow
```
Request → Extract subdomain → Reserved? → Main app
                            ↓ No
                            → Resolve tenant → Not found? → 404
                                              ↓ Found
                                              → Rewrite to /[subdomain]
```

### Edge Cases Handled
- `localhost` and `127.0.0.1` - No subdomain extraction
- Vercel preview URLs (`.vercel.app`) - No subdomain extraction
- `www` prefix - Stripped, serves main app
- Main domain (`agentceo.com`) - Serves main app
- Unknown subdomains - Rewrite to `/not-found`

### Tenant Website States
- No website - "Coming Soon" message
- `draft` status - "Website in Progress" message
- `failed` status - "Something Went Wrong" message
- `generated`/`deployed` - Render website content

### Headers Passed to Page
- `x-tenant-id` - Tenant ID for database queries
- `x-tenant-slug` - Tenant slug (subdomain)
- `x-tenant-name` - Tenant display name

### Files Created
- `middleware.ts` - Next.js middleware (86 lines)
- `lib/middleware/subdomain.ts` - Subdomain utilities (151 lines)
- `app/[subdomain]/page.tsx` - Tenant website page (229 lines)

### Key Learnings
- Next.js 16 deprecates `middleware` in favor of `proxy` (still works with warning)
- Middleware runs on all routes except static files (matcher config)
- `NextResponse.rewrite()` preserves URL while serving different content
- Tenant info passed via headers to avoid double database lookups
- In-memory cache reduces database load for high-traffic subdomains

### Environment Variables
```bash
MAIN_DOMAIN=agentceo.com  # Optional, defaults to agentceo.com
```

### What's Next
- Task 14: Live preview component
- Integration with AI generation pipeline
- Custom domain support for tenants


---

## Task 16: Error Handling with Error Boundaries

### Design Decisions
- **React Error Boundary**: Class component required (hooks don't support getDerivedStateFromError)
- **Next.js error.tsx**: Route segment error boundaries with `error` and `reset` props
- **User-Friendly Messages**: Hide technical details in production, show in development
- **Retry Logic**: Both "Try Again" (reset state) and "Refresh Page" (full reload) options

### Architecture
- `ErrorBoundary.tsx` - Reusable React error boundary class component
- `app/error.tsx` - Root error boundary for the entire app
- `app/generate/error.tsx` - Route-specific error boundary for generation page

### Error Boundary Features
- `getDerivedStateFromError()` - Updates state to show fallback UI
- `componentDidCatch()` - Logs errors and calls optional `onError` callback
- `handleRetry()` - Resets error state to re-render children
- `handleReload()` - Full page refresh via `window.location.reload()`
- Custom `fallback` prop support for custom error UIs

### Next.js error.tsx Pattern
- Must be Client Component ("use client")
- Receives `error` (Error with optional `digest`) and `reset` function
- `useEffect` for logging errors on mount
- `reset()` attempts to re-render the route segment

### Styling Patterns
- Error icon: Red-tinted circular container with warning SVG
- Background: Same dark aesthetic with grid pattern and gradient orbs
- Buttons: Primary (cyan fill) and secondary (outline) with hover effects
- Development mode: Shows error message in monospace font

### Error Logging
- Console logging for now (placeholder for Sentry integration)
- Error digest from Next.js for server-side error tracking
- Stack traces only shown in development mode

### Files Created
- `app/components/ErrorBoundary.tsx` - Reusable error boundary (139 lines)
- `app/error.tsx` - Root error component (107 lines)
- `app/generate/error.tsx` - Generate page error (121 lines)

### Key Learnings
- React error boundaries only catch errors during rendering, not in event handlers or async code
- Next.js `error.tsx` must include full `<html>` and `<body>` tags for root errors
- `error.digest` is a unique identifier from Next.js for server errors
- Class components are still required for error boundaries in React
- `reset()` function from Next.js re-renders the error boundary's children

### What's Next
- Sentry integration for production error tracking
- Error reporting API endpoint for client-side errors
- Toast notifications for non-fatal errors
- Retry with exponential backoff for API errors


---

## Task 17-18: Stripe Integration for Subscriptions

### Design Decisions
- **Singleton Pattern**: Single Stripe instance via `stripe` export in `lib/stripe/client.ts`
- **Webhook Signature Verification**: Raw body required for `stripe.webhooks.constructEvent()`
- **Subscription Status Mapping**: Map Stripe statuses to internal `active | canceled | past_due | inactive`
- **Customer ID Storage**: Store `stripeCustomerId` on Subscription model with unique constraint

### Architecture
- `lib/stripe/client.ts` - Stripe client wrapper with helper functions
- `app/api/stripe/create-checkout/route.ts` - Create checkout session endpoint
- `app/api/webhooks/stripe/route.ts` - Webhook handler for subscription events

### API Endpoints
- `POST /api/stripe/create-checkout` - Creates Stripe checkout session for subscription
  - Requires authentication (NextAuth session)
  - Creates/retrieves Stripe customer
  - Returns checkout URL for redirect

### Webhook Events Handled
- `checkout.session.completed` - Subscription created after successful checkout
- `customer.subscription.created` - New subscription
- `customer.subscription.updated` - Plan changes, payment status changes
- `customer.subscription.deleted` - Subscription canceled

### Stripe SDK v20+ Changes
- `current_period_end` moved from Subscription to SubscriptionItem
- Access via `subscription.items.data[0]?.current_period_end`
- `stripe.subscriptions.retrieve()` returns `Stripe.Response<Stripe.Subscription>`
- Response type is `T & { lastResponse: {...} }` - properties directly accessible

### Environment Variables
```bash
STRIPE_SECRET_KEY=sk_test_...     # Required - Stripe secret key
STRIPE_WEBHOOK_SECRET=whsec_...  # Required - Webhook signing secret
STRIPE_PRICE_ID=price_...        # Required - Subscription price ID
```

### Prisma Schema Updates
- Added `@unique` constraint to `stripeCustomerId` for efficient lookups
- Subscription model fields: `stripeCustomerId`, `stripePriceId`, `status`, `currentPeriodEnd`

### Key Learnings
- Stripe SDK v20+ has different type definitions than earlier versions
- Webhook handler must use `request.text()` for raw body, not `request.json()`
- `export const runtime = "nodejs"` needed for webhook route (not edge runtime)
- Checkout session metadata is preserved in subscription metadata
- Always verify webhook signatures to prevent fraud

### Files Created
- `lib/stripe/client.ts` - Stripe client wrapper (55 lines)
- `lib/stripe/index.ts` - Public exports (10 lines)
- `app/api/stripe/create-checkout/route.ts` - Checkout endpoint (119 lines)
- `app/api/webhooks/stripe/route.ts` - Webhook handler (158 lines)

### What's Next
- Stripe customer portal for subscription management
- Invoice handling and payment failure recovery
- Subscription plan upgrades/downgrades
- Integration with tenant onboarding flow


---

## Task 19: Subscription Tier Logic with Limit Enforcement

### Design Decisions
- **Tier Definitions**: Constant object `TIER_LIMITS` with `as const` for type safety
- **Limit Enforcement**: Custom `LimitExceededError` class with helpful upgrade message
- **Parallel Queries**: Use `Promise.all()` for fetching tier and website count simultaneously
- **Infinity Handling**: Paid tier uses `Infinity` for unlimited generations

### Architecture
- `lib/subscription/tiers.ts` - Core tier logic with all functions
- `lib/subscription/index.ts` - Public exports
- Functions: `getSubscriptionTier()`, `checkGenerationLimit()`, `enforceLimits()`

### Tier Rules
- **Free**: 1 website generation, $0/month
- **Pro**: Unlimited generations, $49/month

### Functions Implemented
- `getSubscriptionTier(tenantId)` - Returns tier info based on active subscription
- `checkGenerationLimit(tenantId)` - Returns detailed limit info (canGenerate, remaining, etc.)
- `enforceLimits(tenantId)` - Throws `LimitExceededError` if limit exceeded
- `hasActiveSubscription(tenantId)` - Boolean check for paid subscription
- `getSubscriptionDetails(tenantId)` - Full subscription info with tier and count
- `validateTenantExists(tenantId)` - Throws if tenant not found

### Type Safety Patterns
- `TierName` type derived from `TIER_LIMITS` keys
- `TierInfo` interface for tier information
- `GenerationLimitResult` interface for limit check results
- Spread operator `[...TIER_LIMITS.PAID.features]` to convert readonly to mutable array

### Active Subscription Check
- Query: `status: 'active'` AND `currentPeriodEnd >= new Date()`
- Ensures subscription hasn't expired
- Returns 'FREE' tier if no active subscription found

### Key Learnings
- `as const` makes array properties readonly - need spread when assigning to mutable types
- Use `Infinity` for unlimited values instead of arbitrary large numbers
- Custom error classes provide better error handling with typed properties
- Parallel queries with `Promise.all()` improve performance

### Files Created
- `lib/subscription/tiers.ts` - Tier logic (186 lines)
- `lib/subscription/index.ts` - Public exports (15 lines)

### What's Next
- Integration with website generation API
- Usage tracking and analytics
- Tier upgrade prompts in UI


---

## Task 19: Basic Analytics - Page View Counter

### Design Decisions
- **Simple Counter**: Page view count stored directly on Website model (no separate table)
- **Prisma Increment**: Uses `{ increment: 1 }` for atomic updates to avoid race conditions
- **API-First**: Public tracking endpoint that can be called from tenant websites

### Architecture
- `lib/analytics/tracker.ts` - Page view tracking functions
- `app/api/analytics/route.ts` - REST API endpoints (POST for tracking, GET for retrieval)

### API Endpoints
- `POST /api/analytics` - Record a page view (requires auth, validates website belongs to tenant)
- `GET /api/analytics?websiteId=xxx` - Get analytics for specific website
- `GET /api/analytics?tenant=true` - Get analytics for all tenant websites
- `GET /api/analytics` - Get tenant summary (total views, website count)

### Database Schema
- Added `pageViewCount` field to Website model with `@default(0)`
- Updated via Prisma migration

### Key Learnings
- Use Prisma's atomic increment (`{ increment: 1 }`) instead of read-modify-write to prevent race conditions
- Always verify tenant ownership before recording/retrieving analytics
- Prisma client must be regenerated (`npx prisma generate`) after schema changes
- Migration requires database to be running - will fail if PostgreSQL unavailable

### Files Created
- `lib/analytics/tracker.ts` - Analytics tracking functions (56 lines)
- `prisma/schema.prisma` - Added `pageViewCount` field to Website model
- `app/api/analytics/route.ts` - Analytics API endpoints (154 lines)

### What's Next
- Integration with tenant website pages to auto-track views
- Dashboard UI to display analytics to users
- Historical analytics (daily/weekly/monthly views) - POST-MVP


---

## Task 20: Dashboard UI - User Websites, Stats, Subscription

### Design Decisions
- **Client-Side Fetching**: Dashboard uses client-side data fetching with loading/error states
- **Parallel API Calls**: Dashboard API fetches websites, subscription, and limits in parallel with `Promise.all()`
- **Status Badges**: Color-coded status indicators with animated dots for active states
- **Upgrade Prompt**: Shimmer animation effect for upgrade CTA on free tier

### UI Components
- **StatCard**: Reusable stat display with icon, label, value, and optional accent color
- **StatusBadge**: Status indicator with color-coded background and animated dot
- **WebsiteCard**: Website preview card with status, views, date, and link to live site
- **UpgradePrompt**: Animated upgrade CTA with gradient background and shimmer effect

### API Design
- `GET /api/dashboard` - Returns all dashboard data in single request:
  - `websites[]` - List of user's websites with status, views, dates
  - `analytics` - Total page views and website count
  - `subscription` - Tier info, name, price, features, renewal date
  - `limits` - Generation limit status (canGenerate, remaining, etc.)

### Key Learnings
- Fetch all dashboard data in single API call to reduce network requests
- Use `Infinity` for unlimited values (Pro tier maxWebsites)
- Display remaining as "∞" for unlimited plans
- Disable "Create New Website" button when limit reached
- Show warning banner when generation limit is reached
- Empty state should guide users to create their first website

### Files Created/Updated
- `app/api/dashboard/route.ts` - Dashboard API endpoint (95 lines)
- `app/dashboard/page.tsx` - Dashboard UI page (445 lines)

### What's Next
- Website editing/deletion functionality
- Real-time analytics updates
- Website preview thumbnails
- Bulk actions for website management
