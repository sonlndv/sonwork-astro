import { expect, test } from '@playwright/test';

test('project and experience rows progress with scrolling and settle without motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);

  for (const selector of ['.projects .project', '.timeline .role']) {
    const row = page.locator(selector).first();
    const entered = await row.evaluate(async (el) => {
      window.scrollBy({ top: el.getBoundingClientRect().top - innerHeight + 48, behavior: 'instant' });
      const deadline = performance.now() + 2000;
      while (performance.now() < deadline) {
        await new Promise(requestAnimationFrame);
        const opacity = Number(getComputedStyle(el).opacity);
        if (opacity > 0.5 && opacity < 1) return true;
      }
      return false;
    });
    expect(entered).toBe(true);
    await expect(row).toHaveCSS('opacity', '1');
  }

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.reload();
  for (const selector of ['.projects .project', '.timeline .role']) {
    const row = page.locator(selector).first();
    await row.evaluate((el) => {
      window.scrollBy({ top: el.getBoundingClientRect().top - innerHeight + 48, behavior: 'instant' });
    });
    await expect(row).toHaveCSS('opacity', '1');
    expect(await row.evaluate((el) => el.getAnimations().length)).toBe(0);
  }
});
