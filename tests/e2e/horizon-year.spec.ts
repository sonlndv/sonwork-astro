import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const snapshot = JSON.parse(readFileSync('src/data/horizon-calendar.json', 'utf8'));
const months = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ');

test('the contribution chart shows January to December with only Ridge and Grid', async ({ page }) => {
  await page.route('**/api/github-calendar', (route) => route.abort());
  await page.goto('/');
  const chart = page.locator('.heat');
  await expect(chart.locator('.plot-mode button')).toHaveText(['Ridge', 'Grid']);
  await expect(chart.locator('.months span:visible')).toHaveText(months);
  await expect(chart.locator('.weekly')).toHaveAttribute('aria-valuemax', '51');
  await chart.locator('.weekly').press('Home');
  await expect(chart.locator('.day-label')).toContainText('Jan 1 – Jan 3');
  await chart.locator('.weekly').press('End');
  await expect(chart.locator('.day-label')).toContainText('Dec 13 – Dec 14');
  await chart.locator('[data-mode=grid]').click();
  await chart.locator('.days').press('Home');
  await expect(chart.locator('.days')).toHaveAttribute('aria-valuetext', /^Jan 1, 2026/);
  await chart.locator('.days').press('End');
  await expect(chart.locator('.days')).toHaveAttribute('aria-valuetext', /^Dec 14, 2026/);
});

test('a January refresh excludes last year’s contributions and leaves future weeks empty', async ({ page }) => {
  const through = '2027-01-02';
  const days = Array.from({ length: 365 }, (_, i) => ({
    date: new Date(Date.parse(through) - (364 - i) * 86400000).toISOString().slice(0, 10),
    count: 1,
    level: 1,
  }));
  const calendar = { ...snapshot, days, total: 365, from: days[0].date, through, retrievedAt: through + 'T08:00:00Z' };
  await page.route('**/api/github-calendar', (route) =>
    route.fulfill({ json: { calendar, meta: { mode: 'fresh', source: 'github-graphql' } } }),
  );
  await page.goto('/');
  await expect(page.locator('#total')).toHaveText('2 GitHub contributions');
  await expect(page.locator('.months span:visible')).toHaveText(months);
  await expect(page.locator('.weekly')).toHaveAttribute('aria-valuemax', '1');
  await expect(page.locator('.days i')).toHaveCount(2);
  await expect(page.locator('#later')).toBeDisabled();
  await expect(page.locator('#earlier')).toBeDisabled();
  await page.locator('[data-mode=grid]').click();
  const grid = page.locator('.days');
  await grid.press('End');
  await expect(grid).toHaveAttribute('aria-valuetext', /^Jan 2, 2027/);
  expect(await grid.evaluate((el) => el.lastElementChild!.getBoundingClientRect().right - el.getBoundingClientRect().left))
    .toBeLessThan((await grid.boundingBox())!.width / 20);
});
