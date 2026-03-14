import { test, expect, mockDashboardResponse, mockWebsite } from './fixtures';

test.describe('Dashboard Functionality', () => {
  test('should display dashboard header for authenticated users', async ({ authenticatedPage }) => {
    await authenticatedPage.goto('/dashboard');

    await expect(authenticatedPage.getByRole('heading', { name: 'Your Websites', exact: true }).first()).toBeVisible({ timeout: 15000 });
  });

  test('should display stats cards', async ({ authenticatedPage }) => {
    await authenticatedPage.goto('/dashboard');

    await expect(authenticatedPage.getByRole('heading', { name: 'Websites', exact: true })).toBeVisible({ timeout: 15000 });
    await expect(authenticatedPage.getByRole('heading', { name: 'Total Views', exact: true })).toBeVisible();
    await expect(authenticatedPage.getByRole('heading', { name: 'Plan', exact: true })).toBeVisible();
    await expect(authenticatedPage.getByRole('heading', { name: 'Remaining', exact: true })).toBeVisible();
  });

  test('should show website count from API', async ({ authenticatedPage }) => {
    await authenticatedPage.goto('/dashboard');

    await expect(authenticatedPage.locator('p.text-3xl').filter({ hasText: mockDashboardResponse.analytics.websiteCount.toString() }).first()).toBeVisible({ timeout: 15000 });
  });

  test('should show total page views', async ({ authenticatedPage }) => {
    await authenticatedPage.goto('/dashboard');

    await expect(authenticatedPage.locator('p').filter({ hasText: mockDashboardResponse.analytics.totalPageViews.toLocaleString() }).first()).toBeVisible({ timeout: 15000 });
  });

  test('should display subscription tier', async ({ authenticatedPage }) => {
    await authenticatedPage.goto('/dashboard');

    await expect(authenticatedPage.getByText(new RegExp(mockDashboardResponse.subscription.name, 'i'))).toBeVisible({ timeout: 15000 });
  });

  test('should show websites list', async ({ authenticatedPage }) => {
    await authenticatedPage.goto('/dashboard');

    await expect(authenticatedPage.getByText(mockWebsite.prompt)).toBeVisible({ timeout: 15000 });
  });

  test('should display website status badge', async ({ authenticatedPage }) => {
    await authenticatedPage.goto('/dashboard');

    await expect(authenticatedPage.locator('span').filter({ hasText: 'Generated' }).first()).toBeVisible({ timeout: 15000 });
  });

  test('should show page view count for each website', async ({ authenticatedPage }) => {
    await authenticatedPage.goto('/dashboard');

    await expect(authenticatedPage.locator('span').filter({ hasText: mockWebsite.pageViewCount.toString() }).first()).toBeVisible({ timeout: 15000 });
  });

  test('should show create new website button', async ({ authenticatedPage }) => {
    await authenticatedPage.goto('/dashboard');

    const createButton = authenticatedPage.getByRole('link', { name: /create/i });
    await expect(createButton).toBeVisible({ timeout: 15000 });
  });

  test('should navigate to generate page on create click', async ({ authenticatedPage }) => {
    await authenticatedPage.goto('/dashboard');

    const createButton = authenticatedPage.getByRole('link', { name: /create/i });
    await createButton.click();

    await expect(authenticatedPage).toHaveURL(/\/generate/);
  });

  test('should show upgrade prompt for free tier', async ({ authenticatedPage }) => {
    await authenticatedPage.goto('/dashboard');

    await expect(authenticatedPage.getByText(/upgrade/i)).toBeVisible({ timeout: 15000 });
  });

  test('should show empty state when no websites', async ({ authenticatedPage }) => {
    await authenticatedPage.route('**/api/dashboard', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...mockDashboardResponse,
          websites: [],
          analytics: { totalPageViews: 0, websiteCount: 0 },
        }),
      });
    });

    await authenticatedPage.goto('/dashboard');

    await expect(authenticatedPage.getByText(/no websites/i)).toBeVisible({ timeout: 15000 });
  });

  test('should show error state on API failure', async ({ authenticatedPage }) => {
    await authenticatedPage.route('**/api/dashboard', async (route) => {
      await route.fulfill({
        status: 500,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'Failed to fetch' }),
      });
    });

    await authenticatedPage.goto('/dashboard');

    await expect(authenticatedPage.getByText(/unable to load|error/i)).toBeVisible({ timeout: 15000 });
  });

  test('should show limit warning when generation limit reached', async ({ authenticatedPage }) => {
    await authenticatedPage.route('**/api/dashboard', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...mockDashboardResponse,
          limits: {
            canGenerate: false,
            currentCount: 1,
            maxAllowed: 1,
            remaining: 0,
          },
        }),
      });
    });

    await authenticatedPage.goto('/dashboard');

    await expect(authenticatedPage.getByText(/generation limit reached/i)).toBeVisible({ timeout: 15000 });
  });

  test('should show view site link for deployed websites', async ({ authenticatedPage }) => {
    await authenticatedPage.goto('/dashboard');

    const viewSiteLink = authenticatedPage.getByRole('link', { name: /view site/i });
    await expect(viewSiteLink).toBeVisible({ timeout: 15000 });
  });

  test('should show multiple websites in grid', async ({ authenticatedPage }) => {
    const multipleWebsites = [
      mockWebsite,
      { ...mockWebsite, id: 'website-2', prompt: 'Another website', subdomain: 'site-2' },
    ];

    await authenticatedPage.route('**/api/dashboard', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ...mockDashboardResponse,
          websites: multipleWebsites,
          analytics: { totalPageViews: 300, websiteCount: 2 },
        }),
      });
    });

    await authenticatedPage.goto('/dashboard');

    await expect(authenticatedPage.getByText('2 websites')).toBeVisible({ timeout: 15000 });
    await expect(authenticatedPage.getByText('Another website')).toBeVisible();
  });
});