import { expect, test } from '@playwright/test';
import { builtPages, navSection } from './routes';

for (const path of builtPages()) {
  test.describe(path, () => {
    test('answers 200 with the page basics', async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('lang', 'en');
      await expect(page).toHaveTitle(/\S/);
      await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S/);
      await expect(page.locator('h1')).toHaveCount(1);
      await expect(page.locator('main')).toHaveCount(1);
    });

    test('prefetches same-site page links, not image links', async ({ page }) => {
      await page.goto(path);
      const rules = await page.locator('head script[type="speculationrules"]').evaluateAll(scripts => scripts.map(s => JSON.parse(s.textContent ?? '')));
      expect(rules).toEqual([{ prefetch: [{
        where: { and: [{ href_matches: '/*' }, { not: { href_matches: '/images/*' } }] },
        eagerness: 'moderate',
      }] }]);
    });

    test('marks its section without marking a Contact destination as the current page', async ({ page }) => {
      await page.goto(path);
      if (path === '/') {
        const cv = page.getByRole('navigation', { name: 'CV navigation' });
        await expect(cv.locator('a[data-go]')).toHaveText(['Projects', 'Experience', 'Reading']);
        await expect(cv.locator('[aria-current="location"]')).toHaveAttribute('href', '#built');
        await expect(page.locator('.archive-link')).toHaveAttribute('href', '/profile');
        await expect(page.locator('#mail')).toHaveAttribute('href', 'mailto:tuanson.le03@gmail.com');
        await expect(page.locator('a[href="/subscribe"]')).toHaveCount(0);
        return;
      }
      const nav = page.getByRole('navigation', { name: 'Main' });
      const current = nav.locator('a[aria-current="page"]');
      const section = navSection(path);
      if (!section) {
        await expect(current).toHaveCount(0);
      } else {
        await expect(current).toHaveCount(1);
        await expect(current).toHaveAttribute('href', section);
      }
      await expect(nav.locator('ul a')).toHaveText(['About Me', 'Series', 'Study', 'Hobbies', 'Contact']);
      await expect(nav.getByRole('link', { name: 'Contact', exact: true })).toHaveAttribute('href', 'mailto:son@sonwork.org');
      const progress = page.getByRole('navigation', { name: 'Pages in progress', exact: true });
      await expect(progress.getByRole('link')).toHaveText(['Project (coming soon)']);
      const progressHref = path === '/project' ? '/project' : undefined;
      if (progressHref) await expect(progress.locator('a[aria-current="page"]')).toHaveAttribute('href', progressHref);
      else await expect(progress.locator('a[aria-current="page"]')).toHaveCount(0);
      await expect(page.getByRole('navigation', { name: 'Archive and contact' }).getByRole('link', { name: 'Contact', exact: true })).toHaveAttribute('href', 'mailto:son@sonwork.org');
      await expect(nav.getByRole('link', { name: 'Subscribe', exact: true })).toHaveCount(0);
    });

    test('has no horizontal scroll', async ({ page }) => {
      await page.goto(path);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow).toBeLessThanOrEqual(0);
    });

    test('first Tab shows the skip link, which moves focus to main', async ({ page }) => {
      await page.goto(path);
      await page.keyboard.press('Tab');
      const skip = page.getByRole('link', { name: 'Skip to content' });
      await expect(skip).toBeFocused();
      await expect(skip).toBeInViewport();
      await page.keyboard.press('Enter');
      await expect(page.locator('main')).toBeFocused();
    });
  });
}

test('the RSS feed answers 200 with XML', async ({ request }) => {
  const response = await request.get('/rss.xml');
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toContain('xml');
  expect(await response.text()).toContain('<rss');
});
