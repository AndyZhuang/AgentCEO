/* eslint-disable react-hooks/rules-of-hooks */
import { test, expect } from './fixtures';
import type { Page, APIRequestContext } from '@playwright/test';

// Mock subscription responses
const mockFreeTierResponse = {
  tier: 'FREE',
  name: 'Free',
  price: 0,
  maxWebsites: 1,
  features: ['1 website', 'Basic templates', 'OpenAI only'],
  llmProviders: ['openai'],
  emailAgent: false,
};

const mockProTierResponse = {
  tier: 'PRO',
  name: 'Pro',
  price: 49,
  maxWebsites: 20,
  features: ['20 websites', 'All templates', 'All LLM providers', 'AI Email Agent', 'Priority support'],
  llmProviders: ['openai', 'claude', 'alibaba', 'minimax', 'google'],
  emailAgent: true,
};

test.describe('Pricing Page', () => {
  test('displays all 4 pricing tiers', async ({ page }) => {
    await page.goto('/pricing');
    
    // Check that all tier names are displayed
    await expect(page.locator('text=Free')).toBeVisible();
    await expect(page.locator('text=Basic')).toBeVisible();
    await expect(page.locator('text=Pro')).toBeVisible();
    await expect(page.locator('text=Enterprise')).toBeVisible();
  });

  test('displays correct prices', async ({ page }) => {
    await page.goto('/pricing');
    
    // Check prices are displayed
    await expect(page.locator('text=$0')).toBeVisible();
    await expect(page.locator('text=$19')).toBeVisible();
    await expect(page.locator('text=$49')).toBeVisible();
    await expect(page.locator('text=$199')).toBeVisible();
  });

  test('highlights Pro tier as most popular', async ({ page }) => {
    await page.goto('/pricing');
    
    // Look for "Most Popular" badge
    const popularBadge = page.locator('text=Most Popular');
    await expect(popularBadge).toBeVisible();
  });

  test('shows feature comparison table', async ({ page }) => {
    await page.goto('/pricing');
    
    // Check for feature comparison section
    await expect(page.locator('text=Feature')).toBeVisible();
  });

  test('shows CTA buttons for each tier', async ({ page }) => {
    await page.goto('/pricing');
    
    // Check for action buttons
    const buttons = page.locator('button, a').filter({ hasText: /Get Started|Subscribe|Contact Sales/ });
    const count = await buttons.count();
    expect(count).toBeGreaterThanOrEqual(4);
  });
});

test.describe('LLM Provider Settings Page', () => {
  test.use({ storageState: undefined }); // Run without authentication for this test

  test('displays all 5 LLM providers', async ({ page }) => {
    // Mock the session API
    await page.route('**/api/auth/session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: {
            id: 'test-user',
            email: 'test@example.com',
            name: 'Test User',
            tenantId: 'test-tenant',
          },
          expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        }),
      });
    });

    // Mock dashboard API
    await page.route('**/api/dashboard', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          subscription: mockFreeTierResponse,
          websites: [],
          analytics: { totalPageViews: 0, websiteCount: 0 },
          limits: { canGenerate: true, currentCount: 0, maxAllowed: 1, remaining: 1 },
        }),
      });
    });

    await page.goto('/settings/llm');
    
    // Check all providers are listed
    await expect(page.locator('text=OpenAI')).toBeVisible();
    await expect(page.locator('text=Claude')).toBeVisible();
    await expect(page.locator('text=Alibaba')).toBeVisible();
    await expect(page.locator('text=Minimax')).toBeVisible();
    await expect(page.locator('text=Google')).toBeVisible();
  });

  test('shows locked state for providers not in tier', async ({ page }) => {
    // Mock the session API
    await page.route('**/api/auth/session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: {
            id: 'test-user',
            email: 'test@example.com',
            name: 'Test User',
            tenantId: 'test-tenant',
          },
          expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        }),
      });
    });

    // Mock dashboard API with FREE tier
    await page.route('**/api/dashboard', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          subscription: mockFreeTierResponse,
          websites: [],
          analytics: { totalPageViews: 0, websiteCount: 0 },
          limits: { canGenerate: true, currentCount: 0, maxAllowed: 1, remaining: 1 },
        }),
      });
    });

    await page.goto('/settings/llm');
    
    // OpenAI should be selectable (FREE tier has access)
    const openaiCard = page.locator('text=OpenAI').first();
    await expect(openaiCard).toBeVisible();
    
    // Check for upgrade prompt for locked providers
    await expect(page.locator('text=Upgrade Required')).toBeVisible();
  });

  test('allows provider selection for accessible providers', async ({ page }) => {
    // Mock the session API
    await page.route('**/api/auth/session', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          user: {
            id: 'test-user',
            email: 'test@example.com',
            name: 'Test User',
            tenantId: 'test-tenant',
          },
          expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        }),
      });
    });

    // Mock dashboard API with PRO tier
    await page.route('**/api/dashboard', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          subscription: mockProTierResponse,
          websites: [],
          analytics: { totalPageViews: 0, websiteCount: 0 },
          limits: { canGenerate: true, currentCount: 0, maxAllowed: 20, remaining: 20 },
        }),
      });
    });

    await page.goto('/settings/llm');
    
    // Click on Claude provider card
    await page.locator('text=Claude').first().click();
    
    // Check selection is saved to localStorage
    const savedProvider = await page.evaluate(() => localStorage.getItem('llm_provider'));
    expect(savedProvider).toBe('claude');
  });
});

test.describe('Subscription Change API', () => {
  test('rejects unauthenticated requests', async ({ request }) => {
    const response = await request.post('/api/subscription/change', {
      data: { action: 'upgrade', newTier: 'PRO' },
    });
    
    expect(response.status()).toBe(401);
  });
});