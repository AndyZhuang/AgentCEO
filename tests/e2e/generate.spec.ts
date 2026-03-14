import { test, expect, mockGenerateResponse, mockDashboardResponse } from './fixtures';

test.describe('Website Generation Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.route('**/api/websites/generate', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockGenerateResponse),
      });
    });

    await page.route('**/api/dashboard', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockDashboardResponse),
      });
    });
  });

  test('should display generate page with prompt input', async ({ page }) => {
    await page.goto('/generate');

    await expect(page.locator('textarea')).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: /generate/i })).toBeVisible();
  });

  test('should show character count while typing', async ({ page }) => {
    await page.goto('/generate');

    const textarea = page.locator('textarea');
    await textarea.fill('A modern SaaS landing page');

    await expect(page.getByText(/\/ 5000/)).toBeVisible();
  });

  test('should enable generate button when prompt is valid', async ({ page }) => {
    await page.goto('/generate');

    const textarea = page.locator('textarea');
    const generateButton = page.getByRole('button', { name: /generate/i });

    await expect(generateButton).toBeDisabled();

    await textarea.fill('A modern SaaS landing page with hero section');
    await expect(generateButton).toBeEnabled();
  });

  test('should generate website and show preview', async ({ page }) => {
    await page.goto('/generate');

    const textarea = page.locator('textarea');
    await textarea.fill('Create a modern SaaS landing page with a dark theme');

    const generateButton = page.getByRole('button', { name: /generate/i });
    await generateButton.click();

    await expect(page.getByText(/tokens/i)).toBeVisible({ timeout: 15000 });
  });

  test('should show loading state during generation', async ({ page }) => {
    await page.route('**/api/websites/generate', async (route) => {
      await new Promise(resolve => setTimeout(resolve, 2000));
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(mockGenerateResponse),
      });
    });

    await page.goto('/generate');

    const textarea = page.locator('textarea');
    await textarea.fill('Create a modern SaaS landing page');

    const generateButton = page.getByRole('button', { name: /generate/i });
    await generateButton.click();

    await expect(page.getByText(/generating/i)).toBeVisible();
  });

  test('should show error for short prompt', async ({ page }) => {
    await page.goto('/generate');

    const textarea = page.locator('textarea');
    await textarea.fill('short');

    const generateButton = page.getByRole('button', { name: /generate/i });
    await generateButton.click();

    await expect(page.getByText(/10 characters/i)).toBeVisible();
  });

  test('should show error when generation fails', async ({ page }) => {
    await page.route('**/api/websites/generate', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({
          error: 'Failed to generate website',
        }),
      });
    });

    await page.goto('/generate');

    const textarea = page.locator('textarea');
    await textarea.fill('Create a modern SaaS landing page with features');

    const generateButton = page.getByRole('button', { name: /generate/i });
    await generateButton.click();

    await expect(page.getByText(/failed|error/i)).toBeVisible({ timeout: 10000 });
  });

  test('should use quick start suggestions', async ({ page }) => {
    await page.goto('/generate');

    const saasButton = page.getByRole('button', { name: /saas/i });
    await saasButton.click();

    const textarea = page.locator('textarea');
    const value = await textarea.inputValue();
    
    expect(value.length).toBeGreaterThan(10);
  });

  test('should show preview placeholder before generation', async ({ page }) => {
    await page.goto('/generate');

    await expect(page.getByText(/preview/i)).toBeVisible({ timeout: 10000 });
  });

  test('should navigate from dashboard to generate page', async ({ authenticatedPage }) => {
    await authenticatedPage.goto('/dashboard');

    const createButton = authenticatedPage.getByRole('link', { name: /create/i });
    await createButton.click();

    await expect(authenticatedPage).toHaveURL(/\/generate/);
    await expect(authenticatedPage.locator('textarea')).toBeVisible({ timeout: 10000 });
  });

  test('should disable button when prompt is empty', async ({ page }) => {
    await page.goto('/generate');

    const generateButton = page.getByRole('button', { name: /generate/i });
    await expect(generateButton).toBeDisabled();
  });
});