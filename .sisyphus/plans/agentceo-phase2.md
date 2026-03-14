# AgentCEO Phase 2 - POST-MVP 扩展计划

## TL;DR

> **Quick Summary**: 在MVP基础上扩展核心功能，提升产品竞争力。Phase 2聚焦三大方向：多LLM支持、多订阅层级、AI Agent邮件助手。
> 
> **Deliverables**: 
> - 多LLM Provider抽象层（OpenAI, Claude, Alibaba, Minimax, Google）
> - 三档订阅体系（$19/月基础 + $49/月专业 + $199/月企业）
> - AI邮件助手（自动监控、智能回复草稿）
>
> **Estimated Effort**: Large (6-8周，单人开发)
> **Parallel Execution**: YES - 3 independent tracks
> **Critical Path**: Track A (多LLM) → Track C (AI Agent依赖LLM)

---

## Context

### MVP完成状态

MVP已成功交付以下功能：
- ✅ 用户认证 + 多租户系统
- ✅ 3个基础模板（Hero, Features, Contact）
- ✅ AI网站生成引擎（仅OpenAI）
- ✅ Vercel自动部署 + 子域名配置
- ✅ Stripe订阅支付（仅$49/月单层级）
- ✅ 基础页面访问统计
- ✅ E2E测试 + 生产部署配置

### Phase 2 目标

基于用户反馈和市场分析，Phase 2聚焦：
1. **降低成本风险** - 多LLM支持，避免OpenAI单点依赖
2. **扩大市场覆盖** - 多订阅层级满足不同用户需求
3. **差异化竞争** - AI邮件助手作为核心卖点

### 技术债务清理

Phase 2开始前，建议先处理：
- [ ] 添加Redis分布式缓存配置
- [ ] 完善API rate limiting
- [ ] 添加更多E2E测试覆盖

---

## Work Objectives

### Core Objective

在MVP基础上，Phase 2要实现：
1. 用户可选择不同LLM Provider生成网站
2. 用户可根据需求选择不同订阅层级
3. Pro及以上用户可使用AI邮件助手

### Concrete Deliverables

**Track A: 多LLM Provider**
- `/lib/ai/providers/` - 统一的LLM抽象层
- `/app/settings/llm/` - LLM Provider配置UI

**Track B: 多订阅层级**
- 更新 `/lib/subscription/tiers.ts` - 三档层级
- 更新 `/lib/stripe/` - 多价格ID处理
- 更新 `/app/pricing/` - 价格展示UI

**Track C: AI邮件助手**
- `/lib/ai/email-agent/` - 邮件处理逻辑
- `/app/dashboard/email-inbox/` - 邮件收件箱UI
- `/lib/integrations/email/` - 邮件服务集成

### Definition of Done

- [ ] 用户可在设置中选择LLM Provider
- [ ] 三个订阅层级在Stripe正确配置
- [ ] AI邮件助手可连接Gmail/Outlook
- [ ] 所有新功能有E2E测试覆盖
- [ ] 更新文档和部署配置

---

## Execution Strategy

### Parallel Tracks

```
Track A (Week 1-3 — Multi-LLM Provider):
├── A1: LLM Provider抽象接口设计 [deep]
├── A2: OpenAI适配器（重构现有代码） [quick]
├── A3: Claude适配器 [deep]
├── A4: Alibaba/Minimax适配器 [deep]
├── A5: Google Gemini适配器 [deep]
├── A6: Provider选择UI + 设置页 [visual-engineering]
└── A7: 多LLM集成测试 [deep]

Track B (Week 1-2 — Multi-Tier Subscription):
├── B1: 订阅层级数据结构重构 [quick]
├── B2: Stripe多价格ID配置 [quick]
├── B3: 订阅升级/降级逻辑 [deep]
├── B4: Pricing页面UI更新 [visual-engineering]
└── B5: 订阅变更E2E测试 [deep]

Track C (Week 3-6 — AI Email Agent):
├── C1: Gmail API集成 [deep]
├── C2: Outlook API集成 [deep]
├── C3: 邮件收件箱UI [visual-engineering]
├── C4: AI邮件分析引擎 [ultrabrain]
├── C5: 回复草稿生成 [deep]
├── C6: 邮件监控调度 [deep]
└── C7: AI Agent E2E测试 [deep]

Track D (Week 7-8 — Final Integration):
├── D1: 功能集成测试 [deep]
├── D2: 性能优化 [unspecified-high]
├── D3: 安全审计 [oracle]
├── D4: 文档更新 [writing]
└── D5: 生产部署验证 [deep]
```

### Dependency Matrix

