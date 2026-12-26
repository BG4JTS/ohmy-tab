import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const DIST_DIR = path.resolve(ROOT, '.output/chrome-mv3');
const OUT_DIR = path.resolve(ROOT, 'promo/.cache/clips');
const CATALOG_PATH = path.resolve(ROOT, 'registry/catalog.json');

const VIEWPORT = { width: 1440, height: 900 };
const FIXED_TIME = new Date('2026-12-20T09:30:00');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function startStaticServer() {
  return new Promise((resolvePromise) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0] || '/');
      const rel = urlPath === '/' ? '/newtab.html' : urlPath;
      const target = path.resolve(DIST_DIR, `.${rel}`);
      if (
        !target.startsWith(DIST_DIR) ||
        !existsSync(target) ||
        target.endsWith(path.sep)
      ) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const ext = path.extname(target).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME[ext] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      res.end(readFileSync(target));
    });
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolvePromise({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

function loadDemoSpecs() {
  const catalog = JSON.parse(readFileSync(CATALOG_PATH, 'utf8'));
  const wanted = new Set(['daily-fortune', 'meal-decider']);
  const specs = (catalog.declarativeWidgets || []).filter((w) => wanted.has(w.id));
  if (specs.length < 2) {
    throw new Error(
      'Could not find daily-fortune & meal-decider in registry/catalog.json',
    );
  }
  return specs;
}

function makeDemoDesktopItems(swapFunCards = false) {
  const apps = [
    {
      id: 'app-github',
      kind: 'app',
      title: 'GitHub',
      url: 'https://github.com',
      size: '1x1',
      accentColor: '#334155',
    },
    {
      id: 'app-bilibili',
      kind: 'app',
      title: '哔哩哔哩',
      url: 'https://www.bilibili.com',
      size: '1x1',
      accentColor: '#fb7299',
    },
    {
      id: 'app-figma',
      kind: 'app',
      title: 'Figma',
      url: 'https://figma.com',
      size: '1x1',
      accentColor: '#0f766e',
    },
    {
      id: 'app-linear',
      kind: 'app',
      title: 'Linear',
      url: 'https://linear.app',
      size: '1x1',
      accentColor: '#4f46e5',
    },
    {
      id: 'app-mdn',
      kind: 'app',
      title: 'MDN 文档',
      url: 'https://developer.mozilla.org',
      size: '1x1',
      accentColor: '#0284c7',
    },
    {
      id: 'app-v2ex',
      kind: 'app',
      title: 'V2EX',
      url: 'https://v2ex.com',
      size: '1x1',
      accentColor: '#475569',
    },
    {
      id: 'app-m3',
      kind: 'app',
      title: 'Material 3',
      url: 'https://m3.material.io',
      size: '1x1',
      accentColor: '#6750a4',
    },
    {
      id: 'app-ts',
      kind: 'app',
      title: 'TypeScript',
      url: 'https://www.typescriptlang.org',
      size: '1x1',
      accentColor: '#3178c6',
    },
  ];

  const fortune = {
    id: 'dw-fortune',
    kind: 'declarative',
    widgetId: 'daily-fortune',
    size: '2x2',
    source: 'custom',
  };
  const meal = {
    id: 'dw-meal',
    kind: 'declarative',
    widgetId: 'meal-decider',
    size: '2x2',
    source: 'custom',
  };
  const todo = {
    id: 'dw-todo',
    kind: 'declarative',
    widgetId: 'core-todo',
    size: '4x2',
    source: 'builtin',
  };

  return swapFunCards ? [...apps, meal, fortune, todo] : [...apps, fortune, meal, todo];
}

function makeBaseSettings({
  paradigm = 'zen-bento',
  mode = 'light',
  seedColor = '#2563eb',
  m3Variant = 'tonal-spot',
  wallpaper = { source: 'none', blur: 0, dim: 0, surfaceOpacity: 1 },
  swapFunCards = false,
  tokenOverrides = {},
  customCss = '',
} = {}) {
  return {
    version: 2,
    locale: 'zh-CN',
    theme: {
      paradigm,
      mode,
      seedColor,
      m3Variant,
      fontFamily: 'sans',
      customCss,
      tokenOverrides,
      elementStyles: [],
    },
    wallpaper: {
      source: wallpaper.source ?? 'none',
      presetId: wallpaper.presetId ?? 'aurora-mist',
      liveId: wallpaper.liveId ?? 'aurora',
      blur: wallpaper.blur ?? 0,
      dim: wallpaper.dim ?? 0,
      surfaceOpacity: wallpaper.surfaceOpacity ?? 1,
      autoExtractM3: true,
    },
    clock: {
      use24Hour: true,
      showSeconds: false,
      showHeroClock: true,
    },
    todos: [
      { id: 't1', text: '打磨 v1.1 动效曲线与色彩细节', done: true },
      { id: 't2', text: '午休下楼喝一杯冰美式', done: false },
      { id: 't3', text: '早点下班去江边吹吹风', done: false },
    ],
    notes: [
      {
        id: 'note-1',
        title: '灵感速记',
        content: '生来顺手，生而由你。\n今天把卡片圆角调到了最舒服的弧度。',
        updatedAt: FIXED_TIME.getTime(),
      },
    ],
    activeNoteId: 'note-1',
    layout: {
      zenMode: false,
      useFavicons: false,
      desktopItems: makeDemoDesktopItems(swapFunCards),
      showOmniBar: true,
      showFooter: true,
      footerText: '',
    },
  };
}

function normBox(box) {
  if (!box) return null;
  return {
    x: Number((box.x / VIEWPORT.width).toFixed(5)),
    y: Number((box.y / VIEWPORT.height).toFixed(5)),
    w: Number((box.width / VIEWPORT.width).toFixed(5)),
    h: Number((box.height / VIEWPORT.height).toFixed(5)),
    cx: Number(((box.x + box.width / 2) / VIEWPORT.width).toFixed(5)),
    cy: Number(((box.y + box.height / 2) / VIEWPORT.height).toFixed(5)),
  };
}

async function openSeededPage(context, baseUrl, demoSpecs, settings, kvOverrides = {}) {
  const page = await context.newPage();
  await page.clock.install({ time: FIXED_TIME });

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
    ({ specs, state, kv }) => {
      localStorage.clear();
      localStorage.setItem('omt:l1:locale', 'zh-CN');
      localStorage.setItem(
        'omt:l1:onboarding',
        JSON.stringify({
          schemaVersion: 1,
          status: 'completed',
          tourCompleted: true,
          lastSeenVersion: '1.0.0',
        }),
      );
      localStorage.setItem('omt:l2:custom-declarative-specs', JSON.stringify(specs));
      localStorage.setItem('omt:l2:settings', JSON.stringify({ state, version: 2 }));
      for (const [k, v] of Object.entries(kv)) {
        localStorage.setItem(k, JSON.stringify(v));
      }
    },
    { specs: demoSpecs, state: settings, kv: kvOverrides },
  );

  await page.goto(`${baseUrl}/newtab.html`, { waitUntil: 'domcontentloaded' });
  await page.locator('[data-desktop-grid="true"]').waitFor({ state: 'visible' });
  await page.locator('.omt-widget-slot').first().waitFor({ state: 'visible' });
  await page.waitForTimeout(450);
  return page;
}

async function main() {
  if (!existsSync(path.join(DIST_DIR, 'newtab.html'))) {
    throw new Error('Missing .output/chrome-mv3/newtab.html. Run `pnpm build` first.');
  }
  mkdirSync(OUT_DIR, { recursive: true });

  const demoSpecs = loadDemoSpecs();
  const { server, baseUrl } = await startStaticServer();
  const hasBundled = existsSync(chromium.executablePath());
  const browser = await chromium.launch({
    ...(hasBundled ? {} : { channel: 'chrome' }),
    headless: true,
  });

  const meta = { viewport: VIEWPORT, boxes: {} };

  try {
    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: 2,
      locale: 'zh-CN',
    });

    // 1. Zen Bento Light (Act 1 Dawn)
    console.log('[capture] 01 Zen Bento Light...');
    {
      const page = await openSeededPage(
        context,
        baseUrl,
        demoSpecs,
        makeBaseSettings({
          paradigm: 'zen-bento',
          mode: 'light',
          seedColor: '#2563eb',
        }),
      );
      await page.screenshot({ path: path.join(OUT_DIR, '01-zen-light.png') });

      // Open Theme Studio drawer (Alt+,) for Act 2 transition
      await page.keyboard.press('Alt+,');
      await page.getByRole('dialog').waitFor({ state: 'visible' });
      await page.waitForTimeout(420);

      const m3Btn = page.getByRole('button', { name: /Material You \(M3\)/i });
      const terminalBtn = page.getByRole('button', { name: /Terminal Mono/i });
      meta.boxes.m3Button = normBox(await m3Btn.boundingBox());
      meta.boxes.terminalButton = normBox(await terminalBtn.boundingBox());
      await page.screenshot({ path: path.join(OUT_DIR, '02-zen-studio.png') });

      // Click Material You (M3) & warm terracotta swatch
      await m3Btn.click();
      await page.waitForTimeout(350);
      const swatchBtns = page.locator(
        '[role="dialog"] button[aria-label*="#"], [role="dialog"] button[title]',
      );
      const swatchCount = await swatchBtns.count();
      let pickedBox = null;
      for (let i = 0; i < swatchCount; i += 1) {
        const btn = swatchBtns.nth(i);
        const box = await btn.boundingBox();
        if (box && box.width <= 44 && box.height <= 44 && box.width >= 20) {
          if (!pickedBox && i >= 2) {
            pickedBox = box;
            await btn.click();
            break;
          }
        }
      }
      meta.boxes.seedSwatch = normBox(pickedBox);
      await page.waitForTimeout(450);
      await page.screenshot({ path: path.join(OUT_DIR, '03-m3-light-studio.png') });
      await page.close();
    }

    // 2. Material Design 3 Terracotta Light (full view) & Serene Dark + Terminal Mono Dark
    console.log('[capture] 02 M3 Terracotta, M3 Dark, Terminal Dark...');
    {
      const p1 = await openSeededPage(
        context,
        baseUrl,
        demoSpecs,
        makeBaseSettings({
          paradigm: 'material-you-m3',
          mode: 'light',
          seedColor: '#c25e3e',
          m3Variant: 'tonal-spot',
        }),
      );
      await p1.screenshot({ path: path.join(OUT_DIR, '03-m3-terracotta.png') });
      await p1.close();

      const p2 = await openSeededPage(
        context,
        baseUrl,
        demoSpecs,
        makeBaseSettings({
          paradigm: 'material-you-m3',
          mode: 'dark',
          seedColor: '#6750a4',
          m3Variant: 'tonal-spot',
        }),
      );
      await p2.screenshot({ path: path.join(OUT_DIR, '04-m3-dark.png') });
      await p2.close();

      const p3 = await openSeededPage(
        context,
        baseUrl,
        demoSpecs,
        makeBaseSettings({
          paradigm: 'terminal-mono',
          mode: 'dark',
          seedColor: '#22c55e',
        }),
      );
      await p3.screenshot({ path: path.join(OUT_DIR, '05-terminal-dark.png') });
      await p3.close();
    }

    // 3. Act 3A: OmniBar inline calculation (= 299*0.85 -> 254.15)
    console.log('[capture] 03 OmniBar inline calculator sequence...');
    {
      const page = await openSeededPage(
        context,
        baseUrl,
        demoSpecs,
        makeBaseSettings({
          paradigm: 'material-you-m3',
          mode: 'dark',
          seedColor: '#5b7cfa',
          m3Variant: 'tonal-spot',
        }),
      );
      const input = page
        .locator('input[type="search"], input[role="combobox"], input')
        .first();
      await input.click();
      await page.waitForTimeout(180);
      meta.boxes.omnibar = normBox(await input.boundingBox());

      const steps = [
        '=',
        '= 2',
        '= 29',
        '= 299',
        '= 299*',
        '= 299*0',
        '= 299*0.',
        '= 299*0.8',
        '= 299*0.85',
      ];
      for (let i = 0; i < steps.length; i += 1) {
        await input.fill(steps[i]);
        await page.waitForTimeout(120);
        await page.screenshot({ path: path.join(OUT_DIR, `06-calc-${i}.png`) });
      }
      await page.close();
    }

    // 4. Act 3B & 3C: Fun Widgets (REAL clicks on daily-fortune + meal-decider) & Bento FLIP drag assets
    console.log('[capture] 04 Fun widgets & Bento drag assets...');
    {
      const baseM3 = makeBaseSettings({
        paradigm: 'material-you-m3',
        mode: 'dark',
        seedColor: '#5b7cfa',
        m3Variant: 'tonal-spot',
      });

      const page = await openSeededPage(context, baseUrl, demoSpecs, baseM3);
      const fortuneCard = page.locator('[data-omt-item-id="dw-fortune"]').first();
      const mealCard = page.locator('[data-omt-item-id="dw-meal"]').first();
      const fortuneBtn = fortuneCard.getByRole('button', { name: /再抽一签/ });
      const mealBtn = mealCard.getByRole('button', { name: /换一个/ });

      meta.boxes.fortuneCard = normBox(await fortuneCard.boundingBox());
      meta.boxes.mealCard = normBox(await mealCard.boundingBox());
      meta.boxes.fortuneBtn = normBox(await fortuneBtn.boundingBox());
      meta.boxes.mealBtn = normBox(await mealBtn.boundingBox());

      await page.screenshot({ path: path.join(OUT_DIR, '07-widgets-0-base.png') });

      // Click REAL '再抽一签' until we get a fresh fortune result (prefer 上上签 or 大吉)
      for (let tries = 0; tries < 8; tries += 1) {
        await fortuneBtn.click();
        await page.waitForTimeout(160);
        const txt = (await fortuneCard.textContent()) || '';
        if (txt.includes('上上签') || (tries >= 3 && !txt.includes('灵感满格'))) {
          break;
        }
      }
      await page.waitForTimeout(150);
      await page.screenshot({ path: path.join(OUT_DIR, '07-widgets-1-fortune.png') });

      // Click REAL '换一个' on 今天吃什么 (roll 1)
      await mealBtn.click();
      await page.waitForTimeout(180);
      const firstMeal = (await mealCard.textContent()) || '';
      await page.screenshot({ path: path.join(OUT_DIR, '07-widgets-2-meal1.png') });

      // Click REAL '换一个' again for roll 2 (ensure different dish)
      for (let tries = 0; tries < 5; tries += 1) {
        await mealBtn.click();
        await page.waitForTimeout(180);
        const curMeal = (await mealCard.textContent()) || '';
        if (curMeal !== firstMeal) break;
      }
      await page.screenshot({ path: path.join(OUT_DIR, '07-widgets-3-meal2.png') });
      await mealCard.screenshot({ path: path.join(OUT_DIR, '08-card-meal.png') });
      await fortuneCard.screenshot({
        path: path.join(OUT_DIR, '08-card-fortune-drawn.png'),
      });

      // Copy actual declarative KV keys from localStorage so swapped state shows identical drawn results
      const savedDeclKv = await page.evaluate(() => {
        const out = {};
        for (let i = 0; i < localStorage.length; i += 1) {
          const k = localStorage.key(i);
          if (k?.startsWith('omt:l2:decl-kv:')) {
            out[k] = JSON.parse(localStorage.getItem(k) || 'null');
          }
        }
        return out;
      });
      await page.close();

      // Swapped grid state (dw-meal before dw-fortune) with exact same KV results
      const pSwap = await openSeededPage(
        context,
        baseUrl,
        demoSpecs,
        makeBaseSettings({
          paradigm: 'material-you-m3',
          mode: 'dark',
          seedColor: '#5b7cfa',
          m3Variant: 'tonal-spot',
          swapFunCards: true,
        }),
        savedDeclKv,
      );
      await pSwap.screenshot({ path: path.join(OUT_DIR, '08-drag-after.png') });
      await pSwap.close();
    }

    // 5. Act 4: Transparent glass OhMyTab overlay for Wallpaper Engine video
    console.log('[capture] 05 Transparent Wallpaper UI overlay...');
    {
      const page = await openSeededPage(
        context,
        baseUrl,
        demoSpecs,
        makeBaseSettings({
          paradigm: 'zen-bento',
          mode: 'dark',
          seedColor: '#38bdf8',
          wallpaper: { source: 'none', blur: 0, dim: 0, surfaceOpacity: 0.62 },
        }),
        {
          'omt:l2:decl-kv:dw-fortune:lot': '上上签 · 灵感爆棚',
          'omt:l2:decl-kv:dw-meal:pick': '番茄牛腩饭',
        },
      );
      await page.addStyleTag({
        content: `
          html, body, #root, main, [data-omt-part="wallpaper-backdrop"] {
            background: transparent !important;
            background-color: transparent !important;
            background-image: none !important;
          }
          .omt-card {
            background: rgba(14, 18, 28, 0.48) !important;
            border-color: rgba(255, 255, 255, 0.16) !important;
            backdrop-filter: blur(14px) !important;
          }
        `,
      });
      await page.waitForTimeout(200);
      await page.screenshot({
        path: path.join(OUT_DIR, '09-wallpaper-ui.png'),
        omitBackground: true,
      });
      await page.close();
    }

    // 6. Act 5 / Part 4B: Clean Style Recipes (drawer closed) for Pro CSS live code-to-canvas morph
    console.log('[capture] 06 Clean Pro CSS target plates + manifest snapshot...');
    {
      const recipes = [
        {
          name: '11-clean-swiss.png',
          overrides: {
            '--omt-radius-card': '2px',
            '--omt-radius-control': '2px',
            '--omt-surface-blur': '0px',
          },
        },
        {
          name: '11-clean-glass.png',
          overrides: {
            '--omt-radius-card': '18px',
            '--omt-radius-control': '9999px',
            '--omt-surface-blur': '20px',
            '--omt-surface-opacity': '0.72',
          },
        },
        {
          name: '11-clean-clay.png',
          overrides: {
            '--omt-radius-card': '30px',
            '--omt-radius-control': '9999px',
            '--omt-surface-blur': '0px',
          },
        },
      ];

      for (const rec of recipes) {
        const page = await openSeededPage(
          context,
          baseUrl,
          demoSpecs,
          makeBaseSettings({
            paradigm: 'material-you-m3',
            mode: 'dark',
            seedColor: rec.name.includes('clay') ? '#c25e3e' : '#5b7cfa',
            tokenOverrides: rec.overrides,
          }),
        );
        await page.screenshot({ path: path.join(OUT_DIR, rec.name) });
        await page.close();
      }

      // Copy real built manifest.json for Part 3 X-Ray glass projection
      const manifestRaw = readFileSync(path.join(DIST_DIR, 'manifest.json'), 'utf8');
      meta.manifest = JSON.parse(manifestRaw);
    }

    writeFileSync(path.join(OUT_DIR, 'meta.json'), JSON.stringify(meta, null, 2));
    console.log(
      `[capture] Done! All 2x Retina plates + meta.json written to ${OUT_DIR}`,
    );
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((err) => {
  console.error('[capture] Failed:', err);
  process.exit(1);
});
