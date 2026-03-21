
## Task 2: Multi-Tenant Database Schema and Prisma Middleware

### Prisma Client Extensions for Tenant Isolation

1. **Prisma v7+ uses `Prisma.defineExtension()` instead of traditional middleware**
   - The extension is a function that wraps the client
   - Use `$allModels.$allOperations` to intercept all queries
   - Extension returns a function, not an object with properties

2. **AsyncLocalStorage for Request-Scoped Tenant Context**
   - Node.js `async_hooks.AsyncLocalStorage` provides per-request context
   - `tenantStorage.run(context, callback)` sets context for async execution
   - Context automatically restores after callback completes
   - Works seamlessly with Next.js request handling

3. **Tenant Resolution Priority**
   - Subdomain extraction (tenant1.agentceo.com)
   - JWT token claims (tenantId or namespaced claim)
   - Custom header (x-tenant-id) for testing/internal use
   - Query param for localhost development

4. **Security Patterns**
   - Return empty results (not error) for read operations without tenant context
   - Throw error for write operations without tenant context
   - Super admin bypass with `isSuperAdmin` flag
   - Non-tenant-scoped models (like Tenant) skip filtering

5. **TypeScript Complexity with Prisma Types**
   - Prisma's internal types are complex and meant to be inferred
   - Using `any` for extended client type is pragmatic
   - The actual runtime behavior is correct regardless of type complexity

### Files Created
- `lib/db/tenant-context.ts` - AsyncLocalStorage-based tenant context
- `lib/db/middleware.ts` - Prisma client extension for tenant isolation
- `tests/unit/db/middleware.test.ts` - Unit tests for tenant isolation
- `vitest.config.ts` - Vitest configuration

### Key Functions
- `getTenantId()` - Get current tenant from async context
- `withTenant(tenantId, callback)` - Run code in tenant context
- `withSuperAdmin(callback)` - Run code with admin access
- `resolveTenantFromRequest(request)` - Extract tenant from HTTP request
- `createTenantExtension(tenantId, isSuperAdmin)` - Create Prisma extension
- `createTenantClient(prisma)` - Create tenant-scoped Prisma client


---

## Task: Features Template Component

### Template Component Patterns

1. **Schema Interface for AI Generation**
   - Export a `*Schema` interface with JSDoc examples
   - Include detailed property descriptions for AI context
   - Use optional properties with sensible defaults
   - Example in JSDoc shows complete usage pattern

2. **Icon Mapping Pattern**
   - Create a `Record<string, LucideIcon>` map for icon names
   - Allows AI-generated schemas to use string icon names
   - Fallback to default icon (Sparkles) for unknown names
   - Import specific icons from lucide-react to reduce bundle size

3. **Responsive Grid System**
   - Use Tailwind grid classes: `grid-cols-1 sm:grid-cols-2 lg:grid-cols-3`
   - Support configurable columns (2, 3, or 4)
   - Gap spacing: `gap-6 lg:gap-8` for responsive spacing

4. **Animation Pattern (consistent with Hero)**
   - `useState` + `useEffect` for mount detection
   - Staggered delays: `transitionDelay: ${100 + index * 100}ms`
   - Conditional classes: `mounted ? "opacity-100" : "opacity-0"`
   - Smooth transitions: `duration-500 ease-out`

5. **Atmospheric Effects (matching Hero)**
   - Gradient mesh backgrounds with blur
   - Grid pattern overlay with low opacity
   - Noise texture for depth
   - All use accentColor for consistency

6. **Variant System**
   - Multiple visual variants: default, cards, minimal, gradient
   - Each variant has unique card styling
   - Shared base structure with variant-specific classes

### Files Created
- `templates/Features.tsx` - Feature grid component with 4 variants

### Dependencies Added
- `lucide-react` - Icon library for feature icons

### Key Features
- 3-6 feature cards with icons
- Responsive grid (1 col mobile, 2 col tablet, 3 col desktop)
- 4 visual variants (default, cards, minimal, gradient)
- Staggered entrance animations
- Atmospheric background effects
- Hover interactions on cards
- Schema interface for AI generation


---

## Task: Contact Template Component

