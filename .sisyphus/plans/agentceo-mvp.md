# AgentCEO MVP - 工作计划

## TL;DR

> **Quick Summary**: 构建SaaS平台，让非技术创业者通过输入创意自动生成完整网站。MVP聚焦核心价值：AI驱动的网站生成 + 子域名部署 + 单一订阅层级。
> 
> **Deliverables**: 
> - 用户认证 + 多租户系统
> - 3个基础模板（Hero, Features, Contact）
> - AI网站生成引擎（OpenAI集成）
> - Vercel自动部署 + 子域名配置
> - Stripe订阅支付（$49/月单层级）
> - 基础页面访问统计
>
> **Estimated Effort**: Large (2个月，单人开发)
> **Parallel Execution**: YES - 5 waves
> **Critical Path**: Auth → Templates → Generation → Deployment → Payment

---

## Context

### Original Request
用户希望构建一个名为AgentCEO的SaaS平台，让非技术创业者可以：
1. 输入创意想法
2. 自动生成完整网站（包括域名、服务器、支付、邮箱、SEO、产品）
3. 生成AI Agent作为网站CEO（查邮箱、对接客户、寻找融资）

### Interview Summary
**Key Discussions**:
- **技术栈**: Next.js 14+ App Router + TypeScript + PostgreSQL + Prisma + Tailwind CSS + Vercel部署
- **架构**: 模块化单体 + 子域名多租户（共享数据库 + tenant_id隔离）
- **LLM策略**: 多provider抽象层（OpenAI, Claude, Alibaba, Minimax, Google）- MVP仅实现OpenAI
- **测试**: 混合策略（核心业务单元测试 + Agent QA场景）
- **团队**: 单人开发
- **时间**: 2个月快速MVP
- **商业模式**: 订阅制（$19/49/199月）- MVP仅$49单层级

**Research Findings**:
- 项目状态：GREENFIELD（从零开始）
- 第三方集成：Vercel API（部署）、Stripe（支付）、OpenAI（生成）
- 网站生成架构：Schema驱动的React组件生成
- 多租户模式：子域名路由 + tenant_id列隔离（行业标准）
- 常见失败：AI幻觉（Schema约束）、安全漏洞（运行时验证）、租户泄漏（中间件强制过滤）

### Metis Review
**Identified Gaps** (addressed):
- **Timeline Risk**: 2个月太激进，建议削减AI Agent功能到后期
- **Scope Reduction**: 模板从5个减到3个，订阅从3层级减到1层级
- **Technical Risk**: Prisma + Serverless连接池、Vercel API限制、LLM成本控制
- **Dependencies**: 模板系统阻塞生成逻辑，需要清晰的并行策略
- **Edge Cases**: 用户取消生成、LLM返回有害内容、部署静默失败

**Scope Adjustments** (based on Metis):
- ❌ **CUT from MVP**: AI Agent（邮件监控）、高级分析仪表板、多LLM provider UI、多订阅层级
- ✅ **Keep in MVP**: 网站生成、部署、单层级订阅、基础统计

---

## Work Objectives

### Core Objective
在2个月内构建一个可上线的MVP，让用户能够：
1. 注册账号并创建租户
2. 输入创意提示词
3. AI生成基于模板的网站内容
4. 自动部署到Vercel并获得子域名
5. 订阅付费解锁更多生成次数

### Concrete Deliverables
- `/app` - Next.js应用（包含认证、仪表板、生成界面）
- `/lib/db` - Prisma schema + 多租户中间件
- `/lib/ai` - OpenAI集成 + Schema约束生成
- `/lib/vercel` - Vercel API客户端
- `/lib/stripe` - Stripe订阅处理
- `/templates` - 3个基础模板组件
- `/tests` - 单元测试 + Playwright E2E测试

### Definition of Done
- [ ] 用户可注册、登录、创建网站、部署、订阅（完整流程可走通）
- [ ] 生成的网站在子域名可访问
- [ ] Stripe webhook正确处理订阅事件
- [ ] 所有测试通过（单元 + E2E）
- [ ] 部署到生产环境Vercel

