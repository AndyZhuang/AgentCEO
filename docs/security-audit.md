# Security Audit Report

**Date:** March 13, 2026  
**Scope:** Multi-tenant SaaS application security review  
**Status:** READ-ONLY audit (no code changes made)

---

## Executive Summary

This security audit reviewed the AgentCEO codebase focusing on three critical areas for multi-tenant SaaS applications:

1. **Tenant Isolation** - Data separation between tenants
2. **XSS Vulnerabilities** - Cross-site scripting prevention
3. **CSRF Protection** - Cross-site request forgery prevention

### Overall Risk Assessment

| Category | Risk Level | Status |
|----------|------------|--------|
| Tenant Isolation | **MEDIUM** | Partially implemented |
| XSS Prevention | **LOW** | Well implemented |
| CSRF Protection | **HIGH** | Not implemented |
| Sensitive Data Exposure | **MEDIUM** | Some concerns |
| Input Validation | **MEDIUM** | Partially implemented |
| Rate Limiting | **MEDIUM** | Missing on API routes |

---

## 1. Tenant Isolation Analysis

### 1.1 Prisma Middleware Implementation

**File:** `lib/db/middleware.ts`

#### Strengths

- Well-designed Prisma client extension for tenant isolation
- Automatic `tenantId` injection into queries (read and write operations)
- Safety fallback: returns empty results when no tenant context exists
- Super admin bypass capability for administrative operations
- Covers all CRUD operations: find, create, update, delete, upsert

#### Critical Findings

**FINDING T1: Inconsistent Use of Tenant-Scoped Client**

The tenant-scoped Prisma client extension is NOT consistently used across the codebase. Several files use the raw `prisma` client without tenant filtering:

```typescript
// middleware.ts - Uses raw prisma client
const tenant = await prisma.tenant.findUnique({
  where: { slug: subdomain },
  select: { id: true, slug: true, name: true },
})

// lib/middleware/subdomain.ts - Uses raw prisma client
const tenant = await prisma.tenant.findUnique({
  where: { slug: subdomain },
  select: { id: true, slug: true, name: true },
})
```

**Risk:** While these specific queries are on the `Tenant` model (not tenant-scoped), the pattern shows inconsistent security practices.

**Recommendation:** Create a centralized database access layer that enforces tenant context for all operations.

---

**FINDING T2: JWT Token Decoded Without Signature Verification**

**File:** `lib/db/tenant-context.ts` (lines 143-160)

```typescript
function extractTenantFromToken(request: Request): string | null {
  // ...
  // Note: This does NOT verify the signature - that should be done by auth middleware
  const payload = decodeJwtPayload(token)
  // ...
}

function decodeJwtPayload(token: string): Record<string, unknown> | null {
  // Decodes JWT payload WITHOUT verifying signature
  const decoded = Buffer.from(payload, 'base64url').toString('utf-8')
  return JSON.parse(decoded)
}
```

**Risk:** An attacker could forge a JWT token with an arbitrary `tenantId` claim. While NextAuth verifies tokens for authenticated routes, this function is used in tenant resolution which could lead to tenant confusion.

**Recommendation:** 
1. Verify JWT signatures before extracting claims
2. Use NextAuth's session verification instead of manual JWT decoding
3. Never trust tenant ID from unverified tokens

---

**FINDING T3: Tenant Cache Without Invalidation**

**File:** `lib/middleware/subdomain.ts` (lines 90-125)

```typescript
const tenantCache = new Map<string, TenantCache>()
const CACHE_TTL = 60 * 1000 // 60 seconds

export async function resolveTenantFromSubdomain(subdomain: string) {
  const cached = tenantCache.get(subdomain)
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL) {
    return cached
  }
  // ...
}
```

**Risk:** 
- In-memory cache is not shared across serverless instances
- No cache invalidation when tenant is deleted or modified
- Potential for stale data leading to wrong tenant resolution

**Recommendation:** Use Redis or similar distributed cache with proper invalidation hooks.

---

**FINDING T4: Header-Based Tenant ID Trust**

**File:** `app/[subdomain]/page.tsx` (lines 47-51)

```typescript
const headersList = await headers()
const tenantId = headersList.get('x-tenant-id')

let tenant = tenantId ? { id: tenantId, name: tenantName || subdomain, slug: subdomain } : null
```

**Risk:** Headers set by middleware are trusted without re-verification. If middleware is bypassed or misconfigured, incorrect tenant data could be used.

**Recommendation:** Always verify tenant ID from headers against the database before use.

---

### 1.2 Models Requiring Tenant Isolation

The following models are correctly identified as tenant-scoped:

```typescript
const TENANT_SCOPED_MODELS = ['User', 'Website', 'Subscription']
```

**Gap Analysis:**
- `Tenant` model is NOT tenant-scoped (correct - it defines the tenant)
- Consider if any other models need tenant isolation

---

## 2. XSS Vulnerability Analysis

### 2.1 Template Components

