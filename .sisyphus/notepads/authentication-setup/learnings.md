# Authentication Setup Learnings

## Key Takeaways

### 1. NextAuth.js v4 Configuration
- Used NextAuth v4 (next-auth@4.24.13) with CredentialsProvider
- JWT session strategy required for credentials authentication
- Must set `session: { strategy: "jwt" }` explicitly

### 2. Multi-tenancy with JWT
- Added `tenantId` to JWT token via jwt callback
- Added `tenantId` to session via session callback
- Type augmentation required in next-env.d.ts for proper TypeScript support

### 3. Registration Endpoint
- Created `/api/auth/register` endpoint
- Hashes password with bcrypt (bcryptjs)
- Auto-creates tenant if not provided via subdomain
- Creates user linked to tenant

### 4. Prisma Version Issues
- Initially tried Prisma 7 but had issues with client configuration
- Downgraded to Prisma 6 for stable library engine type
- Prisma 6 works with traditional `url = env("DATABASE_URL")` in schema

### 5. TypeScript Type Augmentation
- Used module augmentation in next-env.d.ts to extend Session and JWT types
- Avoided using side-effect imports that Turbopack had issues with

## Files Created/Modified
- `lib/auth/config.ts` - NextAuth configuration
- `app/api/auth/[...nextauth]/route.ts` - NextAuth API route
- `app/api/auth/register/route.ts` - Registration endpoint
- `lib/db/index.ts` - Prisma client singleton
- `prisma/schema.prisma` - Fixed for Prisma 6

## Dependencies Added
- bcryptjs
- @types/bcryptjs