```
Track A (Multi-LLM):
  - A1 → A2, A3, A4, A5 (接口设计阻塞所有适配器)
  - A2-A5 → A6 (所有适配器完成后开发UI)
  - A6 → A7

Track B (Multi-Tier):
  - B1 → B2, B3
  - B2, B3 → B4
  - B4 → B5

Track C (AI Agent):
  - A7 → C4 (多LLM完成后才能使用AI Agent)
  - C1, C2 → C3
  - C3 → C4, C5, C6

Track D (Final):
  - A7, B5, C7 → D1
```

### Parallel Speedup

- Track A 和 Track B 完全独立，可并行执行
- Track C 依赖 Track A，需等待多LLM完成
- 预计总工时：6-8周（并行后）

---

## TODOs

### Track A: Multi-LLM Provider (Week 1-3)

- [ ] **A1. LLM Provider抽象接口设计**

  **What to do**:
  - 定义统一的 `LLMProvider` 接口
  - 创建 `CompletionRequest` 和 `CompletionResponse` 标准类型
  - 设计 Provider 工厂模式
  - 支持流式响应和批量响应

  **Interface Design**:
  ```typescript
  // lib/ai/providers/types.ts
  export type LLMProviderId = 'openai' | 'claude' | 'alibaba' | 'minimax' | 'google';
  
  export interface LLMProvider {
    id: LLMProviderId;
    name: string;
    models: LLMModel[];
    defaultModel: string;
    
    complete(request: CompletionRequest): Promise<CompletionResponse>;
    estimateCost(tokens: number, model: string): number;
    validateApiKey(key: string): Promise<boolean>;
  }
  
  export interface CompletionRequest {
    prompt: string;
    systemPrompt?: string;
    model?: string;
    maxTokens?: number;
    temperature?: number;
    tenantId: string;
  }
  
  export interface CompletionResponse {
    content: string;
    usage: UsageStats;
    model: string;
    providerId: LLMProviderId;
  }
  ```

  **Must NOT do**:
  - 不要破坏现有的 OpenAI 客户端代码（先重构再扩展）
  - 不要在接口中暴露 Provider 特有的功能

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills**: []

- [ ] **A2. OpenAI适配器（重构现有代码）**

  **What to do**:
  - 将现有 `lib/ai/openai.ts` 重构为 Provider 适配器
  - 保持向后兼容，现有代码无需修改
  - 添加适配器注册机制

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []

- [ ] **A3. Claude适配器**

  **What to do**:
  - 实现 Anthropic Claude API 集成
  - 支持 Claude 3.5 Sonnet, Claude 3 Opus, Claude 3 Haiku
  - 实现成本估算逻辑
  - 处理 Claude 特有的 API 格式

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills**: []

- [ ] **A4. Alibaba/Minimax适配器**

  **What to do**:
  - 实现阿里云通义千问 API 集成
  - 实现 Minimax API 集成
  - 处理中文优化的模型特性

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills**: []

- [ ] **A5. Google Gemini适配器**

  **What to do**:
  - 实现 Google Gemini API 集成
  - 支持 Gemini 1.5 Pro, Gemini 1.5 Flash
  - 处理 Google 特有的认证方式

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills**: []

- [ ] **A6. Provider选择UI + 设置页**

  **What to do**:
  - 创建 `/app/settings/llm/page.tsx` 设置页面
  - 实现 Provider 选择下拉框
  - 显示各 Provider 的模型列表和价格
  - API Key 配置表单（加密存储）
  - Provider 使用统计图表

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
  - **Skills**: [`frontend-ui-ux`]

- [ ] **A7. 多LLM集成测试**

  **What to do**:
  - 单元测试：每个 Provider 的适配器
  - 集成测试：Provider 工厂和切换逻辑
  - E2E 测试：用户切换 Provider 并生成网站

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills**: []

---

### Track B: Multi-Tier Subscription (Week 1-2)

