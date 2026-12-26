import { expect, type Locator, type Page, test } from '@playwright/test';

interface Rect {
  left: number;
  top: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

const VIEWPORTS = [
  { name: 'desktop-1440x900', width: 1440, height: 900 },
  { name: 'compact-1024x768', width: 1024, height: 768 },
  { name: 'narrow-640x800', width: 640, height: 800 },
] as const;

const PARADIGMS = ['zen-bento', 'material-you-m3', 'terminal-mono'] as const;
type Paradigm = (typeof PARADIGMS)[number];

const VIEWPORT_MARGIN_PX = 8;
const MIN_WIDGET_BODY_HEIGHT_PX = 40;
const INTERSECT_EPSILON_PX = 1;

function rectsIntersect(a: Rect, b: Rect, epsilon = INTERSECT_EPSILON_PX): boolean {
  return (
    a.left < b.right - epsilon &&
    a.right > b.left + epsilon &&
    a.top < b.bottom - epsilon &&
    a.bottom > b.top + epsilon
  );
}

function formatRect(r: Rect): string {
  return `(${Math.round(r.left)},${Math.round(r.top)} ${Math.round(r.width)}x${Math.round(r.height)})`;
}

async function openNewTabWithTheme(
  page: Page,
  paradigm: Paradigm,
  mode: 'dark' | 'light' = 'dark',
  customDesktopItems?: Array<Record<string, unknown>>,
  developerOverride?: Record<string, unknown>,
) {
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
      items,
      dev,
    }: {
      p: Paradigm;
      m: 'dark' | 'light';
      items?: Array<Record<string, unknown>>;
      dev?: Record<string, unknown>;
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
      if (items) {
        state.layout = {
          zenMode: false,
          useFavicons: false,
          desktopItems: items,
        };
      }
      if (dev) {
        state.developer = dev;
      }
      localStorage.setItem(
        'omt:l2:settings',
        JSON.stringify({
          state,
          version: 2,
        }),
      );
    },
    { p: paradigm, m: mode, items: customDesktopItems, dev: developerOverride },
  );

  await page.goto('/newtab.html', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('[data-desktop-grid="true"]')).toBeVisible();
  await expect(page.locator('.omt-widget-slot').first()).toBeVisible();

  // Wait for lazy widget shells and M3 async tokens (if applicable) to settle
  await expect
    .poll(() =>
      page.evaluate(() => document.documentElement.getAttribute('data-paradigm')),
    )
    .toBe(paradigm);
  await page.waitForTimeout(250);
}

async function assertNoHorizontalOverflow(page: Page, contextLabel: string) {
  const overflow = await page.evaluate(() => {
    const docOverflow =
      document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
    const widgetOverflows: Array<{ label: string; scrollW: number; clientW: number }> =
      [];

    const widgets = document.querySelectorAll<HTMLElement>(
      '.omt-widget-slot, .omt-widget-shell',
    );
    for (const el of widgets) {
      const style = window.getComputedStyle(el);
      if (style.display === 'none' || style.visibility === 'hidden') continue;
      if (el.scrollWidth > el.clientWidth + 1) {
        const heading =
          el.querySelector('h1, h2, h3')?.textContent?.trim() ??
          el.getAttribute('aria-label') ??
          el.className;
        widgetOverflows.push({
          label: heading,
          scrollW: el.scrollWidth,
          clientW: el.clientWidth,
        });
      }
    }

    return {
      docOverflow,
      docScrollW: document.documentElement.scrollWidth,
      docClientW: document.documentElement.clientWidth,
      widgetOverflows,
    };
  });

  expect
    .soft(
      overflow.docOverflow,
      `[${contextLabel}] Document horizontal overflow: scrollWidth=${overflow.docScrollW} > clientWidth=${overflow.docClientW}`,
    )
    .toBe(false);

  expect
    .soft(
      overflow.widgetOverflows,
      `[${contextLabel}] Widget horizontal overflow detected`,
    )
    .toEqual([]);
}