### Must Have
- Next.js 14+ App Router架构
- PostgreSQL数据库 + Prisma ORM
- tenant_id在所有查询中强制过滤
- OpenAI API集成（带成本控制）
- Vercel API部署流程
- Stripe订阅支付
- Tailwind CSS样式
- 响应式设计（移动端友好）

### Must NOT Have (Guardrails)
- ❌ AI Agent（邮件监控、草稿响应）- POST-MVP
- ❌ 自定义域名配置 - POST-MVP
- ❌ 多托管提供商 - 仅Vercel
- ❌ 高级SEO工具 - POST-MVP
- ❌ 产品目录生成 - POST-MVP
- ❌ 域名自动注册 - POST-MVP
- ❌ 服务器配置 - 仅serverless
- ❌ 融资寻求Agent - POST-MVP
- ❌ 多订阅层级 - MVP仅$49/月
- ❌ 多LLM provider UI - MVP仅OpenAI
- ❌ 分析仪表板 - 仅简单计数器

---

## Verification Strategy (MANDATORY)

> **ZERO HUMAN INTERVENTION** — ALL verification is agent-executed. No exceptions.

### Test Decision
- **Infrastructure exists**: NO（从零开始）
- **Automated tests**: YES (混合策略)
- **Framework**: Vitest (unit) + Playwright (E2E)
- **Strategy**: 
  - 核心业务逻辑：单元测试（租户隔离、支付webhook、生成逻辑）
  - UI/集成：Playwright E2E场景测试
  - 每个功能：Agent-executed QA场景验证

### QA Policy
Every task MUST include agent-executed QA scenarios.
Evidence saved to `.sisyphus/evidence/task-{N}-{scenario-slug}.{ext}`.

- **Frontend/UI**: Playwright — Navigate, interact, assert DOM, screenshot
- **API/Backend**: Bash (curl) — Send requests, assert status + response
- **Database**: Prisma Studio queries — Verify tenant isolation

---

## Execution Strategy

### Parallel Execution Waves

```
Wave 1 (Week 1-2 — Foundation + Validation):
├── Task 1: Project scaffolding + Prisma setup [quick]
├── Task 2: Multi-tenant schema + middleware [deep]
├── Task 3: NextAuth integration [quick]
├── Task 4: Technology validation spikes (Vercel API limits, Prisma pooling) [deep]
└── Task 5: Basic UI layout + navigation [visual-engineering]

Wave 2 (Week 3-4 — Templates + Generation Core):
├── Task 6: Hero template component [visual-engineering]
├── Task 7: Features template component [visual-engineering]
├── Task 8: Contact template component [visual-engineering]
├── Task 9: Template schema validation system [deep]
├── Task 10: OpenAI integration + cost control [deep]
└── Task 11: Website generation engine [ultrabrain]

Wave 3 (Week 5-6 — Deployment + Preview):
├── Task 12: Vercel API client + deployment flow [deep]
├── Task 13: Subdomain routing middleware [deep]
├── Task 14: Live preview component [visual-engineering]
├── Task 15: Generation UI (prompt input + preview) [visual-engineering]
└── Task 16: Error handling + retry logic [deep]

Wave 4 (Week 7 — Payments + Polish):
├── Task 17: Stripe integration (checkout + webhooks) [deep]
├── Task 18: Subscription tier logic [deep]
├── Task 19: Basic analytics (page views counter) [quick]
└── Task 20: Dashboard UI [visual-engineering]

Wave 5 (Week 8 — Testing + Launch):
├── Task 21: E2E tests (Playwright) [deep]
├── Task 22: Performance optimization [unspecified-high]
├── Task 23: Security audit (tenant isolation) [oracle]
└── Task 24: Production deployment [deep]

Wave FINAL (After ALL tasks — Verification):
├── Task F1: Plan compliance audit (oracle)
├── Task F2: Code quality review (unspecified-high)
├── Task F3: Real E2E QA (unspecified-high + playwright)
└── Task F4: Scope fidelity check (deep)

Critical Path: Task 2 → Task 9 → Task 11 → Task 12 → Task 17 → Task 21 → F1-F4
Parallel Speedup: ~60% faster than sequential
Max Concurrent: 6 (Wave 2)
```

### Dependency Matrix

