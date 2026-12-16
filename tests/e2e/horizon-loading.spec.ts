import { expect, test } from '@playwright/test';

test('the lake starts even if the calendar module is unavailable', async ({ page }) => {
  await page.route('**/_astro/contribution-calendar.*.js', (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('#helm')).toBeVisible();
  await expect(page.locator('#total')).toContainText('GitHub contributions');
});

test('the lake is drawn and steerable while the full terrain is downloading', async ({ page }) => {
  const terrain = /\/_astro\/(summits|woodland)\.[^.]+\.webp$/;
  const pending = new Set<string>();
  const gate = Promise.withResolvers<void>();
  await page.route(terrain, async (route) => {
    pending.add(route.request().url());
    await gate.promise;
    await route.continue();
  });
  try {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect.poll(() => pending.size).toBe(2);
    await expect(page.locator('#helm')).toBeVisible();
    const painted = await page.locator('.crossing canvas').evaluate((canvas: HTMLCanvasElement) => {
      const pixel = canvas.getContext('2d')!.getImageData(canvas.width / 2, canvas.height / 4, 1, 1);
      return pixel.data[3];
    });
    expect(painted).toBeGreaterThan(0);
    await page.locator('#helm').press('ArrowLeft');
  } finally {
    gate.resolve();
  }
  await page.waitForLoadState('load');
  await expect(page.locator('#helm')).toBeVisible();
});