**Files Reviewed:**
- `templates/Hero.tsx`
- `templates/Features.tsx`
- `templates/Contact.tsx`
- `app/[subdomain]/page.tsx`

#### Strengths

- **No `dangerouslySetInnerHTML` usage found** - React's default escaping is used throughout
- User-generated content is rendered through JSX expressions which auto-escape
- AI-generated content is validated with Zod schemas before rendering

#### Findings

**FINDING X1: User-Generated URLs Not Validated**

**File:** `templates/Hero.tsx` (lines 219-220, 252-253)

```typescript
<Link href={ctaLink} ...>
<Link href={secondaryCtaLink} ...>
```

**Risk:** If `ctaLink` or `secondaryCtaLink` contain `javascript:` URLs, they could execute arbitrary JavaScript when clicked.

**Recommendation:** Validate URLs to ensure they are:
1. Relative paths (starting with `/`)
2. Absolute HTTP/HTTPS URLs
3. Reject `javascript:`, `data:`, and other dangerous schemes

---

**FINDING X2: Background Image URL Injection**

**File:** `templates/Hero.tsx` (line 127)

```typescript
style={{ backgroundImage: `url(${backgroundImage})` }}
```

**Risk:** While CSS `url()` has limited XSS potential, malformed URLs could cause issues. The Zod schema validates URLs but doesn't prevent all edge cases.

**Recommendation:** Sanitize and validate image URLs server-side before storing.

---

**FINDING X3: AI-Generated Content Rendering**

**File:** `app/[subdomain]/page.tsx` (lines 158-228)

AI-generated content is rendered directly from the database:

```typescript
<h1>{content.hero.title || tenantName}</h1>
<p>{content.hero.subtitle}</p>
```

**Risk:** While React escapes this content, if the AI generates malicious content that gets stored, it could be rendered to all visitors.

**Mitigation in place:** Zod schema validation limits string lengths and validates formats.

**Recommendation:** Add content sanitization before storage using a library like `DOMPurify` for any HTML content.

---

### 2.2 Input Validation

**File:** `lib/ai/schemas.ts`

The Zod schemas provide good input validation:

```typescript
title: z.string().min(1, "Title is required").max(100, "Title too long")
subtitle: z.string().max(200, "Subtitle too long").optional()
accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/, "Invalid hex color").optional()
```

**Strengths:**
- String length limits prevent DoS via large inputs
- Regex validation for colors prevents injection
- Email validation for contact fields
- URL validation for background images

---

## 3. CSRF Protection Analysis

### 3.1 Current State

**FINDING C1: No CSRF Protection Implemented**

The codebase does not implement CSRF (Cross-Site Request Forgery) protection:

- No CSRF tokens in forms
- No `SameSite` cookie configuration visible
- No origin/referer validation on state-changing requests

### 3.2 Affected Endpoints

All POST endpoints are vulnerable to CSRF:

| Endpoint | Risk | Impact |
|----------|------|--------|
| `POST /api/auth/register` | HIGH | Account creation without user consent |
| `POST /api/websites/generate` | HIGH | Unauthorized website generation |
| `POST /api/stripe/create-checkout` | HIGH | Unauthorized payment initiation |
| `POST /api/analytics` | MEDIUM | Fake analytics data injection |

### 3.3 Partial Protection

NextAuth provides some inherent CSRF protection:
- Session-based authentication (not cookie-based)
- JWT tokens are bound to the session

However, this is NOT sufficient for:
- Actions taken by authenticated users from malicious sites
- API endpoints that don't use NextAuth session

### 3.4 Recommendations

1. **Implement CSRF tokens** for all state-changing operations
2. **Set SameSite=Strict** on session cookies
3. **Validate Origin/Referer headers** on API routes
4. **Use NextAuth's built-in CSRF protection** for session-based routes

---

## 4. Sensitive Data Exposure

### 4.1 Authentication Data

**FINDING S1: Password Hash in User Queries**

**File:** `lib/auth/config.ts` (lines 22-25)

```typescript
const user = await prisma.user.findUnique({
  where: { email: credentials.email },
  include: { tenant: true },
});
```

While `passwordHash` is not returned to the client, it's loaded into memory during authentication. This is acceptable but should be explicit:

**Recommendation:** Use `select` instead of `include` to explicitly exclude sensitive fields:

```typescript
const user = await prisma.user.findUnique({
  where: { email: credentials.email },
  select: {
    id: true,
    email: true,
    name: true,
    passwordHash: true, // Only for verification
    tenantId: true,
    tenant: { id: true, slug: true, name: true }
  }
});
```

---

**FINDING S2: Verbose Error Messages**

**File:** `app/api/auth/register/route.ts` (lines 25-30)

```typescript
if (existingUser) {
  return NextResponse.json(
    { error: "User already exists" },
    { status: 400 }
  );
}
```

**Risk:** Revealing whether an email is registered can help attackers enumerate accounts.

**Recommendation:** Use generic messages like "Registration failed" or implement email verification.

---

**FINDING S3: Tenant ID in Client Responses**