### Form Component Patterns

1. **Form State Management**
   - Use separate state for `formData`, `errors`, `isSubmitting`, `isSuccess`
   - Track `focusedField` for visual feedback on inputs
   - Clear errors when user starts typing in a field

2. **Client-Side Validation**
   - Validate on submit, not on every keystroke (better UX)
   - Email regex: `/^[^\s@]+@[^\s@]+\.[^\s@]+$/`
   - Show inline error messages with icons
   - Return `false` from `validateForm()` to prevent submission

3. **Form Field Pattern**
   - Create reusable `renderFormField()` helper function
   - Support text, email, and textarea types
   - Dynamic border color based on focus/error state
   - Focus glow effect with radial gradient

4. **Submit Button States**
   - Loading state with spinner animation
   - Disabled state during submission
   - Shimmer animation on hover (CSS keyframes)
   - Scale transform on hover/active

5. **Success State**
   - Replace form with success message after submission
   - Show checkmark icon with accent color
   - "Send Another Message" button to reset

6. **Contact Info Sidebar (split variant)**
   - Icon containers with gradient backgrounds
   - Hover scale effect on icons
   - Email/phone as clickable links (mailto:, tel:)
   - Decorative tip box with accent border

7. **Responsive Layout**
   - Default: centered form (max-w-2xl)
   - Split: 2-column grid (form + contact info)
   - Name/email in 2-column grid on desktop
   - Full-width submit button on mobile, auto-width on desktop

### Files Created
- `templates/Contact.tsx` - Contact form with validation

### Key Features
- Name, email, subject, message fields
- Real-time validation with error messages
- Loading and success states
- 2 layout variants (default, split)
- Contact info sidebar with icons
- Atmospheric background matching Hero/Features
- Schema interface for AI generation


---

## Task: Website Generation Engine

### AI Integration Patterns

1. **System Prompt Engineering**
   - Base prompt defines role and rules
   - Schema description provides exact output format
   - Section-specific instructions for targeted generation
   - Custom prompt additions for user-specific requirements

