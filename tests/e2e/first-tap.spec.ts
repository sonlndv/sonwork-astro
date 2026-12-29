import { expect, test, type Page } from '@playwright/test';
import { setTimeout as delay } from 'node:timers/promises';

declare global {
  interface Window {
    terrainPending(): boolean;
    releaseTerrain(): void;
    firstTapProbe: { events: string[]; delivered: number; ripples: number };
  }
}

test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const water = { x: 302, y: 797 };

async function holdLake(page: Page) {
  // Hold finished terrain, not a network request: the cost of decoding and drawing
  // the worker image must not determine whether a press spans readiness.
  await page.addInitScript(() => {
    let open = false;
    const queued: (() => void)[] = [];
    Object.assign(window, {
      terrainPending: () => queued.length > 0,
      releaseTerrain: () => {
        open = true;
        for (const send of queued.splice(0)) send();
      },
    });
    window.Worker = class extends Worker {
      constructor(url: string | URL, options?: WorkerOptions) {
        super(url, options);
        this.addEventListener('message', (event) => {
          if (open || !event.data?.terrain) return;
          event.stopImmediatePropagation();
          queued.push(() => this.dispatchEvent(new MessageEvent('message', { data: event.data })));
        });
      }
    };
  });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.terrainPending());
  await page.evaluate(() => {
    // A single expanding ellipse has non-decreasing radius. A reset or a
    // second, smaller ellipse in the same draw denotes an additional ripple.
    let radius = 0;
    const ellipse = CanvasRenderingContext2D.prototype.ellipse;
    CanvasRenderingContext2D.prototype.ellipse = function (...args) {
      const [, , rx, ry] = args;
      if (this.canvas.id === 'firmament' && rx > 0 && Math.abs(ry / rx - 0.155) < 1e-6) {
        if (!radius || rx < radius) state.ripples++;
        radius = rx;
      }
      return ellipse.apply(this, args);
    };
    const state = { ripples: 0, delivered: 0, events: [] as string[] };
    const win = window as Window & { firstTap?: (fn: (p: unknown) => void) => void };
    const listen = win.firstTap!;
    win.firstTap = (fn) =>
      listen((p) => {
        state.delivered++;
        fn(p);
      });
    for (const name of ['pointerdown', 'pointerup', 'pointercancel']) {
      addEventListener(
        name,
        (e) => {
          const p = e as PointerEvent;
          const hit = document.elementFromPoint(p.clientX, p.clientY);
          state.events.push(
            [
              name,
              document.body.dataset.shore || 'loading',
              (p.target as Element).closest('button')?.id || (p.target as Element).className,
              hit?.id || hit?.className,
            ].join(':'),
          );
        },
        true,
      );
    }
    Object.assign(window, { firstTapProbe: state });
  });
  await expect(page.locator('#helm')).toBeHidden();
  return () => page.evaluate(() => window.releaseTerrain());
}

function probe(page: Page) {
  return page.evaluate(() => window.firstTapProbe);
}

// Read composited pixels, not a JS flag. Water around the touch and the white sail are separate signals.
async function waterFrame(page: Page) {
  const image = await page.screenshot({ clip: { x: 0, y: 754, width: 390, height: 60 }, scale: 'css' });
  return page.evaluate(async (data) => {
    const bitmap = await createImageBitmap(new Blob([Uint8Array.from(atob(data), (c) => c.charCodeAt(0))]));
    const ctx = document.createElement('canvas');
    ctx.width = 390;
    ctx.height = 60;
    const pen = ctx.getContext('2d')!;
    pen.drawImage(bitmap, 0, 0);
    bitmap.close();
    const pixels = pen.getImageData(0, 0, 390, 60).data;
    let ring = 0,
      sum = 0,
      sail = 0;
    for (let n = 0; n < pixels.length; n += 4) {
      const x = (n / 4) % 390,
        y = Math.floor(n / 1560) + 754;
      const r = pixels[n],
        g = pixels[n + 1],
        b = pixels[n + 2];
      if (y >= 787 && y <= 805 && x > 280 && x < 324 && b > 85 && g > 62 && b > r + 13) ring++;
      if (y > 758 && y < 796 && r > 165 && g > 190 && b > 201) {
        sum += x;
        sail++;
      }
    }
    return { ring, x: sail > 180 ? sum / sail : 0 };
  }, image.toString('base64'));
}

async function reducedFrame(page: Page) {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(page.locator('#helm')).toBeHidden();
  await page.waitForFunction(() => document.body.dataset.detail === 'full');
  return page.evaluateHandle(async () => {
    await new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    return document.querySelector<HTMLCanvasElement>('#firmament')!.toDataURL();
  });
}

async function expectTurn(page: Page) {
  let rings = 0;
  await expect
    .poll(
      async () => {
        const { ring, x } = await waterFrame(page);
        if (ring >= 120) rings++;
        return { ripple: rings >= 2, right: x >= 250 };
      },
      { timeout: 2000, intervals: [20, 35, 50] },
    )
    .toEqual({ ripple: true, right: true });
}