- **1-5**: — — 6-11, W2
- **9**: 1, 2 — 11, W3
- **11**: 9, 10 — 12, 15, W3
- **12**: 11 — 14, W4
- **17**: 3, 12 — 18, W4
- **21**: 17 — 23, F1

---

## TODOs

> Implementation + Test = ONE Task. Never separate.
> EVERY task MUST have: Recommended Agent Profile + Parallelization info + QA Scenarios.

### Wave 1: Foundation + Validation (Week 1-2)

- [x] 1. **Project Scaffolding + Prisma Setup**

  **What to do**:
  - Initialize Next.js 14+ App Router project with TypeScript
  - Install dependencies: prisma, @prisma/client, next-auth, tailwindcss, vitest, @playwright/test
  - Create Prisma schema with User, Tenant, Website, Subscription models
  - Set up PostgreSQL database connection (use DATABASE_URL env var)
  - Configure Tailwind CSS + postcss + autoprefixer
  - Create folder structure: /app, /lib/db, /lib/ai, /lib/vercel, /lib/stripe, /templates, /tests

  **Must NOT do**:
  - Do NOT create any business logic yet (just scaffolding)
  - Do NOT set up authentication yet (Task 3)
  - Do NOT add complex Prisma relations yet (Task 2)

  **Recommended Agent Profile**:
  - **Category**: `quick`
    - Reason: Standard project initialization, well-documented process
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES (with Tasks 2, 3, 4)
  - **Parallel Group**: Wave 1
  - **Blocks**: Tasks 6-11 (need Prisma setup)
  - **Blocked By**: None (can start immediately)

  **References**:
  - `npx create-next-app@latest --typescript --tailwind --app` - Next.js 14 initialization
  - `npx prisma init --datasource-provider postgresql` - Prisma setup command
  - https://www.prisma.io/docs/getting-started/setup-prisma/start-from-scratch/relational-databases-typescript-postgresql - Prisma PostgreSQL setup guide

  **Acceptance Criteria**:
  - [ ] `package.json` exists with all dependencies
  - [ ] `prisma/schema.prisma` exists with basic models
  - [ ] `app/layout.tsx` exists with Tailwind setup
  - [ ] `npm run dev` starts Next.js dev server successfully
  - [ ] `npx prisma db push` creates tables in PostgreSQL

  **QA Scenarios**:
  ```
  Scenario: Verify project structure
    Tool: Bash
    Steps:
      1. ls -la | grep -E "package.json|prisma|app"
      2. cat package.json | grep -E "next|prisma|tailwind"
      3. npm run dev &
      4. sleep 5
      5. curl http://localhost:3000 | grep "Next.js"
      6. pkill -f "next dev"
    Expected Result: All files exist, dev server starts, page loads
    Evidence: .sisyphus/evidence/task-01-structure.txt
  ```

  **Commit**: YES (Wave 1)
  - Message: `feat(core): initialize Next.js + Prisma + Tailwind`
  - Files: package.json, prisma/schema.prisma, app/layout.tsx, tailwind.config.ts

