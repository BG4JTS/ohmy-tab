import AxeBuilder from '@axe-core/playwright';
import { expect, type Page, test } from '@playwright/test';

const PARADIGMS = ['zen-bento', 'material-you-m3', 'terminal-mono'] as const;
const MODES = ['dark', 'light'] as const;

type Paradigm = (typeof PARADIGMS)[number];
type Mode = (typeof MODES)[number];

const FIXED_TIMESTAMP = new Date('2026-06-15T09:30:00');

async function openDeterministicNewTab(
  page: Page,
  options: {
    paradigm: Paradigm;
    mode: Mode;
    wallpaper?: Record<string, unknown>;
  },
) {
  await page.clock.install({ time: FIXED_TIMESTAMP });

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

  await page.addInitScript(
    ({
      p,
      m,
      wallpaper,
    }: {
      p: Paradigm;
      m: Mode;
      wallpaper?: Record<string, unknown>;
    }) => {
      localStorage.removeItem('omt:l1:theme-snapshot');
      const state: Record<string, unknown> = {
        version: 2,
        locale: 'en-US',
        theme: {
          paradigm: p,
          mode: m,
          seedColor: '#2563eb',
          m3Variant: 'tonal-spot',
          fontFamily: 'sans',
          customCss: '',
        },
      };
      if (wallpaper) {
        state.wallpaper = wallpaper;
      }
      localStorage.setItem('omt:l2:settings', JSON.stringify({ state, version: 2 }));
    },
    { p: options.paradigm, m: options.mode, wallpaper: options.wallpaper },
  );

  await page.goto('/newtab.html', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-desktop-grid="true"]')).toBeVisible();
  await expect(page.locator('.omt-widget-slot').first()).toBeVisible();

  await expect
    .poll(() =>
      page.evaluate(() => ({
        paradigm: document.documentElement.getAttribute('data-paradigm'),
        mode: document.documentElement.getAttribute('data-mode'),
      })),
    )
    .toEqual({ paradigm: options.paradigm, mode: options.mode });

  await page.waitForTimeout(300);
}

async function assertZeroCriticalOrSeriousAxe(page: Page, contextLabel: string) {
  const results = await new AxeBuilder({ page }).analyze();
  const severe = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious',
  );

  const formatted = severe.map((v) => ({
    id: v.id,
    impact: v.impact,
    help: v.help,
    nodes: v.nodes.map((n) => ({
      target: n.target,
      summary: n.failureSummary,
    })),
  }));

  expect
    .soft(
      formatted,
      `[${contextLabel}] Axe-core detected ${severe.length} critical/serious violation(s)`,
    )
    .toEqual([]);
}

async function assertNoInfiniteAnimations(page: Page, contextLabel: string) {
  const activeInfinite = await page.evaluate(() => {
    const offenders: Array<{ tag: string; cls: string; animation: string }> = [];
    const elements = document.querySelectorAll<HTMLElement>('*');
    for (const el of elements) {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      if (
        style.animationName &&
        style.animationName !== 'none' &&
        style.animationIterationCount === 'infinite'
      ) {
        offenders.push({
          tag: el.tagName.toLowerCase(),
          cls: String(el.className).slice(0, 80),
          animation: `${style.animationName} (${style.animationDuration})`,
        });
      }
    }
    return offenders;
  });

  expect(
    activeInfinite,
    `[${contextLabel}] Active infinite CSS animations detected under prefers-reduced-motion: reduce`,
  ).toEqual([]);
}

