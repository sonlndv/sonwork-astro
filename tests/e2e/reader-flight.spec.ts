import { test, expect } from '@playwright/test';

test('reading starts immediately and navigation can interrupt a project title', async ({ page }) => {
  await page.goto('/');
  const row = page.locator('[href="#food"][data-page]');
  await row.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const opening = await row.evaluate((el: HTMLElement) => {
    el.click();
    const timing = (selector: string) =>
      document.querySelector(selector)?.getAnimations()[0]?.effect?.getTiming();
    const title = timing('.read .project-name');
    const story = timing('.read .story');
    return {
      title: title?.delay,
      story: story?.delay,
      focused: document.activeElement === document.querySelector('.read h2'),
    };
  });
  expect(opening.focused).toBe(true);
  expect.soft(opening.title).toBe(0);
  expect.soft(opening.story).toBeLessThanOrEqual(120);
  await page.keyboard.press('PageDown');
  expect(
    await page
      .locator('.read .project-name,.read .story')
      .evaluateAll((els) => els.flatMap((e) => e.getAnimations()).length),
  ).toBe(0);
  await page.keyboard.press('Escape');
  await expect(row).toBeFocused();
  await expect(row).toBeInViewport();
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await row.click();
  await expect(page.locator('.read h2')).toBeFocused();
  expect(
    await page
      .locator('.read .project-name,.read .story')
      .evaluateAll((els) => els.flatMap((e) => e.getAnimations()).length),
  ).toBe(0);
  await page.goBack();
  await expect(row).toBeFocused();
});