---
- [x] 2. **Multi-Tenant Schema + Middleware**
- [ ] 2. **Multi-Tenant Schema + Middleware**

  **What to do**:
  - Extend Prisma schema:
    - Tenant model (id, slug, name, createdAt)
    - User model (id, email, passwordHash, tenantId, role, createdAt)
    - Website model (id, tenantId, prompt, status, subdomain, createdAt)
    - Subscription model (id, tenantId, stripeCustomerId, status, createdAt)
  - Add tenant_id foreign key to ALL tenant-scoped models
  - Create Prisma middleware that automatically adds `where: { tenantId }` to all queries
  - Create TenantContext helper class for resolving tenant from request
  - Write unit tests for tenant isolation middleware

  **Must NOT do**:
  - Do NOT implement authentication (Task 3)
  - Do NOT create API routes yet (just database layer)
  - Do NOT skip the middleware - this is CRITICAL for security

  **Recommended Agent Profile**:
  - **Category**: `deep`
    - Reason: Critical security component requiring careful design
  - **Skills**: []

  **Parallelization**:
  - **Can Run In Parallel**: YES (with Tasks 1, 3, 4)
  - **Parallel Group**: Wave 1
  - **Blocks**: Tasks 6-11, 17 (need tenant isolation)
  - **Blocked By**: Task 1 (need Prisma setup)

  **References**:
  - `prisma/schema.prisma` - Extend existing schema with tenant models
  - https://www.prisma.io/docs/concepts/components/prisma-client/middleware - Prisma middleware docs
  - WorkOS multi-tenant guide: https://workos.com/blog/developers-guide-saas-multi-tenant-architecture

  **Acceptance Criteria**:
  - [ ] Prisma schema has Tenant, User, Website, Subscription models with tenant_id relations
  - [ ] Prisma middleware exists in `lib/db/middleware.ts`
  - [ ] Middleware test exists in `tests/unit/db/middleware.test.ts`
  - [ ] Test verifies cross-tenant query returns empty result
  - [ ] `npx prisma migrate dev --name add-tenant-models` succeeds

  **QA Scenarios**:
  ```
  Scenario: Verify tenant isolation in database
    Tool: Bash (psql)
    Steps:
      1. INSERT INTO tenants (id, slug, name) VALUES ('t1', 'tenant1', 'Tenant 1'), ('t2', 'tenant2', 'Tenant 2');
      2. INSERT INTO websites (id, tenant_id, prompt) VALUES ('w1', 't1', 'test'), ('w2', 't2', 'test');
      3. Run Prisma query with tenantId='t1': db.website.findMany()
      4. Assert result has only w1
    Expected Result: Query with tenant1 only returns tenant1's website
    Evidence: .sisyphus/evidence/task-02-isolation.txt
  ```

  **Commit**: YES (Wave 1)
  - Message: `feat(core): add multi-tenant schema and isolation middleware`
  - Files: prisma/schema.prisma, lib/db/middleware.ts, tests/unit/db/middleware.test.ts

---

- [x] 3. **NextAuth Integration**
  **What to do**: Configure NextAuth with email/password, JWT sessions, tenant resolution
  **Parallelization**: Wave 1 parallel, blocks Tasks 17+
  **Acceptance**: User can register/login, tenant_id in JWT
  **QA**: POST /api/auth/register → 200 with user object

- [x] 4. **Technology Validation Spikes**
  **What to do**: Test Prisma pooling, Vercel API limits, OpenAI costs
  **Parallelization**: Wave 1 parallel
  **Acceptance**: Findings in `docs/tech-validation.md`

- [x] 5. **Basic UI Layout + Navigation**
  **What to do**: Responsive layout, navigation header, mobile menu
  **Parallelization**: Wave 1 parallel
  **Acceptance**: Responsive at 375px/768px/1440px
  **QA**: Playwright screenshots at 3 viewports

### Wave 2: Templates + Generation (Week 3-4)

- [x] 6. **Hero Template** - Build with title, subtitle, CTA, responsive
- [x] 7. **Features Template** - Grid with 3-6 feature cards
- [x] 8. **Contact Template** - Form with validation
- [x] 9. **Template Schema Validation** - Zod schemas for all templates
- [x] 10. **OpenAI Integration** - Client with cost control, limits
- [x] 11. **Website Generation Engine** - Prompt → schema → template pipeline
- [x] 9. **Template Schema Validation** - Zod schemas for all templates
- [x] 10. **OpenAI Integration** - Client with cost control, limits
- [ ] 11. **Website Generation Engine** - Prompt → schema → template pipeline
- [ ] 10. **OpenAI Integration** - Client with cost control, limits
- [ ] 11. **Website Generation Engine** - Prompt → schema → template pipeline
- [ ] 9. **Template Schema Validation** - Zod schemas for all templates
- [ ] 10. **OpenAI Integration** - Client with cost control, limits
- [ ] 11. **Website Generation Engine** - Prompt → schema → template pipeline

- [x] 6. **Hero Template** - Build with title, subtitle, CTA, responsive
- [x] 7. **Features Template** - Grid with 3-6 feature cards
- [ ] 8. **Contact Template** - Form with validation

- [x] 6. **Hero Template** - Build with title, subtitle, CTA, responsive
- [ ] 7. **Features Template** - Grid with 3-6 feature cards
- [ ] 8. **Contact Template** - Form with validation

