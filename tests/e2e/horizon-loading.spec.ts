import { expect, test } from '@playwright/test';

const terrain = /\/_astro\/(summits|woodland)(-preview|-compact)?\.[^.]+\.webp$/;

test.describe('terrain input sizes', () => {
  test.use({ deviceScaleFactor: 2 });

  for (const path of ['/', '/#built']) {
    test(`requests match the scene size at ${path}`, async ({ page }, { project }) => {
      const mobile = project.name === 'mobile';
      await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 });
      const requests: string[] = [];
      page.on('request', (request) => {
        const match = terrain.exec(new URL(request.url()).pathname);
        if (match) requests.push(match[1] + (match[2] ?? ''));
      });
      await page.goto(path);
      await expect(page.locator('body')).toHaveAttribute('data-detail', 'full');
      expect(requests.sort()).toEqual(
        mobile
          ? ['summits-compact', 'summits-preview', 'woodland-compact', 'woodland-preview']
          : ['summits', 'summits-preview', 'woodland', 'woodland-preview'],
      );
      if (!mobile || path !== '/') return;

      // This scene requires wider plates without a wider viewport.
      const full = ['summits', 'woodland'].map((name) => page.waitForEvent('requestfinished', (request) =>
        terrain.exec(new URL(request.url()).pathname)?.slice(1).join('') === name,
      ));
      await page.setViewportSize({ width: 390, height: 1200 });
      await Promise.all(full);
      for (const [width, height] of [[844, 390], [1440, 900], [390, 844]]) {
        await page.setViewportSize({ width, height });
        await expect(page.locator('.crossing canvas')).toHaveAttribute('width', String(width * 2));
      }
      expect(requests.sort()).toEqual([
        'summits', 'summits-compact', 'summits-preview', 'woodland', 'woodland-compact', 'woodland-preview',
      ]);
    });
  }
});

test('the lake starts even if the calendar module is unavailable', async ({ page }) => {
  await page.route('**/_astro/contribution-calendar.*.js', (route) => route.abort());
  await page.goto('/');
  await expect(page.locator('#helm')).toBeVisible();
  await expect(page.locator('#total')).toContainText('GitHub contributions');
});

test('the lake is drawn and steerable while the full terrain is downloading', async ({ page }) => {
  const detail = /\/_astro\/(summits|woodland)(-compact)?\.[^.]+\.webp$/;
  const pending = new Set<string>();
  const gate = Promise.withResolvers<void>();
  await page.route(detail, async (route) => {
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
