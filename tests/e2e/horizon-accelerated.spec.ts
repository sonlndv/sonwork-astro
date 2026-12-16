import { expect, test } from '@playwright/test';

test.use({
  launchOptions: {
    args: ['--enable-gpu', '--enable-accelerated-2d-canvas', '--use-angle=swiftshader'],
  },
});

test('the lake appears when scrolling after reload with accelerated canvas', async ({ page }) => {
  await page.goto('/');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.locator('.profile').evaluate((profile) => {
    window.scrollTo({ top: profile.clientHeight - 118, behavior: 'instant' });
  });
  await expect(page.locator('#helm')).toBeVisible();
  await expect(page.locator('#helm')).toBeInViewport();
});