- [ ] 6. **Hero Template** - Build with title, subtitle, CTA, responsive
- [ ] 7. **Features Template** - Grid with 3-6 feature cards
- [ ] 8. **Contact Template** - Form with validation
- [ ] 9. **Template Schema Validation** - Zod schemas for all templates
- [ ] 10. **OpenAI Integration** - Client with cost control, limits
- [ ] 11. **Website Generation Engine** - Prompt → schema → template pipeline

### Wave 3: Deployment (Week 5-6)

- [x] 12. **Vercel API Client** - Deploy projects, poll status
- [x] 13. **Subdomain Routing** - Extract subdomain, serve tenant site
- [x] 14. **Live Preview** - IFrame preview component
- [x] 15. **Generation UI** - Prompt input, generate button, preview
- [x] 16. **Error Handling** - Error boundaries, retry logic
- [x] 13. **Subdomain Routing** - Extract subdomain, serve tenant site
- [x] 14. **Live Preview** - IFrame preview component
- [x] 15. **Generation UI** - Prompt input, generate button, preview
- [ ] 16. **Error Handling** - Error boundaries, retry logic
- [x] 13. **Subdomain Routing** - Extract subdomain, serve tenant site
- [x] 14. **Live Preview** - IFrame preview component
- [ ] 15. **Generation UI** - Prompt input, generate button, preview
- [ ] 16. **Error Handling** - Error boundaries, retry logic
- [x] 13. **Subdomain Routing** - Extract subdomain, serve tenant site
- [ ] 14. **Live Preview** - IFrame preview component
- [ ] 15. **Generation UI** - Prompt input, generate button, preview
- [ ] 16. **Error Handling** - Error boundaries, retry logic
- [ ] 13. **Subdomain Routing** - Extract subdomain, serve tenant site
- [ ] 14. **Live Preview** - IFrame preview component
- [ ] 15. **Generation UI** - Prompt input, generate button, preview
- [ ] 16. **Error Handling** - Error boundaries, retry logic

- [ ] 12. **Vercel API Client** - Deploy projects, poll status
- [ ] 13. **Subdomain Routing** - Extract subdomain, serve tenant site
- [ ] 14. **Live Preview** - IFrame preview component
- [ ] 15. **Generation UI** - Prompt input, generate button, preview
- [ ] 16. **Error Handling** - Error boundaries, retry logic

### Wave 4: Payments (Week 7)

- [x] 17. **Stripe Integration** - Checkout + webhooks
- [x] 18. **Subscription Logic** - Tier checks, limit enforcement
- [x] 19. **Basic Analytics** - Page view counter
- [x] 20. **Dashboard UI** - Show websites, stats, subscription
- [x] 18. **Subscription Logic** - Tier checks, limit enforcement
- [x] 19. **Basic Analytics** - Page view counter
- [ ] 20. **Dashboard UI** - Show websites, stats, subscription
- [x] 18. **Subscription Logic** - Tier checks, limit enforcement
- [ ] 19. **Basic Analytics** - Page view counter
- [ ] 20. **Dashboard UI** - Show websites, stats, subscription
- [ ] 18. **Subscription Logic** - Tier checks, limit enforcement
- [ ] 19. **Basic Analytics** - Page view counter
- [ ] 20. **Dashboard UI** - Show websites, stats, subscription

- [ ] 17. **Stripe Integration** - Checkout + webhooks
- [ ] 18. **Subscription Logic** - Tier checks, limit enforcement
- [ ] 19. **Basic Analytics** - Page view counter
- [ ] 20. **Dashboard UI** - Show websites, stats, subscription

### Wave 5: Testing + Launch (Week 8)

- [x] 21. **E2E Tests** - Playwright tests for all flows
- [x] 22. **Performance Optimization** - Caching, Lighthouse >90
- [x] 23. **Security Audit** - Tenant isolation, XSS, CSRF tests
- [x] 24. **Production Deployment** - Vercel prod setup, monitoring

- [x] 21. **E2E Tests** - Playwright tests for all flows
- [x] 22. **Performance Optimization** - Caching, Lighthouse >90
- [x] 23. **Security Audit** - Tenant isolation, XSS, CSRF tests
- [ ] 24. **Production Deployment** - Vercel prod setup, monitoring