- [ ] **B1. 订阅层级数据结构重构**

  **What to do**:
  - 更新 `lib/subscription/tiers.ts` 为三档结构
  - 定义每个层级的限制和特性
  
  **New Tier Structure**:
  ```typescript
  export const TIER_LIMITS = {
    FREE: {
      name: 'Free',
      price: 0,
      maxWebsites: 1,
      features: ['1 website', 'Basic templates', 'OpenAI only'],
      llmProviders: ['openai'],
      emailAgent: false,
    },
    BASIC: {
      name: 'Basic',
      price: 19,
      maxWebsites: 5,
      features: ['5 websites', 'All templates', 'OpenAI + Claude', 'Email support'],
      llmProviders: ['openai', 'claude'],
      emailAgent: false,
    },
    PRO: {
      name: 'Pro',
      price: 49,
      maxWebsites: 20,
      features: ['20 websites', 'All templates', 'All LLM providers', 'AI Email Agent', 'Priority support'],
      llmProviders: ['openai', 'claude', 'alibaba', 'minimax', 'google'],
      emailAgent: true,
    },
    ENTERPRISE: {
      name: 'Enterprise',
      price: 199,
      maxWebsites: Infinity,
      features: ['Unlimited websites', 'All features', 'Custom integrations', 'Dedicated support'],
      llmProviders: ['openai', 'claude', 'alibaba', 'minimax', 'google'],
      emailAgent: true,
      customDomain: true,
    },
  } as const;
  ```

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []

- [ ] **B2. Stripe多价格ID配置**

  **What to do**:
  - 在 Stripe 创建三个订阅产品
  - 更新 `lib/stripe/client.ts` 支持多价格ID
  - 实现价格ID查找逻辑

  **Recommended Agent Profile**:
  - **Category**: `quick`
  - **Skills**: []

- [ ] **B3. 订阅升级/降级逻辑**

  **What to do**:
  - 实现订阅升级（立即生效，按比例计费）
  - 实现订阅降级（下个周期生效）
  - 处理取消订阅流程
  - 更新 webhook 处理逻辑

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills**: []

- [ ] **B4. Pricing页面UI更新**

  **What to do**:
  - 创建三档价格对比卡片
  - 高亮推荐层级
  - 功能对比表格
  - FAQ 手风琴组件
  - 移动端响应式布局

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
  - **Skills**: [`frontend-ui-ux`]

- [ ] **B5. 订阅变更E2E测试**

  **What to do**:
  - 测试升级流程
  - 测试降级流程
  - 测试取消流程
  - 测试层级限制执行

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills**: [`playwright`]

---

### Track C: AI Email Agent (Week 3-6)

- [ ] **C1. Gmail API集成**

  **What to do**:
  - 实现 OAuth2 认证流程
  - 集成 Gmail API 读取邮件
  - 实现邮件标记和分类
  - 处理 OAuth token 刷新

  **Technical Details**:
  ```typescript
  // lib/integrations/email/gmail.ts
  export class GmailClient implements EmailProvider {
    async authorize(userId: string): Promise<string>; // 返回OAuth URL
    async callback(code: string): Promise<void>; // 处理回调
    async listEmails(options: ListOptions): Promise<Email[]>;
    async getEmail(id: string): Promise<Email>;
    async markAsRead(id: string): Promise<void>;
    async sendDraft(to: string, subject: string, body: string): Promise<void>;
  }
  ```

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills**: []

- [ ] **C2. Outlook API集成**

  **What to do**:
  - 实现微软 OAuth2 认证
  - 集成 Microsoft Graph API
  - 处理微软特有的 API 格式

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills**: []

- [ ] **C3. 邮件收件箱UI**

  **What to do**:
  - 创建 `/app/dashboard/email-inbox/page.tsx`
  - 实现邮件列表组件
  - 邮件详情面板
  - AI 回复建议面板
  - 邮件筛选和搜索

  **Recommended Agent Profile**:
  - **Category**: `visual-engineering`
  - **Skills**: [`frontend-ui-ux`]

- [ ] **C4. AI邮件分析引擎**

  **What to do**:
  - 分析邮件内容和意图
  - 提取关键信息（询价、投诉、合作等）
  - 智能分类和优先级排序
  - 情感分析

  **Recommended Agent Profile**:
  - **Category**: `ultrabrain`
  - **Skills**: []

- [ ] **C5. 回复草稿生成**

  **What to do**:
  - 根据邮件内容生成回复草稿
  - 支持多种回复风格（正式、友好、简洁）
  - 多语言回复支持
  - 用户可编辑和发送

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills**: []

- [ ] **C6. 邮件监控调度**

  **What to do**:
  - 实现 Cron 定时任务（Vercel Cron）
  - 定期检查新邮件
  - 触发 AI 分析流程
  - 发送通知（邮件/推送）

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills**: []

- [ ] **C7. AI Agent E2E测试**

  **What to do**:
  - 测试邮件授权流程
  - 测试邮件列表加载
  - 测试 AI 回复生成
  - 测试邮件发送

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills**: [`playwright`]

---

### Track D: Final Integration (Week 7-8)

