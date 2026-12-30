import { expect, test } from '@playwright/test';

test('study reuses paper without skipping foreground paints', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(() => {
    const rebuilds = new WeakMap<HTMLCanvasElement, number>();
    const { get: getWidth, set: setWidth } = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, 'width')!;
    Object.defineProperty(HTMLCanvasElement.prototype, 'width', {
      get: getWidth,
      set(this: HTMLCanvasElement, width: number) {
        setWidth!.call(this, width);
        rebuilds.set(this, (rebuilds.get(this) ?? 0) + 1);
      },
    });
    const drawImage = CanvasRenderingContext2D.prototype.drawImage;
    CanvasRenderingContext2D.prototype.drawImage = function (source: CanvasImageSource, ...args: number[]) {
      Reflect.apply(drawImage, this, [source, ...args]);
      if (this.canvas.matches('.vignette') && source instanceof HTMLCanvasElement) {
        this.canvas.dataset.paperBuilds = String(rebuilds.get(source));
        this.canvas.dataset.fieldBuilds = String(rebuilds.get(this.canvas));
        this.canvas.dataset.paintFilter = this.canvas.parentElement?.dataset.filter;
      }
    };
  });
  await page.goto('/');
  const field = page.locator('.reading-plate .vignette');
  const enter = async (fieldBuilds: number, paperBuilds: number) => {
    await page.locator('.mast [data-dest=writing]').press('Enter');
    await expect(page.locator('.mast [data-dest=about]')).toBeFocused();
    await expect(field).toHaveAttribute('data-field-builds', String(fieldBuilds));
    await expect(field).toHaveAttribute('data-paint-filter', 'writing');
    await expect(field).toHaveAttribute('data-paper-builds', String(paperBuilds));
  };
  const leave = () => page.locator('.mast [data-dest=about]').press('Enter');

  await enter(2, 1);
  await leave();
  await expect(field).toHaveCount(0);
  await enter(4, 1);

  await leave();
  await page.locator('#theme').press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await enter(6, 2);
});
