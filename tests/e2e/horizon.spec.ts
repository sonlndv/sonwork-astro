import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';

const capture = JSON.parse(readFileSync('src/data/horizon-calendar.json', 'utf8'));
const yearDays = capture.days.filter((day: { date: string }) => day.date.startsWith('2026-'));

test('the CV is one scroll with linked sections and a usable keyboard calendar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await expect(page.locator('.project-name')).toHaveText([
    'Perfeat',
    'Trivia Hub',
    'Omarchy Theme',
    'Keymarchy',
  ]);
  await expect(page.locator('.project .state')).toHaveText([
    'Closed',
    'Closed',
    'Shipped',
    'Listed on Omarchy',
  ]);
  await expect(page.locator('#total')).toHaveText('2,828 GitHub contributions');
  await expect(page.locator('.days i')).toHaveCount(yearDays.length);
  await page.locator('.days').press('Home');
  await expect(page.locator('.days')).toHaveAttribute('aria-valuetext', /Jan 1, 2026/);
  await page.locator('[data-mode=ridge]').click();
  await page.locator('.weekly').press('End');
  await expect(page.locator('.weekly')).toHaveAttribute('aria-valuenow', '51');
  await expect(page.locator('.weekly')).toHaveAttribute('aria-valuetext', /Dec 13 – Dec 14/);
  for (const id of ['built', 'experience', 'library']) {
    await page.locator('[data-go=' + id + ']').click();
    await expect(page.locator('[aria-current=location]')).toHaveAttribute('href', '#' + id);
    await expect(page.locator('[data-chapter=' + id + '] h2')).toBeInViewport();
    await expect(page.locator('[data-chapter]:visible')).toHaveCount(3);
    if (id === 'experience') {
      await page.locator('#expand-work').click();
      await expect(page.locator('.role[open]')).toHaveCount(6);
      await page.locator('#expand-work').click();
      await expect(page.locator('.role[open]')).toHaveCount(0);
    }
  }
  await page.evaluate(() => scrollTo(0, 0));
  await expect(page.locator('[aria-current=location]')).toHaveAttribute('href', '#built');
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  await expect(page.locator('[aria-current=location]')).toHaveAttribute('href', '#library');
});

test('project and article readers return to the original link after Next', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const [section, hash, title, next] of [
    ['built', 'food', 'Perfeat', 'Trivia Hub'],
    ['library', 'openmaus', 'What is OpenMaus?', 'The joy of malleable products'],
  ]) {
    await page.goto('/#' + section);
    const row = page.locator('[data-page][href="#' + hash + '"]');
    await row.click();
    await expect(page.locator('.read h2')).toHaveText(title);
    await page.locator('.reader-end .next').click();
    await expect(page.locator('.read h2')).toHaveText(next);
    await page.keyboard.press('Escape');
    await expect(row).toBeFocused();
    await expect(row).toBeInViewport();
  }
});

test('the lake pauses, freezes with reduced motion and resumes without resetting the page', async ({
  page,
}) => {
  await page.goto('/');
  const frame = () =>
    page.locator('.crossing canvas').evaluate((el: HTMLCanvasElement) => el.toDataURL().slice(-8192));
  await page.locator('#rest').click();
  await expect(page.locator('#rest')).toHaveAccessibleName('Play lake animation');
  const paused = await frame();
  await page.waitForTimeout(180);
  expect(await frame()).toBe(paused);
  await page.locator('#rest').click();
  await expect.poll(frame).not.toBe(paused);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('#rest')).toBeHidden();
  const still = await frame();
  await page.waitForTimeout(180);
  expect(await frame()).toBe(still);
});

test('no-script CV preserves six roles and all the readers', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  try {
    const page = await context.newPage();
    await page.goto(new URL('/#trivia', baseURL!).href);
    await expect(page.locator('#trivia')).toBeVisible();
    await expect(page.locator('.static-story:visible')).toHaveCount(1);
    await expect(page.locator('.role')).toHaveCount(6);
    await page.locator('[href="#malleable"]').click();
    await expect(page.locator('#malleable')).toBeVisible();
    await expect(page.locator('#trivia')).toBeHidden();
    await expect(page.locator('#malleable .story p').first()).toContainText('good typography');
  } finally {
    await context.close();
  }
});

test('the CV refreshes both calendar views from the public endpoint and keeps a good fallback', async ({
  page,
}) => {
  const today = structuredClone(capture);
  today.days.shift();
  today.from = today.days[0].date;
  today.retrievedAt = '2026-12-15T06:00:00Z';
  today.total = 1;
  today.days.forEach((day: { count: number; level: number }) => {
    day.count = 0;
    day.level = 0;
  });
  today.days.at(-1).count = today.days.at(-1).level = 1;
  let first = true;
  await page.route('**/api/github-calendar', (route) => {
    const calendar = first ? today : { ...today, total: 999 };
    first = false;
    return route.fulfill({ json: { calendar, meta: { mode: 'fresh', source: 'github-graphql' } } });
  });
  await page.goto('/');
  await expect(page.locator('#total')).toHaveText('1 GitHub contribution');
  await page.locator('[data-mode=ridge]').click();
  await expect(page.locator('.weekly')).toHaveAttribute('aria-valuetext', /1 contribution$/);
  await page.reload();
  await expect(page.locator('#total')).toHaveText('2,828 GitHub contributions');
  await expect(page.locator('.days i')).toHaveCount(yearDays.length);
});