async function assertSiblingTilesZeroOverlap(page: Page, contextLabel: string) {
  const tiles = await page.evaluate(() => {
    const nodes = Array.from(
      document.querySelectorAll<HTMLElement>('.omt-widget-slot'),
    );
    return nodes.map((el, index) => {
      const r = el.getBoundingClientRect();
      const title =
        el.querySelector('h1, h2, h3')?.textContent?.trim() ??
        el.textContent?.trim().slice(0, 24) ??
        `tile-${index}`;
      return {
        index,
        title,
        rect: {
          left: r.left,
          top: r.top,
          right: r.right,
          bottom: r.bottom,
          width: r.width,
          height: r.height,
        },
      };
    });
  });

  expect(
    tiles.length,
    `[${contextLabel}] Expected rendered desktop tiles`,
  ).toBeGreaterThan(0);

  const collisions: string[] = [];
  for (let i = 0; i < tiles.length; i += 1) {
    for (let j = i + 1; j < tiles.length; j += 1) {
      const a = tiles[i];
      const b = tiles[j];
      if (!a || !b) continue;
      if (rectsIntersect(a.rect, b.rect)) {
        collisions.push(
          `Tile #${a.index} "${a.title}" ${formatRect(a.rect)} intersects Tile #${b.index} "${b.title}" ${formatRect(b.rect)}`,
        );
      }
    }
  }

  expect
    .soft(collisions, `[${contextLabel}] Sibling .omt-widget-slot overlap`)
    .toEqual([]);
}

async function assertWidgetShellsNotCrushed(page: Page, contextLabel: string) {
  const issues = await page.evaluate((minBodyHeight) => {
    const problems: string[] = [];
    const shells = Array.from(
      document.querySelectorAll<HTMLElement>('.omt-widget-shell'),
    );

    for (const shell of shells) {
      const shellRect = shell.getBoundingClientRect();
      if (shellRect.width === 0 || shellRect.height === 0) continue;

      const label =
        shell.querySelector('h1, h2, h3')?.textContent?.trim() ??
        shell.getAttribute('aria-labelledby') ??
        'unknown-widget';

      const directDivs = Array.from(shell.children).filter(
        (child): child is HTMLElement => child instanceof HTMLElement,
      );
      const header =
        shell.querySelector<HTMLElement>('[data-widget-header]') ?? directDivs[0];
      const body =
        shell.querySelector<HTMLElement>('[data-widget-body]') ?? directDivs[1];
      const footer =
        shell.querySelector<HTMLElement>('[data-widget-footer]') ??
        (directDivs.length >= 3 ? directDivs[2] : null);

      if (header && body) {
        const hRect = header.getBoundingClientRect();
        const bRect = body.getBoundingClientRect();

        if (hRect.height > 0 && hRect.bottom > bRect.top + 1) {
          problems.push(
            `${label}: header.bottom (${hRect.bottom.toFixed(1)}) overlaps body.top (${bRect.top.toFixed(1)})`,
          );
        }
        if (bRect.height < minBodyHeight) {
          problems.push(
            `${label}: body height ${bRect.height.toFixed(1)}px < ${minBodyHeight}px minimum`,
          );
        }
        if (footer) {
          const fRect = footer.getBoundingClientRect();
          if (fRect.height > 0 && bRect.bottom > fRect.top + 1) {
            problems.push(
              `${label}: body.bottom (${bRect.bottom.toFixed(1)}) overlaps footer.top (${fRect.top.toFixed(1)})`,
            );
          }
        }
      }
    }

    return problems;
  }, MIN_WIDGET_BODY_HEIGHT_PX);

  expect
    .soft(issues, `[${contextLabel}] Crushed or overlapping widget internals`)
    .toEqual([]);
}

async function assertFloatingDockClearance(page: Page, contextLabel: string) {
  const dock = page.locator('nav.omt-floating-dock');
  await expect(dock).toBeVisible();

  const issues = await page.evaluate(() => {
    const problems: string[] = [];
    const dockEl = document.querySelector<HTMLElement>('nav.omt-floating-dock');
    if (!dockEl) return ['Missing nav.omt-floating-dock'];

    const dockRect = dockEl.getBoundingClientRect();
    const intersects = (a: DOMRect, b: DOMRect) =>
      a.left < b.right - 1 &&
      a.right > b.left + 1 &&
      a.top < b.bottom - 1 &&
      a.bottom > b.top + 1;

    const heroSelectors = [
      { name: 'ClockWidget', sel: '[aria-label="Current time and date"]' },
      { name: 'OmniBar', sel: 'form[aria-label="Web search and commands"]' },
    ];
    for (const item of heroSelectors) {
      const el = document.querySelector<HTMLElement>(item.sel);
      if (el && intersects(dockRect, el.getBoundingClientRect())) {
        problems.push(`Floating dock overlaps active hero control: ${item.name}`);
      }
    }

    const isNonScrolling =
      document.documentElement.scrollHeight <= window.innerHeight + 2;
    if (isNonScrolling) {
      const footer = document.querySelector<HTMLElement>('footer');
      if (footer && intersects(dockRect, footer.getBoundingClientRect())) {
        problems.push('Floating dock overlaps footer caption on non-scrolling canvas');
      }
      const tiles = document.querySelectorAll<HTMLElement>('.omt-widget-slot');
      for (const tile of tiles) {
        if (intersects(dockRect, tile.getBoundingClientRect())) {
          const title = tile.querySelector('h1, h2, h3')?.textContent?.trim() ?? 'tile';
          problems.push(`Floating dock overlaps non-scrolling desktop tile "${title}"`);
        }
      }
    }

    return problems;
  });

  expect.soft(issues, `[${contextLabel}] Floating dock overlap`).toEqual([]);
}

