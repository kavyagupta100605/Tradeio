import { expect, test } from '@playwright/test';

test.describe('MarketBridge foundation smoke tests', () => {
  test('homepage renders MarketBridge brand and unconfigured inventory state', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByText('No backend inventory connected yet')).toBeVisible();
  });

  test('health endpoint responds with ok status', async ({ request }) => {
    const response = await request.get('/api/health');
    expect(response.ok()).toBeTruthy();
    const json = (await response.json()) as { status: string; app: string };
    expect(json.status).toBe('ok');
    expect(json.app).toBe('MarketBridge');
  });

  test('mobile viewport renders exactly 4 bottom navigation tabs', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const navLinks = page.getByRole('navigation', { name: 'Mobile navigation' }).getByRole('link');
    await expect(navLinks).toHaveCount(4);
  });
});