Multiple API endpoints return `tenantId` in responses:

```typescript
// app/api/auth/register/route.ts
return NextResponse.json({
  id: user.id,
  tenantId: user.tenantId, // Exposed to client
  // ...
});
```

**Risk:** While not directly exploitable, exposing internal IDs can aid attackers in reconnaissance.

**Recommendation:** Consider using opaque identifiers or not exposing tenant IDs to clients.

---

### 4.2 Environment Variables

**File:** `lib/stripe/client.ts`

Good practice - required environment variables are validated at startup:

```typescript
if (!stripeSecretKey) {
  throw new Error("STRIPE_SECRET_KEY is required in environment variables");
}
```

---

## 5. Input Validation & Sanitization

### 5.1 Registration Endpoint

**File:** `app/api/auth/register/route.ts`

**FINDING I1: Weak Subdomain Validation**

```typescript
if (subdomain) {
  tenant = await prisma.tenant.upsert({
    where: { slug: subdomain },
    // ...
  });
}
```

**Risk:** No validation on subdomain format. Users could potentially:
- Use reserved subdomains (though middleware checks this)
- Use special characters that could cause issues
- Create confusingly similar subdomains

**Recommendation:** Validate subdomain format:
```typescript
const SUBDOMAIN_REGEX = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;
if (subdomain && !SUBDOMAIN_REGEX.test(subdomain)) {
  return NextResponse.json({ error: "Invalid subdomain format" }, { status: 400 });
}
```

---

**FINDING I2: No Password Strength Requirements**

```typescript
const { email, password, name, subdomain } = body;
// No password validation
const passwordHash = await bcrypt.hash(password, 12);
```

**Recommendation:** Implement password strength requirements:
- Minimum length (e.g., 8 characters)
- Complexity requirements
- Check against common passwords

---

### 5.2 Website Generation Endpoint

**File:** `app/api/websites/generate/route.ts`

Good validation in place:

```typescript
if (!prompt || typeof prompt !== "string") {
  return NextResponse.json({ error: "Prompt is required..." }, { status: 400 });
}
if (prompt.trim().length < 10) {
  return NextResponse.json({ error: "Prompt must be at least 10 characters" }, { status: 400 });
}
if (prompt.length > 5000) {
  return NextResponse.json({ error: "Prompt must be less than 5000 characters" }, { status: 400 });
}
```

---

## 6. Rate Limiting

### 6.1 Current Implementation

**FINDING R1: No API Rate Limiting**

Rate limiting is only implemented for OpenAI API calls (`lib/ai/openai.ts`), not for application API routes.

**Affected Endpoints:**
- `/api/auth/register` - Could be abused for account creation spam
- `/api/websites/generate` - Could exhaust AI generation quota
- `/api/analytics` - Could be spammed to inflate metrics

### 6.2 Recommendations

1. Implement rate limiting middleware for all API routes
2. Use IP-based and user-based rate limiting
3. Consider using Redis for distributed rate limiting
4. Implement different limits for authenticated vs anonymous users

---

## 7. Security Headers

### 7.1 Missing Security Headers

The application should implement the following security headers:

```
Content-Security-Policy: default-src 'self'; ...
X-Content-Type-Options: nosniff
X-Frame-Options: DENY
X-XSS-Protection: 1; mode=block
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: ...
```

**Recommendation:** Add security headers in `next.config.ts` or middleware.

---

## 8. Webhook Security

### 8.1 Stripe Webhook

**File:** `app/api/webhooks/stripe/route.ts`

**Strengths:**
- Webhook signature verification is properly implemented
- Raw body is used for signature verification
- Proper error handling

```typescript
const event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
```

This is a good implementation and should be maintained.

---

## Summary of Recommendations

### Critical (Fix Immediately)

1. **Implement CSRF protection** for all state-changing API endpoints
2. **Verify JWT signatures** before extracting tenant claims
3. **Add rate limiting** to prevent abuse

### High Priority

4. **Validate subdomain format** in registration
5. **Implement password strength requirements**
6. **Add security headers** to all responses
7. **Use tenant-scoped Prisma client** consistently

### Medium Priority

8. **Sanitize user-generated URLs** to prevent javascript: schemes
9. **Use distributed cache** for tenant resolution
10. **Reduce information leakage** in error messages
11. **Add content sanitization** for AI-generated content

### Low Priority

12. **Use opaque identifiers** instead of exposing internal IDs
13. **Implement email verification** for registration
14. **Add audit logging** for security-sensitive operations

---

## Conclusion

The AgentCEO codebase has a solid foundation for tenant isolation through Prisma middleware, but the implementation is inconsistent. XSS prevention is well-handled through React's default escaping and Zod validation. The most critical gap is the complete absence of CSRF protection, which should be addressed immediately.

The security posture can be significantly improved by:
1. Consistently applying tenant isolation patterns
2. Adding CSRF protection
3. Implementing rate limiting
4. Strengthening input validation

---

*This audit was conducted as a READ-ONLY review. No code changes were made.*