import { test, expect, clearAuthState } from './fixtures';

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ context }) => {
    await clearAuthState(context);
  });

  test.describe('Home Page', () => {
    test('should display launch dashboard link', async ({ page }) => {
      await page.goto('/');
      
      const dashboardLink = page.getByRole('link', { name: /launch dashboard/i });
      await expect(dashboardLink).toBeVisible();
    });

    test('should navigate to dashboard from home', async ({ page }) => {
      await page.goto('/');
      
      const dashboardLink = page.getByRole('link', { name: /launch dashboard/i });
      await dashboardLink.click();
      
      await expect(page).toHaveURL(/\/dashboard/);
    });
  });

  test.describe('Protected Routes', () => {
    test('should show error for unauthenticated dashboard access', async ({ page }) => {
      await page.route('**/api/dashboard', async (route) => {
        await route.fulfill({
          status: 401,
          contentType: 'application/json',
          body: JSON.stringify({ error: 'Unauthorized' }),
        });
      });

      await page.goto('/dashboard');

      await expect(page.getByText(/unable to load|error/i)).toBeVisible({ timeout: 10000 });
    });

    test('should show dashboard content for authenticated users', async ({ authenticatedPage }) => {
      await authenticatedPage.goto('/dashboard');

      await expect(authenticatedPage.getByRole('heading', { name: 'Your Websites', exact: true }).first()).toBeVisible({ timeout: 15000 });
    });

    test('should show stats for authenticated users', async ({ authenticatedPage }) => {
      await authenticatedPage.goto('/dashboard');

      await expect(authenticatedPage.getByRole('heading', { name: 'Websites', exact: true })).toBeVisible({ timeout: 15000 });
      await expect(authenticatedPage.getByRole('heading', { name: 'Total Views', exact: true })).toBeVisible();
    });
  });

  test.describe('Session Handling', () => {
    test('should maintain session across page navigations', async ({ authenticatedPage }) => {
      await authenticatedPage.goto('/dashboard');
      await expect(authenticatedPage.getByRole('heading', { name: 'Your Websites', exact: true }).first()).toBeVisible({ timeout: 15000 });

      await authenticatedPage.goto('/generate');
      await expect(authenticatedPage).toHaveURL(/\/generate/);

      await authenticatedPage.goto('/dashboard');
      await expect(authenticatedPage.getByRole('heading', { name: 'Your Websites', exact: true }).first()).toBeVisible({ timeout: 15000 });
    });
  });
});