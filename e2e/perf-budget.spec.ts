import { expect, test } from '@playwright/test';

const MAX_COLD_START_HTML_PRELOADS = 10;
const MAX_MOUNTED_DOM_PRELOADS = 30;
const MAX_LONG_TASK_MS = 200;

test('cold start has zero console errors and stays within script preload budget', async ({
  page,
}) => {
  const consoleErrors: string[] = [];
  const pageErrors: string[] = [];

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push(msg.text());
    }
  });
  page.on('pageerror', (err) => {
    pageErrors.push(err.message);
  });

  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (
      url.startsWith('http://127.0.0.1:') ||
      url.startsWith('http://localhost:') ||
      url.startsWith('data:') ||
      url.startsWith('blob:')
    ) {
      return route.continue();
    }
    return route.abort();
  });

  await page.addInitScript(() => {
    localStorage.setItem(
      'omt:l2:settings',
      JSON.stringify({
        state: {
          version: 2,
          locale: 'en-US',
          theme: {
            paradigm: 'zen-bento',
            mode: 'dark',
            seedColor: '#2563eb',
            m3Variant: 'tonal-spot',
            fontFamily: 'sans',
            customCss: '',
          },
        },
        version: 2,
      }),
    );
  });

  const htmlRes = await page.request.get('/newtab.html');
  expect(htmlRes.ok()).toBe(true);
  const rawHtml = await htmlRes.text();
  const staticScriptCount = (rawHtml.match(/<script\b[^>]*\bsrc="/gi) ?? []).length;
  const staticPreloadCount = (
    rawHtml.match(/<link\b[^>]*\brel="modulepreload"[^>]*>/gi) ?? []
  ).length;

  await page.goto('/newtab.html', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-desktop-grid="true"]')).toBeVisible();
  await expect(page.locator('.omt-widget-slot').first()).toBeVisible();

  const domStats = await page.evaluate(() => {
    const scripts = document.querySelectorAll('script[src]').length;
    const modulePreloads = document.querySelectorAll(
      'link[rel="modulepreload"][href]',
    ).length;
    return { scripts, modulePreloads, total: scripts + modulePreloads };
  });

  expect(staticScriptCount + staticPreloadCount).toBeLessThanOrEqual(
    MAX_COLD_START_HTML_PRELOADS,
  );
  expect(domStats.total).toBeLessThanOrEqual(MAX_MOUNTED_DOM_PRELOADS);
  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});

test('edit-mode drag completes without blocking main thread long tasks', async ({
  page,
}) => {
  await page.route('**/*', (route) => {
    const url = route.request().url();
    if (
      url.startsWith('http://127.0.0.1:') ||
      url.startsWith('http://localhost:') ||
      url.startsWith('data:') ||
      url.startsWith('blob:')
    ) {
      return route.continue();
    }
    return route.abort();
  });

  await page.addInitScript(() => {
    (window as unknown as { __omtLongTasks: number[] }).__omtLongTasks = [];
    if ('PerformanceObserver' in window) {
      const obs = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          (window as unknown as { __omtLongTasks: number[] }).__omtLongTasks.push(
            entry.duration,
          );
        }
      });
      try {
        obs.observe({ type: 'longtask', buffered: false });
      } catch {
        // Browser may not support longtask observer in all modes
      }
    }
    localStorage.setItem(
      'omt:l2:settings',
      JSON.stringify({
        state: {
          version: 2,
          locale: 'en-US',
          theme: {
            paradigm: 'zen-bento',
            mode: 'dark',
            seedColor: '#2563eb',
            m3Variant: 'tonal-spot',
            fontFamily: 'sans',
            customCss: '',
          },
        },
        version: 2,
      }),
    );
  });

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/newtab.html', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.omt-widget-slot').nth(1)).toBeVisible();

  await page.getByRole('button', { name: 'Edit Desktop' }).click();
  await expect(page.getByRole('button', { name: 'Done' })).toBeVisible();

  // Clear any startup long tasks so we measure drag interaction only
  await page.evaluate(() => {
    (window as unknown as { __omtLongTasks: number[] }).__omtLongTasks = [];
  });

  const firstTile = page.locator('[data-tile-id]').nth(0);
  const secondTile = page.locator('[data-tile-id]').nth(1);
  const boxA = await firstTile.boundingBox();
  const boxB = await secondTile.boundingBox();
  expect(boxA).not.toBeNull();
  expect(boxB).not.toBeNull();

  if (boxA && boxB) {
    await page.mouse.move(boxA.x + boxA.width / 2, boxA.y + boxA.height / 2);
    await page.mouse.down();
    await page.mouse.move(boxB.x + boxB.width / 2, boxB.y + boxB.height / 2, {
      steps: 12,
    });
    await page.mouse.up();
  }

  await page.waitForTimeout(100);
  const longTasks = await page.evaluate(
    () => (window as unknown as { __omtLongTasks: number[] }).__omtLongTasks,
  );
  for (const duration of longTasks) {
    expect(duration).toBeLessThan(MAX_LONG_TASK_MS);
  }
});