- [ ] **D1. 功能集成测试**

  **What to do**:
  - 测试多LLM + 多层级的组合场景
  - 测试AI Agent使用不同LLM Provider
  - 测试层级限制对功能的控制

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills**: [`playwright`]

- [ ] **D2. 性能优化**

  **What to do**:
  - 配置 Redis 分布式缓存
  - 优化 LLM API 调用延迟
  - 实现邮件增量同步
  - Lighthouse 分数优化

  **Recommended Agent Profile**:
  - **Category**: `unspecified-high`
  - **Skills**: []

- [ ] **D3. 安全审计**

  **What to do**:
  - 审计 OAuth token 存储安全
  - 审计 API Key 加密存储
  - 审计邮件数据隔离
  - 审计 AI 生成内容安全

  **Recommended Agent Profile**:
  - **Category**: `oracle`
  - **Skills**: []

- [ ] **D4. 文档更新**

  **What to do**:
  - 更新 README.md
  - 更新 API 文档
  - 更新部署指南
  - 编写用户手册

  **Recommended Agent Profile**:
  - **Category**: `writing`
  - **Skills**: []

- [ ] **D5. 生产部署验证**

  **What to do**:
  - 在 Stripe 生产环境配置价格
  - 配置 Gmail/Outlook 生产应用
  - 验证所有环境变量
  - 运行冒烟测试

  **Recommended Agent Profile**:
  - **Category**: `deep`
  - **Skills**: []

---

## Verification Strategy

### Test Decision
- **Automated tests**: YES
- **Framework**: Vitest (unit) + Playwright (E2E)
- **New test categories**:
  - Provider 适配器单元测试
  - 订阅层级限制测试
  - AI Agent 功能测试

### QA Policy
- 每个 Provider 适配器必须有完整的单元测试
- 订阅变更必须有 E2E 测试覆盖
- AI Agent 功能必须有集成测试

---

## Commit Strategy

- **Track A**: `feat(ai): add multi-llm provider support` — lib/ai/providers/*
- **Track B**: `feat(subscription): add multi-tier pricing` — lib/subscription/*, app/pricing/*
- **Track C**: `feat(agent): add AI email assistant` — lib/ai/email-agent/*, app/dashboard/email-inbox/*
- **Track D**: `test(integration): phase 2 final verification` — tests/*

---

## Success Criteria

### Feature Verification
```bash
# Multi-LLM
curl -X POST http://localhost:3000/api/ai/complete \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"prompt":"test","provider":"claude"}'
# Expected: {"content":"...","providerId":"claude"}

# Multi-Tier
curl http://localhost:3000/api/subscription/tiers
# Expected: {"tiers":[{"name":"Free",...},{"name":"Basic",...},{"name":"Pro",...}]}

# Email Agent
curl http://localhost:3000/api/email/inbox
# Expected: {"emails":[{"id":"...","subject":"...","aiSummary":"..."}]}
```

### Final Checklist
- [ ] 所有 Provider 适配器通过测试
- [ ] 三个订阅层级在 Stripe 正确配置
- [ ] Gmail 和 Outlook 授权流程正常
- [ ] AI 邮件分析和回复生成正常
- [ ] 层级限制正确执行
- [ ] 所有 E2E 测试通过
- [ ] 文档更新完成
- [ ] 生产环境验证通过

---

## Risk Assessment

| 风险 | 概率 | 影响 | 缓解措施 |
|------|------|------|----------|
| LLM API 变更 | 中 | 高 | 抽象层隔离，快速适配 |
| Stripe 计费复杂 | 低 | 中 | 充分测试，灰度发布 |
| 邮件 API 限制 | 高 | 中 | 实现增量同步，队列处理 |
| AI 内容安全 | 中 | 高 | 内容过滤，用户确认机制 |

---

## Next Steps

1. **立即开始**: Track A (A1) 和 Track B (B1) 可并行启动
2. **等待完成**: Track C 依赖 Track A 完成
3. **里程碑检查**: Week 3 进行 Phase 2 中期评审

---

## Appendix: Environment Variables

```bash
# Multi-LLM
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...
ALIBABA_API_KEY=...
MINIMAX_API_KEY=...
GOOGLE_AI_API_KEY=...

# Stripe Multi-Tier
STRIPE_PRICE_ID_FREE=price_...
STRIPE_PRICE_ID_BASIC=price_...
STRIPE_PRICE_ID_PRO=price_...
STRIPE_PRICE_ID_ENTERPRISE=price_...

# Email Integration
GOOGLE_CLIENT_ID=...
GOOGLE_CLIENT_SECRET=...
MICROSOFT_CLIENT_ID=...
MICROSOFT_CLIENT_SECRET=...
```