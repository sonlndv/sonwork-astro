import { expect, test } from '@playwright/test';

test('contribution squares follow the available width, not the window height', async ({ page }) => {
  await page.goto('/');
  await page.locator('[data-mode=grid]').click();
  const grid = page.locator('.days');
  const width = page.viewportSize()!.width;
  const heights = [];
  for (const height of [720, 1050]) {
    await page.setViewportSize({ width, height });
    const size = await grid.evaluate((element) => {
      const box = element.getBoundingClientRect();
      const cells = Array.from(element.children, (cell) => cell.getBoundingClientRect());
      return {
        height: box.height,
        width: cells[0].width,
        difference: Math.max(...cells.map((cell) => Math.abs(cell.width - cell.height))),
        rows: new Set(cells.map((cell) => cell.top)).size,
      };
    });
    expect(size.width).toBeGreaterThan(0);
    expect(size.difference).toBeLessThan(0.1);
    expect(size.rows).toBe(7);
    heights.push(size.height);
  }
  expect(heights[0]).toBeCloseTo(heights[1], 1);
});