2. **Response Parsing Strategy**
   - Handle markdown code blocks (```json)
   - Fallback to raw JSON extraction
   - Multiple parsing attempts for robustness

3. **Partial Failure Handling**
   - Validate each section independently
   - Return partial success with failed sections list
   - Use `validatePartial()` for graceful degradation
   - Merge with defaults for missing fields

4. **Type-Safe Result Types**
   - `GenerationSuccess` - all sections valid
   - `GenerationFailure` - no valid sections
   - `GenerationPartial` - some sections valid, some failed
   - Union type `GenerationResult` for all cases

5. **Type Narrowing for Union Types**
   - TypeScript doesn't auto-narrow in `else` branches
   - Use type assertions: `(result as GenerationFailure).error`
   - Or check `!result.success` before accessing error properties

### Files Created
- `lib/ai/generator.ts` - Main generation engine

### Key Functions
- `generateWebsite(prompt, options)` - Full page generation
- `generateHero(prompt, options)` - Single section generation
- `generateFeatures(prompt, options)` - Features section only
- `generateContact(prompt, options)` - Contact section only
- `regenerateSection(section, data, feedback)` - Iterative refinement
- `isPartialSuccess(result)` - Type guard for partial results
- `estimateGenerationCost(prompt, options)` - Cost estimation


---

## Task: Website Preview Component

### Iframe Preview Patterns

1. **Sandboxed Iframe Security**
   - Use `sandbox="allow-scripts allow-same-origin allow-forms allow-popups"`
   - `srcDoc` prop for dynamic content injection
   - Prevents malicious code from accessing parent window

2. **Real-Time Content Updates Without Flicker**
   - Store previous content in `useRef` to compare before updating
   - Only update `srcDoc` when content actually changes
   - Avoids unnecessary iframe reloads

3. **Responsive Viewport Switching**
   - Define viewport configs as typed object: `Record<ViewportSize, ViewportConfig>`
   - Include width, height, label, and icon path for each device
   - Use CSS transforms for smooth scaling transitions

4. **Auto-Scaling to Fit Container**
   - Calculate scale based on container width vs viewport width
   - `Math.min(1, containerWidth / viewportWidth)` ensures never scales up
   - Show scale percentage indicator when scaled down

5. **Device Frame Styling**
   - Desktop: Browser chrome with traffic lights and URL bar
   - Mobile: Notch at top, home indicator at bottom
   - Tablet: Simple border frame
   - Use conditional rendering based on viewport type

6. **Transition Animations**
   - Track `isTransitioning` state during viewport changes
   - Apply opacity/scale transforms during transition
   - Show loading overlay with spinner during resize
   - 300ms duration for smooth feel

7. **Content Generation Pattern**
   - Use `useMemo` for iframe HTML generation
   - Inject base styles + custom styles
   - Full HTML document structure with DOCTYPE
   - Responsive viewport meta tag included

### Files Created
- `app/components/WebsitePreview.tsx` - Live preview component

### Key Features
- Mobile (375×667), Tablet (768×1024), Desktop (1280×800) viewports
- Device frame with browser chrome (desktop) / notch (mobile)
- Auto-scaling to fit container
- Refresh and download actions
- Real-time content updates
- Smooth viewport transitions
- Dark theme matching app aesthetic

### Props Interface
```typescript
interface WebsitePreviewProps {
  content: string;           // HTML content
  styles?: string;          // Additional CSS
  title?: string;           // Preview title
  onViewportChange?: (viewport: ViewportSize) => void;
  showDeviceFrame?: boolean;
  className?: string;
}
```


---

## Task: Generation UI Page

### Page Layout Patterns

1. **Split-Panel Layout for Generator UI**
   - Left panel (fixed width 420-480px) for input controls
   - Right panel (flex-1) for live preview
   - Use `flex-col lg:flex-row` for responsive stacking
   - Mobile: input on top, preview below

2. **Prompt Input UX**
   - Large textarea with character counter
   - Minimum character validation (10 chars)
   - Maximum limit display (5000 chars)
   - Quick-start suggestion buttons for common prompts
   - Disabled state during generation

3. **Loading State Design**
   - Spinner animation in button
   - Disabled button with opacity reduction
   - "Generating..." text feedback
   - Prevent multiple submissions

4. **Error Handling UI**
   - Inline error message below input
   - Red-tinted background with border
   - Clear error when user starts typing
   - API error messages displayed directly

5. **Generation Stats Display**
   - Show token usage after successful generation
   - Display partial success warnings
   - Model used indicator

6. **Simple HTML Renderer Pattern**
   - Create `renderPageToHTML(data)` function for preview
   - Use inline styles for portability in iframe
   - Map schema data to semantic HTML sections
   - Icon emoji fallback for simple rendering

7. **API Route Validation**
   - Validate prompt existence and type
   - Enforce minimum/maximum length
   - Return structured error responses
   - Include usage stats in success response

### Files Created
- `app/generate/page.tsx` - Generation UI with preview
- `app/api/websites/generate/route.ts` - API endpoint

### Key Features
- Prompt textarea with validation
- Generate button with loading state
- Live preview using WebsitePreview component
- Quick-start prompt suggestions
- Token usage display
- Error handling with inline messages
- Responsive split-panel layout
- Dark theme matching app aesthetic

### API Response Structure
```typescript
interface GenerationResponse {
  success: boolean;
  data?: PageSchemaType;
  error?: string;
  usage?: { promptTokens, completionTokens, totalTokens };
  model?: string;
  partial?: boolean;
  failedSections?: string[];
}
```


---

## Task: Production Deployment Setup

### Vercel Configuration Patterns

1. **vercel.json Configuration**
   - Use `$schema` for IDE validation
   - Set `maxDuration` per route for long-running operations
   - AI generation needs 60s timeout (default is 10s)
   - Webhooks should be short (10s) to avoid Stripe timeouts

2. **Environment Variables Strategy**
   - Required: DATABASE_URL, NEXTAUTH_SECRET, NEXTAUTH_URL, OPENAI_API_KEY
   - Required for payments: STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRICE_ID
   - Required for multi-tenant: VERCEL_TOKEN, MAIN_DOMAIN
   - Optional: REDIS_URL, VERCEL_TEAM_ID, OPENAI_DEFAULT_MODEL

3. **Database Connection for Serverless**
   - Use connection pooling (pgbouncer) for PostgreSQL
   - Vercel Postgres, Neon, Supabase all support pooling
   - Add `?pgbouncer=true` to connection string
   - Run migrations separately from deployment

4. **Multi-Tenant Domain Setup**
   - Add wildcard domain `*.yourdomain.com` in Vercel
   - Configure DNS CNAME for `*` to `cname.vercel-dns.com`
   - Set MAIN_DOMAIN environment variable
   - Middleware handles subdomain routing

5. **Stripe Webhook Configuration**
   - Create webhook endpoint AFTER deployment
   - URL: `https://yourdomain.com/api/webhooks/stripe`
   - Select specific events, not all events
   - Copy signing secret to STRIPE_WEBHOOK_SECRET

6. **Monitoring Recommendations**
   - Vercel Analytics (built-in, free)
   - Sentry for error tracking (5K errors/month free)
   - Axiom or Datadog for log aggregation
   - UptimeRobot for external monitoring

### Files Created
- `docs/deployment.md` - Comprehensive deployment guide
- `vercel.json` - Vercel project configuration

### Key Configuration
```json
{
  "functions": {
    "app/api/websites/generate/route.ts": {
      "maxDuration": 60
    }
  }
}
```

### Deployment Checklist
- [ ] All environment variables set in Vercel
- [ ] Database migrations run
- [ ] Stripe webhook configured
- [ ] Wildcard domain added
- [ ] Monitoring enabled
- [ ] Health check endpoint verified

### Security Considerations
- NEXTAUTH_SECRET must be 32+ characters
- Use live Stripe keys only in production
- Enable SSL for database connections
- Security headers pre-configured in next.config.ts
- Rate limiting on API routes recommended


---

## Task: E2E Tests with Playwright

### Playwright Configuration Patterns

1. **Port Configuration for Local Development**
   - Use a different port (3001) for tests to avoid conflicts with dev server
   - Set `reuseExistingServer: false` to ensure fresh server for each test run
   - Configure `webServer` to start dev server automatically

2. **Test Fixtures for Authentication**
   - Create custom fixtures using `base.extend<TestFixtures>()`
   - Mock API routes before page navigation
   - Use `page.route()` with full URL for reliable mocking
   - Session mocking requires mocking the API that checks auth, not the session cookie

3. **API Mocking Strategy**
   - Mock at the route level with `page.route('**/api/endpoint', handler)`
   - Use full URL patterns for reliable matching: `http://localhost:3001/api/dashboard`
   - Mock responses must match the actual API response structure
   - Set up mocks before `page.goto()` to catch initial requests

4. **Strict Mode Violations**
   - Playwright enforces strict mode by default
   - Use specific selectors: `getByRole('heading', { name: 'Text', exact: true })`
   - Use `.first()` when multiple matches are expected
   - Prefer role-based selectors over text-based for reliability

5. **Test Organization**
   - Group related tests with `test.describe()`
   - Use `test.beforeEach()` for common setup
   - Create separate test files for each major flow
   - Export mock data from fixtures for consistency

### Files Created
- `playwright.config.ts` - Playwright configuration
- `tests/e2e/fixtures.ts` - Test fixtures and mock data
- `tests/e2e/auth.spec.ts` - Authentication flow tests
- `tests/e2e/generate.spec.ts` - Website generation tests
- `tests/e2e/dashboard.spec.ts` - Dashboard functionality tests

### Key Test Patterns
```typescript
// Custom fixture with API mocks
export const test = base.extend<TestFixtures>({
  authenticatedPage: async ({ page }, use) => {
    await page.route('http://localhost:3001/api/dashboard', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockDashboardResponse),
      });
    });
    await use(page);
  },
});

// Strict mode safe selector
await expect(page.getByRole('heading', { name: 'Your Websites', exact: true }).first()).toBeVisible();
```

### Test Coverage
- Home page navigation
- Dashboard loading and stats display
- Website generation flow
- Error states and loading states
- Session persistence across navigations
- Empty states and limit warnings

### Running Tests
```bash
npx playwright test              # Run all tests
npx playwright test --reporter=list  # List reporter
npx playwright test --ui         # Interactive UI mode
```


---

## Task: API Rate Limiting Implementation

### Rate Limiting Patterns

1. **Sliding Window Algorithm**
   - Store timestamps of each request in an array
   - Filter out expired timestamps on each check
   - More accurate than fixed window (no burst at boundaries)
   - Memory efficient with periodic cleanup

2. **Rate Limit Key Generation**
   - IP-based: Extract from x-forwarded-for, x-real-ip, or cf-connecting-ip headers
   - Tenant-based: Combine IP with tenant ID for per-tenant limits
   - Use key prefixes for namespacing different endpoints

3. **Standard Rate Limit Headers**
   - `X-RateLimit-Limit`: Maximum requests allowed
   - `X-RateLimit-Remaining`: Requests left in current window
   - `X-RateLimit-Reset`: Unix timestamp when limit resets
   - `Retry-After`: Seconds until retry (for 429 responses)

4. **429 Response Structure**
   - Status code: 429 Too Many Requests
   - Include error message with retry time
   - Add all rate limit headers for client awareness
   - JSON body with structured error info

5. **Convenience Functions Pattern**
   - Create endpoint-specific check functions (e.g., `checkRegistrationRateLimit`)
   - Return discriminated union: `{ allowed: true; headers } | { allowed: false; response }`
   - Makes route handler code clean and type-safe

6. **Predefined Configurations**
   - Export `RATE_LIMITS` object with common configurations
   - Registration: 5 req/min (strict, prevents abuse)
   - Generation: 10 req/min (AI is expensive)
   - Checkout: 10 req/min (prevent Stripe API abuse)

### Files Created
- `lib/rate-limit/memory.ts` - In-memory rate limiter with sliding window
- `lib/rate-limit/index.ts` - Utilities, headers, and convenience functions

### Key Functions
- `memoryRateLimiter.check(key, config)` - Check and increment rate limit
- `getClientIp(request)` - Extract client IP from various headers
- `generateRateLimitKey(request, options)` - Create composite key
- `createRateLimitResponse(result)` - Generate 429 response
- `checkRegistrationRateLimit(request)` - Registration endpoint helper
- `checkGenerateRateLimit(request)` - Generation endpoint helper
- `checkCheckoutRateLimit(request)` - Checkout endpoint helper

### Applied To
- `/api/auth/register` - 5 requests per minute per IP
- `/api/websites/generate` - 10 requests per minute per IP/tenant
- `/api/stripe/create-checkout` - 10 requests per minute per IP/tenant

### Security Considerations
- In-memory implementation suitable for single-instance deployments
- For multi-instance, consider Redis-backed rate limiter
- IP spoofing possible without proper proxy configuration
- Consider user-based limiting for authenticated routes



---

## Task: Email Inbox UI Page

### Gmail API Integration Patterns

1. **Email Data Structure Handling**
   - Gmail API returns base64-encoded body data
   - Use `atob()` with URL-safe character replacement (`-` → `+`, `_` → `/`)
   - Parse headers array to extract From, Subject, Date fields
   - Handle multipart messages (text/plain vs text/html)

2. **Email List vs Detail Fetching**
   - List endpoint returns minimal data (id, threadId only)
   - Must fetch each message individually for full details
   - Use `Promise.all()` for parallel fetching (limit to 10 for performance)
   - Consider pagination with `nextPageToken`

3. **Connection Status Management**
   - Check `/api/gmail/status` before fetching emails
   - Handle three states: not configured, not connected, connected
   - Show appropriate UI for each state (connect button vs inbox)

4. **Responsive Email Client Layout**
   - 3-column layout: email list (4 cols), detail (5 cols), AI panel (3 cols)
   - Mobile: stack panels, show/hide based on selection
   - Use `isMobileListVisible` state for mobile navigation

5. **AI Reply Suggestion Pattern**
   - Mock suggestions with different tones (Professional, Friendly, Concise)
   - Panel slides in from right on desktop
   - Each suggestion shows tone label and preview text
   - Click to populate reply textarea

6. **Email Parsing Utilities**
   - `parseHeaders()` - Extract From/Subject/Date from headers array
   - `decodeBase64()` - Handle Gmail's URL-safe base64 encoding
   - `formatDate()` - Smart date formatting (time, yesterday, weekday, date)
   - Handle "Name <email@example.com>" format for sender display

7. **Unread Email Indicators**
   - Check `labelIds` array for "UNREAD" label
   - Visual indicators: bold text, cyan dot, colored avatar
   - Different styling for read vs unread emails

### Files Created
- `app/dashboard/email-inbox/page.tsx` - Full email inbox UI

### Key Features
- Email list with sender avatar, subject, snippet, date
- Email detail panel with reply functionality
- AI reply suggestions panel (mock implementation)
- Connect Gmail button for unconnected users
- Refresh button to reload emails
- Responsive 3-column layout
- Dark theme matching app aesthetic (#0a0a0a, cyan accents)
- Loading skeletons for better UX
- Error handling with inline messages

### API Endpoints Used
- `GET /api/gmail/status` - Check connection status
- `GET /api/gmail/messages` - List emails
- `GET /api/gmail/messages/[id]` - Get email details
- `GET /api/gmail/oauth` - Start OAuth flow

### UI Components
- `ConnectGmailPrompt` - Shown when Gmail not connected
- `EmailListItemComponent` - Individual email in list
- `EmailDetailPanel` - Full email view with reply
- `AIReplyPanel` - AI-generated reply suggestions
- `LoadingSkeleton` - Animated loading placeholders


---

## Task: AI Email Analysis Engine

### Email Analysis Patterns

1. **Intent Classification System**
   - Define clear intent categories: inquiry, complaint, support, sales, feedback, partnership, other
   - Use lower temperature (0.3) for more consistent classification
   - Include confidence score for each classification
   - Support multi-language detection

2. **Structured Information Extraction**
   - Extract topics, questions, action items as arrays
   - Optional fields for products, dates, amounts, contact info
   - Use JSON schema for AI output validation
   - Handle missing/null fields gracefully

3. **Priority and Sentiment Analysis**
   - Priority levels: high (urgent, complaints), medium (standard), low (feedback)
   - Sentiment: positive, neutral, negative, urgent
   - Combine with intent for smart routing
   - `isUrgent()` helper checks priority + sentiment

4. **Thread Context Support**
   - Include previous emails in thread for better context
   - Optional `includeThreadContext` flag in options
   - Thread messages formatted with index and sender

5. **Reply Generation with Multiple Tones**
   - Three tones: professional, friendly, concise
   - Each tone has specific instructions in system prompt
   - Generate all requested tones in single API call
   - Fallback suggestions when AI fails

6. **API Design for Email Analysis**
   - Single endpoint for analysis + reply generation
   - `generateReplies` flag to optionally skip reply generation
   - `replyTones` array to customize which tones to generate
   - Rate limiting using existing `checkGenerateRateLimit`

### Files Created
- `lib/ai/email-agent/analyzer.ts` - Email content analysis
- `lib/ai/email-agent/reply-generator.ts` - AI reply generation
- `lib/ai/email-agent/index.ts` - Module exports
- `app/api/email/analyze/route.ts` - API endpoint

### Key Functions
- `analyzeEmail(email, options)` - Full email analysis
- `analyzeEmailBatch(emails, options)` - Batch processing
- `classifyIntent(email, options)` - Quick intent classification
- `extractActionItems(email, options)` - Extract action items only
- `generateReplySuggestions(email, analysis, options)` - Generate multiple reply tones
- `generateSingleReply(email, analysis, tone, options)` - Single tone reply
- `generateQuickReply(email, tone, options)` - Fast reply without full analysis

### API Usage
```bash
curl -X POST http://localhost:3000/api/email/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "email": {
      "subject": "Question about pricing",
      "body": "Hi, I would like to know more about your Pro plan pricing.",
      "from": "john@example.com",
      "senderName": "John Doe"
    },
    "generateReplies": true,
    "replyTones": ["professional", "friendly"]
  }'
```