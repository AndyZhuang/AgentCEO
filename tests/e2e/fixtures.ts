/* eslint-disable react-hooks/rules-of-hooks */
// Above disable is required because Playwright's `use` fixture function
// has the same name as React's `use` hook, causing false positives

import { test as base, expect, Page, BrowserContext } from '@playwright/test';

// Mock data for tests
export const mockUser = {
  id: 'test-user-id',
  email: 'test@example.com',
  name: 'Test User',
  tenantId: 'test-tenant-id',
};

export const mockTenant = {
  id: 'test-tenant-id',
  slug: 'test-tenant',
  name: 'Test Organization',
};

export const mockWebsite = {
  id: 'test-website-id',
  prompt: 'A modern SaaS landing page',
  status: 'generated',
  subdomain: 'test-site',
  pageViewCount: 150,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
};

export const mockGeneratedContent = {
  hero: {
    title: 'Build Amazing Products',
    subtitle: 'The fastest way to ship your ideas',
    ctaText: 'Get Started',
    ctaLink: '/signup',
    accentColor: '#00d4ff',
  },
  features: {
    title: 'Features',
    subtitle: 'Everything you need',
    features: [
      { icon: 'zap', title: 'Fast', description: 'Lightning quick' },
      { icon: 'shield', title: 'Secure', description: 'Enterprise grade' },
    ],
  },
  contact: {
    title: 'Contact Us',
    submitText: 'Send Message',
  },
};

// API response mocks
export const mockDashboardResponse = {
  websites: [mockWebsite],
  analytics: {
    totalPageViews: 150,
    websiteCount: 1,
  },
  subscription: {
    tier: 'FREE',
    name: 'Free',
    price: 0,
    maxWebsites: 1,
    features: ['1 Website', 'Basic Support'],
    details: null,
  },
  limits: {
    canGenerate: true,
    currentCount: 1,
    maxAllowed: 1,
    remaining: 0,
  },
};

export const mockGenerateResponse = {
  success: true,
  data: mockGeneratedContent,
  usage: {
    promptTokens: 100,
    completionTokens: 200,
    totalTokens: 300,
  },
  model: 'gpt-4o-mini',
};

// Extend base test with custom fixtures
type TestFixtures = {
  authenticatedPage: Page;
  mockApis: () => Promise<void>;
};

export const test = base.extend<TestFixtures>({
  authenticatedPage: async ({ page }, use) => {
    await page.route('**/api/auth/session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: {
            id: mockUser.id,
            email: mockUser.email,
            name: mockUser.name,
            tenantId: mockUser.tenantId,
          },
          expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        }),
      });
    });
    await page.route('http://localhost:3001/api/dashboard', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockDashboardResponse),
      });
    });
    await use(page);
  },
  // Helper to set up API mocks
  mockApis: async ({ page }, use) => {
    await use(async () => {
      // Mock OpenAI API
      await page.route('**/api/websites/generate', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(mockGenerateResponse),
        });
      });

      // Mock Dashboard API
      await page.route('**/api/dashboard', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify(mockDashboardResponse),
        });
      });
    });
  },
});

// Helper to mock authentication session
export async function mockAuthSession(
  context: BrowserContext,
  user: typeof mockUser
) {
  // Add a cookie that simulates an authenticated session
  await context.addCookies([
    {
      name: 'next-auth.session-token',
      value: JSON.stringify({
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          tenantId: user.tenantId,
        },
        expires: Math.floor(Date.now() / 1000) + 30 * 24 * 60 * 60,
      }),
      domain: 'localhost',
      path: '/',
      httpOnly: true,
      sameSite: 'Lax',
    },
  ]);
}

// Helper to clear all storage and cookies
export async function clearAuthState(context: BrowserContext) {
  await context.clearCookies();
}

// Helper to wait for page load
export async function waitForPageLoad(page: Page) {
  await page.waitForLoadState('networkidle');
}

// Export expect for convenience
export { expect };