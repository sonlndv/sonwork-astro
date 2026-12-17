import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const snapshot = JSON.parse(readFileSync('src/data/horizon-calendar.json', 'utf8'));
const days = snapshot.days.slice(4);
for (const date of ['2026-12-15', '2026-12-16', '2026-12-17']) {
  days.push({ date, count: 1, level: 1 });
}
const calendar = {
  ...snapshot,
  days,
  from: days[0].date,
  through: days.at(-1).date,
  retrievedAt: '2026-12-17T01:00:00Z',
  total: days.reduce((sum: number, day: { count: number }) => sum + day.count, 0),
};
const live = { calendar, meta: { mode: 'fresh', source: 'github-graphql' } };
const yearDays = days.filter((day: { date: string }) => day.date.startsWith('2026-'));

test('a transient Worker error recovers the latest week, day and table without a reload', async ({ page }) => {
  let requests = 0;
  await page.route('**/api/github-calendar', (route) =>
    ++requests === 1
      ? route.fulfill({ status: 500, contentType: 'text/html', body: 'Worker unavailable' })
      : route.fulfill({ json: live }),
  );
  await page.goto('/');
  await expect(page.locator('.days i')).toHaveCount(yearDays.length);
  expect(requests).toBe(2);
  await page.locator('.weekly').press('End');
  await expect(page.locator('.day-label')).toContainText('Dec 17');
  await page.locator('[data-mode=grid]').click();
  await page.locator('.days').press('End');
  await expect(page.locator('.days')).toHaveAttribute('aria-valuetext', 'Dec 17, 2026 · 1 contribution');
  await expect(page.locator('.heat').getByRole('button', { name: 'Table' })).toHaveCount(0);
  await expect(page.locator('.heat table')).toHaveCount(0);
  await page.locator('[data-mode=ridge]').click();
  await expect(page.locator('.weekly')).toHaveAttribute('aria-valuetext', /Dec 13 – Dec 17/);
});

test('a page opened in the background fetches when shown and catches up after sleep', async ({ page }) => {
  let requests = 0;
  await page.route('**/api/github-calendar', (route) => {
    requests++;
    return route.fulfill({ json: live });
  });
  await page.clock.install();
  await page.addInitScript(() => Object.defineProperty(document, 'hidden', { value: true, configurable: true }));
  await page.goto('/');
  expect(requests).toBe(0);
  const setHidden = (hidden: boolean) => page.evaluate((value) => {
    Object.defineProperty(document, 'hidden', { value, configurable: true });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
  await setHidden(false);
  await expect(page.locator('.days i')).toHaveCount(yearDays.length);
  await setHidden(true);
  await page.clock.fastForward(16 * 60 * 1000);
  expect(requests).toBe(1);
  await setHidden(false);
  await expect.poll(() => requests).toBe(2);
});

test('repeated failures back off and keep the last valid live calendar', async ({ page }) => {
  let requests = 0;
  await page.clock.install();
  await page.route('**/api/github-calendar', (route) =>
    ++requests === 1 ? route.fulfill({ json: live }) : route.fulfill({ status: 500 }),
  );
  await page.goto('/');
  await expect(page.locator('.days i')).toHaveCount(yearDays.length);
  await page.clock.fastForward(15 * 60 * 1000);
  await expect.poll(() => requests).toBe(3);
  await page.clock.fastForward(30_000);
  expect(requests).toBe(3);
  await expect(page.locator('.days')).toHaveAttribute('aria-valuetext', /Dec 17, 2026/);
  await page.clock.fastForward(31_000);
  await expect.poll(() => requests).toBe(4);
});