- [x] 21. **E2E Tests** - Playwright tests for all flows
- [ ] 22. **Performance Optimization** - Caching, Lighthouse >90
- [ ] 23. **Security Audit** - Tenant isolation, XSS, CSRF tests
- [ ] 24. **Production Deployment** - Vercel prod setup, monitoring

- [ ] 21. **E2E Tests** - Playwright tests for all flows
- [ ] 22. **Performance Optimization** - Caching, Lighthouse >90
- [ ] 23. **Security Audit** - Tenant isolation, XSS, CSRF tests
- [ ] 24. **Production Deployment** - Vercel prod setup, monitoring

---


> 4 review agents run in PARALLEL. ALL must APPROVE. Rejection → fix → re-run.

- [ ] F1. **Plan Compliance Audit** — `oracle`
  Read the plan end-to-end. For each "Must Have": verify implementation exists. For each "Must NOT Have": search codebase for forbidden patterns. Check evidence files exist. Compare deliverables against plan.
  Output: `Must Have [N/N] | Must NOT Have [N/N] | Tasks [N/N] | VERDICT: APPROVE/REJECT`

- [ ] F2. **Code Quality Review** — `unspecified-high`
  Run `tsc --noEmit` + linter + `npm test`. Review all changed files for: `as any`/`@ts-ignore`, empty catches, console.log in prod, unused imports. Check AI slop patterns.
  Output: `Build [PASS/FAIL] | Lint [PASS/FAIL] | Tests [N pass/N fail] | Files [N clean/N issues] | VERDICT`

- [ ] F3. **Real E2E QA** — `unspecified-high` + `playwright`
  Execute EVERY QA scenario from EVERY task — follow exact steps, capture evidence. Test integration across tasks. Test edge cases. Save to `.sisyphus/evidence/final-qa/`.
  Output: `Scenarios [N/N pass] | Integration [N/N] | Edge Cases [N tested] | VERDICT`

- [ ] F4. **Scope Fidelity Check** — `deep`
  For each task: read "What to do", read actual diff. Verify 1:1 — everything in spec was built, nothing beyond spec was built. Check "Must NOT do" compliance.
  Output: `Tasks [N/N compliant] | Contamination [CLEAN/N issues] | VERDICT`

---

## Commit Strategy

- **Wave 1**: `feat(core): project setup and multi-tenant foundation` — prisma/schema.prisma, lib/db/middleware.ts, app/api/auth/[...nextauth]/route.ts
- **Wave 2**: `feat(templates): add 3 base templates + generation engine` — templates/*.tsx, lib/ai/generator.ts, lib/ai/openai.ts
- **Wave 3**: `feat(deployment): vercel integration and subdomain routing` — lib/vercel/client.ts, lib/middleware/subdomain.ts, app/preview/page.tsx
- **Wave 4**: `feat(payments): stripe subscription + dashboard` — lib/stripe/client.ts, app/api/webhooks/stripe/route.ts, app/dashboard/page.tsx
- **Wave 5**: `test(e2e): comprehensive test suite` — tests/e2e/*.spec.ts, tests/unit/*.test.ts
- **Pre-commit**: `npm run lint && npm run test:unit`

---

## Success Criteria

### Verification Commands
```bash
# Auth flow
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"Test123!"}'
# Expected: {"user":{"id":"...","tenantId":"..."},"token":"..."}

# Website generation
curl -X POST http://localhost:3000/api/websites/generate \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"prompt":"AI fitness app landing page"}'
# Expected: {"websiteId":"...","status":"generating"}

# Deployment status
curl http://localhost:3000/api/websites/{id}/status
# Expected: {"status":"deployed","url":"https://fitness-app.agentceo.com"}

# Subscription
curl -X POST http://localhost:3000/api/subscription/create-checkout
# Expected: {"checkoutUrl":"https://checkout.stripe.com/..."}
```

### Final Checklist
- [ ] All "Must Have" present
- [ ] All "Must NOT Have" absent
- [ ] All unit tests pass
- [ ] All E2E tests pass
- [ ] User can complete: Register → Generate → Deploy → Subscribe
- [ ] Generated sites accessible on subdomains
- [ ] Stripe webhooks correctly processed
- [ ] Tenant isolation verified (no cross-tenant data leaks)
- [ ] Production deployed to Vercel
- [ ] Evidence files captured for all QA scenarios