async function assertEditModeControlsZeroCollision(page: Page, contextLabel: string) {
  const editData = await page.evaluate(() => {
    const tiles = Array.from(
      document.querySelectorAll<HTMLElement>('.omt-widget-slot'),
    );
    const tileRects = tiles.map((tile, idx) => {
      const r = tile.getBoundingClientRect();
      return {
        idx,
        rect: {
          left: r.left,
          top: r.top,
          right: r.right,
          bottom: r.bottom,
          width: r.width,
          height: r.height,
        },
      };
    });

    const controls: Array<{
      ownerTileIdx: number;
      label: string;
      rect: {
        left: number;
        top: number;
        right: number;
        bottom: number;
        width: number;
        height: number;
      };
    }> = [];

    tiles.forEach((tile, tileIdx) => {
      const buttons = tile.querySelectorAll<HTMLButtonElement>(
        'button[aria-label^="Remove "], button[aria-label^="Resize "]',
      );
      for (const btn of buttons) {
        const r = btn.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) continue;
        controls.push({
          ownerTileIdx: tileIdx,
          label: btn.getAttribute('aria-label') ?? 'control',
          rect: {
            left: r.left,
            top: r.top,
            right: r.right,
            bottom: r.bottom,
            width: r.width,
            height: r.height,
          },
        });
      }
    });

    return { tileRects, controls };
  });

  expect(
    editData.controls.length,
    `[${contextLabel}] Expected visible edit mode remove/resize buttons`,
  ).toBeGreaterThan(0);

  const collisions: string[] = [];

  for (let i = 0; i < editData.controls.length; i += 1) {
    const ctrlA = editData.controls[i];
    if (!ctrlA) continue;

    for (let j = i + 1; j < editData.controls.length; j += 1) {
      const ctrlB = editData.controls[j];
      if (!ctrlB) continue;
      if (rectsIntersect(ctrlA.rect, ctrlB.rect)) {
        collisions.push(
          `Control "${ctrlA.label}" ${formatRect(ctrlA.rect)} intersects "${ctrlB.label}" ${formatRect(ctrlB.rect)}`,
        );
      }
    }

    for (const tile of editData.tileRects) {
      if (tile.idx === ctrlA.ownerTileIdx) continue;
      if (rectsIntersect(ctrlA.rect, tile.rect)) {
        collisions.push(
          `Control "${ctrlA.label}" ${formatRect(ctrlA.rect)} intrudes on adjacent tile #${tile.idx} ${formatRect(tile.rect)}`,
        );
      }
    }
  }

  expect.soft(collisions, `[${contextLabel}] Edit mode badge collision`).toEqual([]);
}

async function assertOverlayBoundsAndHitTest(
  overlay: Locator,
  overlayName: string,
  options?: { requireStrictMargin?: boolean },
) {
  await expect(overlay, `${overlayName} should be visible`).toBeVisible();
  const requireStrictMargin = options?.requireStrictMargin ?? true;

  const result = await overlay.evaluate(
    (el, { margin, checkMargin }) => {
      const rect = el.getBoundingClientRect();
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      const outOfBounds: string[] = [];
      if (checkMargin) {
        if (rect.left < margin - 0.5)
          outOfBounds.push(`left=${rect.left.toFixed(1)} < ${margin}`);
        if (rect.top < margin - 0.5)
          outOfBounds.push(`top=${rect.top.toFixed(1)} < ${margin}`);
        if (rect.right > vw - margin + 0.5)
          outOfBounds.push(`right=${rect.right.toFixed(1)} > ${vw - margin}`);
        if (rect.bottom > vh - margin + 0.5)
          outOfBounds.push(`bottom=${rect.bottom.toFixed(1)} > ${vh - margin}`);
      }

      const cx = Math.min(vw - 2, Math.max(2, rect.left + rect.width / 2));
      const cy = Math.min(vh - 2, Math.max(2, rect.top + rect.height / 2));
      const hitEl = document.elementFromPoint(cx, cy);
      const hitInsideOverlay = Boolean(hitEl && (hitEl === el || el.contains(hitEl)));

      let trappedOpacity: number | null = null;
      let cursor: HTMLElement | null = el.parentElement;
      while (
        cursor &&
        cursor !== document.body &&
        cursor !== document.documentElement
      ) {
        const op = Number.parseFloat(window.getComputedStyle(cursor).opacity);
        if (!Number.isNaN(op) && op < 0.99) {
          trappedOpacity = op;
          break;
        }
        cursor = cursor.parentElement;
      }

      return {
        rect: {
          left: rect.left,
          top: rect.top,
          right: rect.right,
          bottom: rect.bottom,
          width: rect.width,
          height: rect.height,
        },
        outOfBounds,
        hitInsideOverlay,
        trappedOpacity,
        hitTag: hitEl
          ? `${hitEl.tagName.toLowerCase()}.${String(hitEl.className).slice(0, 60)}`
          : 'null',
        cx,
        cy,
        scrollWidth: el.scrollWidth,
        clientWidth: el.clientWidth,
      };
    },
    { margin: VIEWPORT_MARGIN_PX, checkMargin: requireStrictMargin },
  );

  expect
    .soft(
      result.outOfBounds,
      `${overlayName} escapes viewport safe margin [${VIEWPORT_MARGIN_PX}px]: ${result.outOfBounds.join(', ')} (rect=${formatRect(result.rect)})`,
    )
    .toEqual([]);

  expect
    .soft(
      result.hitInsideOverlay,
      `${overlayName} hit-test failed at (${Math.round(result.cx)}, ${Math.round(result.cy)}): hit "${result.hitTag}" instead of overlay`,
    )
    .toBe(true);

  expect
    .soft(
      result.trappedOpacity,
      `${overlayName} is trapped inside a translucent ancestor (opacity=${result.trappedOpacity}) — must render via Portal to document.body`,
    )
    .toBeNull();

  expect
    .soft(
      result.scrollWidth <= result.clientWidth + 1,
      `${overlayName} horizontal overflow: scrollWidth=${result.scrollWidth} > clientWidth=${result.clientWidth}`,
    )
    .toBe(true);
}