for (const phase of ['before', 'across', 'after']) {
  test(`one water tap ${phase} the first interactive frame`, async ({ page }) => {
    const release = await holdLake(page);
    const helm = page.locator('#helm');
    if (phase === 'after') {
      await release();
      await expect(helm).toBeVisible();
    }
    const cdp = await page.context().newCDPSession(page);
    // Independent wall deadlines: touchEnd must not wait for the touchStart acknowledgement.
    const at = Date.now() + 40;
    const until = (offset: number) => delay(Math.max(0, at + offset - Date.now()));
    await Promise.all([
      until(0).then(() => cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [water] })),
      until(phase === 'across' ? 340 : 90).then(() =>
        cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }),
      ),
      until(90).then(async () => {
        if (phase === 'across') await release();
      }),
    ]);
    await release();
    await expect(helm).toBeVisible();
    const { events, delivered } = await probe(page);
    console.log({ phase, events, delivered });
    if (phase === 'across')
      expect(events).toEqual(['pointerdown:loading:stage:stage', 'pointerup:ready:stage:helm']);
    if (phase === 'before') expect(events[1]).toContain('pointerup:loading:stage');
    if (phase === 'after') expect(events[0]).toContain('pointerdown:ready:helm');
    expect.soft(delivered).toBe(phase === 'after' ? 0 : 1);
    await expectTurn(page);
    await delay(650);
    expect((await probe(page)).ripples).toBe(1);
  });
}

for (const action of ['cancel', 'scroll', 'drag', 'overlay', 'button', 'pause', 'reader', 'reduce']) {
  test(`a pending press cannot steer through ${action}`, async ({ page }) => {
    const release = await holdLake(page);
    const cdp = await page.context().newCDPSession(page);
    const box = await page.locator('#theme').boundingBox();
    const target = action === 'button' ? { x: box!.x + box!.width / 2, y: box!.y + box!.height / 2 } : water;
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', at?: typeof water) =>
      cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [at] : [] });
    await send('touchStart', target);
    if (action === 'cancel') await send('touchCancel');
    if (action === 'drag') await send('touchMove', { x: 263, y: 797 });
    if (action === 'scroll') {
      for (const y of [745, 684, 630]) await send('touchMove', { x: 302, y });
    }
    await release();
    await expect(page.locator('#helm')).toBeVisible();
    if (action === 'overlay')
      await page.evaluate(() => {
        const button = document.createElement('button');
        button.style.cssText =
          'position:fixed;inset:770px auto auto 280px;width:45px;height:45px;z-index:9999';
        button.id = 'other';
        document.body.append(button);
      });
    if (action === 'pause') await page.locator('#rest').evaluate((el: HTMLElement) => el.click());
    if (action === 'reader')
      await page.locator('[href="#trivia"][data-page]').evaluate((el: HTMLElement) => el.click());
    // Reduced motion shortens the stage, so the normal water crop can contain
    // unrelated blue ink. Compare every canvas pixel across the actual release.
    const frozen = action === 'reduce' ? await reducedFrame(page) : null;
    if (action === 'reader') await expect(page.locator('.read h2')).toBeFocused();
    if (action !== 'cancel') await send('touchEnd');
    if (action === 'scroll') expect(await page.evaluate(() => scrollY)).toBeGreaterThan(25);
    if (action === 'reader') await expect(page.locator('.read h2')).toHaveText('Trivia Hub');
    if (['pause', 'reader', 'reduce'].includes(action)) await expect(page.locator('#helm')).toBeHidden();
    const { events, delivered } = await probe(page);
    await delay(120);
    expect((await probe(page)).ripples).toBe(0);
    if (action === 'overlay') expect(events.at(-1)).toBe('pointerup:ready:stage:other');
    if (action === 'button') expect(events[0]).toContain('theme');
    if (action === 'cancel') expect(events.at(-1)).toContain('pointercancel');
    if (!['pause', 'reduce'].includes(action)) expect(delivered).toBe(0);
    if (frozen) {
      await delay(250);
      expect(
        await frozen.evaluate(
          (before) => before === document.querySelector<HTMLCanvasElement>('#firmament')!.toDataURL(),
        ),
      ).toBe(true);
      expect((await probe(page)).ripples).toBe(0);
      await frozen.dispose();
    } else if (!['scroll', 'reader', 'button'].includes(action)) {
      await delay(250);
      const { x, ring } = await waterFrame(page);
      expect(x).toBeLessThan(250);
      expect(ring).toBeLessThan(120);
    }
  });
}

test('keyboard steering still turns the sailboat', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#helm')).toBeVisible();
  await page.locator('#helm').evaluate((el: HTMLElement) => el.focus({ preventScroll: true }));
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#helm')).toBeFocused();
  await expect.poll(async () => (await waterFrame(page)).x).toBeGreaterThan(250);
});