test.describe('Gate 9 — Visual Regression Baselines & Runtime A11y', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  for (const paradigm of PARADIGMS) {
    for (const mode of MODES) {
      test(`visual baseline & axe a11y [${paradigm} · ${mode}]`, async ({ page }) => {
        await openDeterministicNewTab(page, { paradigm, mode });

        await assertZeroCriticalOrSeriousAxe(page, `${paradigm}/${mode}:desktop`);

        await expect(page).toHaveScreenshot(`desktop-${paradigm}-${mode}.png`, {
          animations: 'disabled',
          fullPage: false,
        });
      });
    }
  }

  test('open dialogs & drawers visual baseline and axe a11y [material-you-m3 · dark]', async ({
    page,
  }) => {
    await openDeterministicNewTab(page, {
      paradigm: 'material-you-m3',
      mode: 'dark',
    });

    // 1. Theme Studio Drawer
    await page.getByRole('button', { name: 'Theme Studio' }).click();
    const studioDialog = page.getByRole('dialog', { name: 'Theme Studio' });
    await expect(studioDialog).toBeVisible();
    await page.waitForTimeout(250);
    await assertZeroCriticalOrSeriousAxe(page, 'm3/dark:ThemeStudioDrawer');
    await expect(page).toHaveScreenshot('drawer-theme-studio-m3-dark.png', {
      animations: 'disabled',
      fullPage: false,
    });
    await page.keyboard.press('Escape');
    await expect(studioDialog).toBeHidden();

    // 2. Widget & App Store Modal (Built-in + Online Market tab)
    await page.getByRole('button', { name: 'Add to Desktop' }).click();
    const storeDialog = page.getByRole('dialog').first();
    await expect(storeDialog).toBeVisible();
    await page.waitForTimeout(250);
    await assertZeroCriticalOrSeriousAxe(page, 'm3/dark:WidgetGalleryModal');
    await storeDialog.getByRole('button', { name: 'Market' }).click();
    await expect(
      storeDialog.getByRole('heading', { name: 'Pixel Pomodoro' }),
    ).toBeVisible();
    await page.waitForTimeout(250);
    await assertZeroCriticalOrSeriousAxe(page, 'm3/dark:WidgetGalleryModal:OnlineTab');
    await page.keyboard.press('Escape');
    await expect(storeDialog).toBeHidden();

    // 3. Wallpaper Center & Collapsed Live Preview Bar
    await page.getByRole('button', { name: 'Wallpaper Center' }).click();
    const wpDialog = page.getByRole('dialog', { name: 'Wallpaper Center' });
    await expect(wpDialog).toBeVisible();
    await page.waitForTimeout(250);
    await assertZeroCriticalOrSeriousAxe(page, 'm3/dark:WallpaperGalleryModal');
    const previewCard = wpDialog
      .getByRole('button', { name: /Preview .* on desktop/i })
      .first();
    await previewCard.click();
    const previewBar = page.locator('[data-wallpaper-preview-bar="true"]');
    await expect(previewBar).toBeVisible();
    await assertZeroCriticalOrSeriousAxe(page, 'm3/dark:WallpaperPreviewBar');
    await page.getByRole('button', { name: 'Cancel preview' }).click();
    await expect(previewBar).toBeHidden();
    await page.keyboard.press('Escape');

    // 4. Shortcuts Modal
    await page.getByRole('button', { name: 'Shortcuts' }).click();
    const shortcutsDialog = page.getByRole('dialog').first();
    await expect(shortcutsDialog).toBeVisible();
    await page.waitForTimeout(200);
    await assertZeroCriticalOrSeriousAxe(page, 'm3/dark:ShortcutsModal');
    await page.keyboard.press('Escape');
    await expect(shortcutsDialog).toBeHidden();
  });

  test('reduced-motion suppresses all infinite animations across desktop, edit mode & live wallpaper', async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });

    await openDeterministicNewTab(page, {
      paradigm: 'zen-bento',
      mode: 'dark',
      wallpaper: {
        source: 'live',
        presetId: 'aurora-mist',
        bingIndex: 0,
        onlineCategory: 'minimal',
        customUrl: '',
        liveId: 'aurora',
        blur: 0,
        dim: 0.15,
        autoExtractM3: true,
      },
    });

    // Default desktop + Live Wallpaper (aurora)
    await assertNoInfiniteAnimations(page, 'reduced-motion:desktop+live-aurora');

    // Edit Mode
    await page.getByRole('button', { name: 'Edit Desktop' }).click();
    await expect(
      page.locator('[data-desktop-grid="true"][data-editing="true"]'),
    ).toBeVisible();
    await page.waitForTimeout(150);
    await assertNoInfiniteAnimations(page, 'reduced-motion:edit-mode');
  });
});