for (const viewport of VIEWPORTS) {
  for (const paradigm of PARADIGMS) {
    test.describe(`Gate 8 [${viewport.name} · ${paradigm}]`, () => {
      test.use({ viewport: { width: viewport.width, height: viewport.height } });

      test('default desktop & edit mode geometry, zero-overlap and zero-crush', async ({
        page,
      }) => {
        const label = `${viewport.name}/${paradigm}`;
        await openNewTabWithTheme(page, paradigm, 'dark');

        // Default Desktop assertions
        await assertNoHorizontalOverflow(page, `${label}:default`);
        await assertSiblingTilesZeroOverlap(page, `${label}:default`);
        await assertWidgetShellsNotCrushed(page, `${label}:default`);
        await assertFloatingDockClearance(page, `${label}:default`);

        // Enter Edit Mode
        await page.getByRole('button', { name: 'Edit Desktop' }).click();
        await expect(
          page.locator('[data-desktop-grid="true"][data-editing="true"]'),
        ).toBeVisible();
        await page.waitForTimeout(150);

        await assertNoHorizontalOverflow(page, `${label}:edit`);
        await assertSiblingTilesZeroOverlap(page, `${label}:edit`);
        await assertEditModeControlsZeroCollision(page, `${label}:edit`);
      });

      test('overlays viewport containment & top-layer hit-test', async ({ page }) => {
        const label = `${viewport.name}/${paradigm}`;
        await openNewTabWithTheme(page, paradigm, 'dark');

        const omnibarForm = page.locator('form[aria-label="Web search and commands"]');

        // 1. OmniBar Engine Menu Open
        const engineToggle = omnibarForm.locator('button[aria-haspopup="menu"]');
        await engineToggle.click();
        const engineMenu = page.getByRole('menu', { name: 'Search engines' });
        await assertOverlayBoundsAndHitTest(engineMenu, `${label}:OmniBarEngineMenu`);
        await page.keyboard.press('Escape');
        if (await engineMenu.isVisible()) {
          await engineToggle.click();
        }
        await expect(engineMenu).toBeHidden();

        // 2. OmniBar Command Dropdown (>) Open
        const omnibarInput = omnibarForm.locator('input[type="text"]');
        await omnibarInput.fill('>');
        const commandItem = page.getByRole('button', {
          name: /Switch to Material You/i,
        });
        await expect(commandItem).toBeVisible();
        const commandDropdown = commandItem.locator(
          'xpath=ancestor::div[contains(@class,"omt-card") or contains(@class,"omt-popover-panel") or @role="listbox"][1]',
        );
        await assertOverlayBoundsAndHitTest(
          commandDropdown,
          `${label}:OmniBarCommandDropdown`,
        );
        await omnibarInput.fill('');
        await page.keyboard.press('Escape');

        // 3. BGM Popover Open
        const bgmTrigger = page.getByRole('button', {
          name: 'Music settings',
          exact: true,
        });
        await bgmTrigger.click();
        await page.mouse.move(10, 10);
        await page.waitForTimeout(250);
        const bgmPopover = page.getByRole('dialog', { name: 'Music settings' });
        await assertOverlayBoundsAndHitTest(bgmPopover, `${label}:BgmPopover`);
        await bgmTrigger.click();
        await expect(bgmPopover).toBeHidden();

        // 4. Right-Click Context Menu Open
        const firstTile = page.locator('.omt-widget-slot').first();
        await firstTile.click({ button: 'right' });
        const contextMenu = page.locator('[role="menu"]').first();
        await assertOverlayBoundsAndHitTest(contextMenu, `${label}:TileContextMenu`);
        await page.keyboard.press('Escape');
        await expect(contextMenu).toBeHidden();

        // 5. Theme Studio Drawer Open
        await page.getByRole('button', { name: 'Theme Studio' }).click();
        const studioDialog = page.getByRole('dialog', { name: 'Theme Studio' });
        await assertOverlayBoundsAndHitTest(studioDialog, `${label}:ThemeStudio`, {
          requireStrictMargin: false,
        });
        await page.keyboard.press('Escape');
        await expect(studioDialog).toBeHidden();

        // 6. Widget Store Modal Open
        await page.getByRole('button', { name: 'Add to Desktop' }).click();
        const storeDialog = page.getByRole('dialog').first();
        await assertOverlayBoundsAndHitTest(storeDialog, `${label}:WidgetStore`, {
          requireStrictMargin: false,
        });
        await page.keyboard.press('Escape');
        await expect(storeDialog).toBeHidden();
      });
    });
  }
}

test.describe('Gate 8 [compact 2x1 & 2x2 dense widget audit]', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('2x1 weather and 2x2 narrow widgets are never crushed or overflowing', async ({
    page,
  }) => {
    await openNewTabWithTheme(page, 'material-you-m3', 'dark', [
      { id: 'w-weather', kind: 'widget', widgetId: 'weather', size: '2x1' },
      { id: 'w-pomodoro', kind: 'widget', widgetId: 'pomodoro', size: '2x2' },
      { id: 'w-quick-links', kind: 'widget', widgetId: 'quick-links', size: '2x2' },
      { id: 'w-scratchpad', kind: 'widget', widgetId: 'scratchpad', size: '2x2' },
    ]);

    await assertNoHorizontalOverflow(page, 'dense-widgets:default');
    await assertSiblingTilesZeroOverlap(page, 'dense-widgets:default');
    await assertWidgetShellsNotCrushed(page, 'dense-widgets:default');
  });

  test('multi-instance widgets have zero duplicate DOM ids and scratchpad 2x2 has zero double scrollbars', async ({
    page,
  }) => {
    await openNewTabWithTheme(page, 'zen-bento', 'dark', [
      { id: 'w-todo-1', kind: 'widget', widgetId: 'todo', size: '2x2' },
      { id: 'w-todo-2', kind: 'widget', widgetId: 'todo', size: '2x2' },
      { id: 'w-weather-1', kind: 'widget', widgetId: 'weather', size: '2x1' },
      { id: 'w-weather-2', kind: 'widget', widgetId: 'weather', size: '2x1' },
      { id: 'w-scratchpad-1', kind: 'widget', widgetId: 'scratchpad', size: '2x2' },
      { id: 'w-scratchpad-2', kind: 'widget', widgetId: 'scratchpad', size: '2x2' },
    ]);

    await assertNoHorizontalOverflow(page, 'multi-instance:default');
    await assertSiblingTilesZeroOverlap(page, 'multi-instance:default');
    await assertWidgetShellsNotCrushed(page, 'multi-instance:default');

    // Verify zero duplicate DOM id attributes across the entire document
    const duplicateIds = await page.evaluate(() => {
      const seen = new Map<string, number>();
      for (const el of document.querySelectorAll<HTMLElement>('[id]')) {
        const id = el.id;
        if (!id) continue;
        seen.set(id, (seen.get(id) ?? 0) + 1);
      }
      return Array.from(seen.entries())
        .filter(([, count]) => count > 1)
        .map(([id, count]) => `${id} (x${count})`);
    });
    expect(duplicateIds, 'Duplicate DOM id attributes found').toEqual([]);

    // Verify Scratchpad 2x2 has zero nested double scrollbars
    const doubleScrollbarIssues = await page.evaluate(() => {
      const issues: string[] = [];
      const textareas = Array.from(
        document.querySelectorAll<HTMLTextAreaElement>('textarea'),
      );
      for (const ta of textareas) {
        const body = ta.closest<HTMLElement>('[data-widget-body]');
        if (!body) continue;
        const bodyOverflowY = window.getComputedStyle(body).overflowY;
        const taOverflowY = window.getComputedStyle(ta).overflowY;
        const bodyScrollable = bodyOverflowY === 'auto' || bodyOverflowY === 'scroll';
        const taScrollable = taOverflowY === 'auto' || taOverflowY === 'scroll';
        if (bodyScrollable && taScrollable) {
          issues.push(
            `Nested double scrollbar: [data-widget-body] overflowY=${bodyOverflowY} wrapping textarea overflowY=${taOverflowY}`,
          );
        }
      }
      return issues;
    });
    expect(doubleScrollbarIssues, 'Double scrollbar on Scratchpad 2x2').toEqual([]);
  });
});

test.describe('Gate 8 [v0.3.0 Wallpaper Center, Preview Bar & Declarative Widgets]', () => {
  test.use({ viewport: { width: 1440, height: 900 } });

  test('WallpaperGalleryModal, collapsed WallpaperPreviewBar & Online Market pass hit-test and bounds', async ({
    page,
  }) => {
    await openNewTabWithTheme(page, 'material-you-m3', 'dark');

    // 1. Open Wallpaper Center from dock
    await page.getByRole('button', { name: 'Wallpaper Center' }).click();
    const wpDialog = page.getByRole('dialog', { name: 'Wallpaper Center' });
    await assertOverlayBoundsAndHitTest(wpDialog, 'v0.3:WallpaperGalleryModal', {
      requireStrictMargin: false,
    });

    // 2. Click a wallpaper preview card -> modal collapses into floating WallpaperPreviewBar
    const previewCard = wpDialog
      .getByRole('button', { name: /Preview .* on desktop/i })
      .first();
    await expect(previewCard).toBeVisible();
    await previewCard.click();
    await expect(wpDialog).toBeHidden();

    const previewBar = page.locator('[data-wallpaper-preview-bar="true"]');
    await assertOverlayBoundsAndHitTest(previewBar, 'v0.3:WallpaperPreviewBar');
    await page.getByRole('button', { name: 'Cancel preview' }).click();
    await expect(previewBar).toBeHidden();
    await page.keyboard.press('Escape');

    // 3. Open Widget Store -> Market tab -> Install Pixel Pomodoro sandboxed widget via consent modal
    await page.getByRole('button', { name: 'Add to Desktop' }).click();
    const storeDialog = page.getByRole('dialog').first();
    await expect(storeDialog).toBeVisible();
    await storeDialog.getByRole('button', { name: 'Market' }).click();
    const pixelPomodoroCard = storeDialog
      .locator('article')
      .filter({ hasText: 'Pixel Pomodoro' })
      .first();
    await expect(pixelPomodoroCard).toBeVisible();
    await pixelPomodoroCard.getByRole('button', { name: 'Add' }).click();

    const consentDialog = page.getByRole('dialog', {
      name: 'Widget Permissions & Sandbox Review',
    });
    await expect(consentDialog).toBeVisible();
    await assertOverlayBoundsAndHitTest(consentDialog, 'v0.4:WidgetConsentModal');
    await consentDialog
      .getByRole('button', { name: 'Approve & Add to Desktop' })
      .click();
    await expect(consentDialog).toBeHidden();

    await page.keyboard.press('Escape');
    await expect(storeDialog).toBeHidden();

    await expect(
      page.locator('[data-omt-widget-id="pixel-pomodoro"]').first(),
    ).toBeVisible();
    await assertNoHorizontalOverflow(page, 'v0.4:with-sandbox-widget');
    await assertSiblingTilesZeroOverlap(page, 'v0.4:with-sandbox-widget');
    await assertWidgetShellsNotCrushed(page, 'v0.4:with-sandbox-widget');
  });

  for (const paradigm of PARADIGMS) {
    test(`v0.4.0 sandboxed widgets (card/minimal/frameless) pass zero-overlap, zero-crush & edit-mode hit-test across 2x1/2x2/4x2/4x3 [${paradigm}]`, async ({
      page,
    }) => {
      const makeV2Manifest = (
        id: string,
        en: string,
        surfaceStyle: 'card' | 'minimal' | 'frameless',
        themeMode: 'adaptive' | 'custom',
      ) => ({
        schemaVersion: 2,
        id,
        version: '1.0.0',
        name: { en, zh: en },
        description: { en: `${en} sandbox widget`, zh: `${en} 沙箱控件` },
        author: 'OhMyTab Registry',
        category: 'time',
        defaultSize: '2x2',
        supportedSizes: ['2x1', '2x2', '4x2', '4x3'],
        surfaceStyle,
        themeMode,
        source: {
          kind: 'remote',
          entryUrl: `https://widgets.ohmytab.dev/${id}/index.html`,
        },
        permissions: { storage: false, domains: [] },
        configSchema: [],
      });

      await openNewTabWithTheme(
        page,
        paradigm,
        'dark',
        [
          {
            id: 'ow-2x1',
            kind: 'sandbox-js',
            size: '2x1',
            manifest: makeV2Manifest(
              'year-progress',
              'Year Progress',
              'card',
              'adaptive',
            ),
          },
          {
            id: 'ow-2x2',
            kind: 'sandbox-js',
            size: '2x2',
            manifest: makeV2Manifest(
              'minimal-pulse',
              'Minimal Pulse',
              'minimal',
              'adaptive',
            ),
          },
          {
            id: 'ow-4x2',
            kind: 'sandbox-js',
            size: '4x2',
            manifest: makeV2Manifest(
              'pixel-pomodoro',
              'Pixel Pomodoro',
              'frameless',
              'custom',
            ),
          },
          {
            id: 'ow-4x3',
            kind: 'sandbox-js',
            size: '4x3',
            manifest: makeV2Manifest('year-board', 'Year Board', 'card', 'adaptive'),
          },
        ],
        { enabled: true, securityLevel: 'allowlisted' },
      );

      await expect(page.locator('iframe')).toHaveCount(4);
      await assertNoHorizontalOverflow(page, `v0.4-sandbox:${paradigm}`);
      await assertSiblingTilesZeroOverlap(page, `v0.4-sandbox:${paradigm}`);
      await assertWidgetShellsNotCrushed(page, `v0.4-sandbox:${paradigm}`);

      // Verify strict iframe sandbox attributes across all 4 tiles
      const sandboxAttrs = await page.evaluate(() =>
        Array.from(document.querySelectorAll('iframe')).map((f) => ({
          sandbox: f.getAttribute('sandbox'),
          referrerPolicy: f.getAttribute('referrerpolicy'),
        })),
      );
      expect(sandboxAttrs.length).toBe(4);
      for (const attr of sandboxAttrs) {
        expect(attr.sandbox).toBe('allow-scripts allow-forms allow-popups');
        expect(attr.referrerPolicy).toBe('no-referrer');
      }

      // Enter edit mode and verify edit-mode shield + resize/delete hit-test are never swallowed by iframe
      await page.getByRole('button', { name: 'Edit Desktop' }).click();
      await expect(page.locator('[data-sandbox-edit-shield="true"]')).toHaveCount(4);

      const editHitCheck = await page.evaluate(() => {
        const issues: string[] = [];
        const tiles = document.querySelectorAll<HTMLElement>('[data-tile-id^="ow-"]');
        for (const tile of tiles) {
          const tileId = tile.dataset.tileId ?? 'unknown';
          const shield = tile.querySelector<HTMLElement>(
            '[data-sandbox-edit-shield="true"]',
          );
          if (!shield) {
            issues.push(`${tileId}: missing edit shield`);
            continue;
          }
          const rect = shield.getBoundingClientRect();
          const cx = rect.left + rect.width / 2;
          const cy = rect.top + rect.height / 2;
          const hit = document.elementFromPoint(cx, cy);
          if (!hit || hit.tagName === 'IFRAME') {
            issues.push(
              `${tileId}: center hit-test intercepted by ${hit?.tagName ?? 'null'}`,
            );
          }

          const buttons = tile.querySelectorAll<HTMLButtonElement>('button');
          for (const btn of buttons) {
            const bRect = btn.getBoundingClientRect();
            const bHit = document.elementFromPoint(
              bRect.left + bRect.width / 2,
              bRect.top + bRect.height / 2,
            );
            if (!bHit || !btn.contains(bHit)) {
              issues.push(
                `${tileId}: button "${btn.getAttribute('aria-label')}" occluded by ${bHit?.tagName ?? 'null'}`,
              );
            }
          }
        }
        return issues;
      });
      expect(editHitCheck, `v0.4-sandbox edit-mode hit-test (${paradigm})`).toEqual([]);
    });
  }

  test('Wallpaper Center "Local & Packs" and "Live Motion" sections never crash the tab', async ({
    page,
  }) => {
    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('console', (msg) => {
      if (
        msg.type() === 'error' &&
        /Maximum update depth|getSnapshot/i.test(msg.text())
      ) {
        pageErrors.push(msg.text());
      }
    });

    await openNewTabWithTheme(page, 'zen-bento', 'dark');
    await page.getByRole('button', { name: 'Wallpaper Center' }).click();
    const wpDialog = page.getByRole('dialog', { name: 'Wallpaper Center' });
    await expect(wpDialog).toBeVisible();

    await wpDialog.getByRole('button', { name: /Local & Packs/ }).click();
    await expect(
      wpDialog.getByText(/Local Dynamic Wallpaper Pack Importer/),
    ).toBeVisible();
    await page.waitForTimeout(500);

    await wpDialog.getByRole('button', { name: 'Live Motion' }).click();
    await expect(wpDialog.getByText('Aurora Flow')).toBeVisible();
    await page.waitForTimeout(300);

    await expect(page.locator('#root > *').first()).toBeVisible();
    await expect(page.locator('[data-desktop-grid="true"]')).toBeVisible();
    expect(pageErrors).toEqual([]);
  });

  test('wallpaper backdrop paints visibly above body and never gets occluded by #root', async ({
    page,
  }) => {
    await openNewTabWithTheme(page, 'zen-bento', 'dark');

    const stacking = await page.evaluate(() => {
      const root = document.getElementById('root');
      const backdrop = document.querySelector<HTMLElement>(
        '[data-wallpaper-backdrop="true"]',
      );
      const canvas = document.querySelector<HTMLElement>('.omt-z-canvas');
      if (!root || !backdrop || !canvas) {
        return { ok: false, reason: 'Missing root/backdrop/canvas element' };
      }
      const rootBg = window.getComputedStyle(root).backgroundColor;
      const backdropStyle = window.getComputedStyle(backdrop);
      const canvasStyle = window.getComputedStyle(canvas);
      const backdropZ = Number.parseInt(backdropStyle.zIndex, 10);
      const canvasZ = Number.parseInt(canvasStyle.zIndex, 10);
      const layer = backdrop.firstElementChild as HTMLElement | null;
      const layerBgImage = layer
        ? window.getComputedStyle(layer).backgroundImage
        : 'none';
      const rect = backdrop.getBoundingClientRect();

      return {
        ok: true,
        rootBg,
        backdropZ,
        canvasZ,
        layerBgImage,
        width: rect.width,
        height: rect.height,
      };
    });

    expect(stacking.ok).toBe(true);
    expect(stacking.rootBg).toBe('rgba(0, 0, 0, 0)');
    expect(stacking.backdropZ).toBeGreaterThanOrEqual(0);
    expect(stacking.canvasZ).toBeGreaterThan(stacking.backdropZ ?? -1);
    expect(stacking.layerBgImage).not.toBe('none');
    expect(stacking.width).toBeGreaterThan(0);
    expect(stacking.height).toBeGreaterThan(0);

    // Switch to Live Starfield via Wallpaper Center and verify <canvas> mounts visibly
    await page.getByRole('button', { name: 'Wallpaper Center' }).click();
    const wpDialog = page.getByRole('dialog', { name: 'Wallpaper Center' });
    await wpDialog.getByRole('button', { name: 'Live Motion' }).click();
    await wpDialog.getByRole('button', { name: 'Apply' }).nth(1).click();
    await page.keyboard.press('Escape');

    await expect(
      page.locator(
        '[data-wallpaper-backdrop="true"][data-wallpaper-source="live"] canvas',
      ),
    ).toBeVisible();
  });

  test('foreground controls opacity slider, hideable hero clock, and desktop clock widget work cleanly', async ({
    page,
  }) => {
    await openNewTabWithTheme(page, 'material-you-m3', 'dark', [
      { id: 'w-clock-2x1', kind: 'widget', widgetId: 'clock', size: '2x1' },
      { id: 'w-clock-2x2', kind: 'widget', widgetId: 'clock', size: '2x2' },
      { id: 'w-clock-4x2', kind: 'widget', widgetId: 'clock', size: '4x2' },
    ]);

    await assertNoHorizontalOverflow(page, 'v0.3-clock-widget:default');
    await assertSiblingTilesZeroOverlap(page, 'v0.3-clock-widget:default');
    await assertWidgetShellsNotCrushed(page, 'v0.3-clock-widget:default');

    // Open Theme Studio -> Wallpaper tab -> adjust foreground opacity & hide hero clock
    await page.getByRole('button', { name: 'Theme Studio' }).click();
    const studioDialog = page.getByRole('dialog', { name: 'Theme Studio' });
    await studioDialog.getByRole('button', { name: 'Wallpaper' }).click();

    await studioDialog.getByRole('button', { name: 'Glass 35%' }).click();
    await expect
      .poll(() =>
        page.evaluate(() => ({
          alpha: document.documentElement.style.getPropertyValue('--omt-surface-alpha'),
          translucent: document.documentElement.dataset.translucentUi,
        })),
      )
      .toEqual({ alpha: '35%', translucent: 'true' });

    // Hide top hero clock for wallpapers that bring their own time
    await studioDialog.getByRole('switch', { name: 'Show top hero clock' }).click();
    await page.keyboard.press('Escape');
    await expect(
      page.locator('main > div > section[aria-label="Current time and date"]'),
    ).toHaveCount(0);
  });
});
