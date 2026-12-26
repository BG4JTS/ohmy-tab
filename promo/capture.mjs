import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const DIST_DIR = path.resolve(ROOT, '.output/chrome-mv3');
const OUT_DIR = path.resolve(ROOT, 'promo/.cache/clips');
const CATALOG_PATH = path.resolve(ROOT, 'registry/catalog.json');

const VIEWPORT = { width: 1440, height: 900 };
const FIXED_TIME = new Date('2026-12-20T09:30:00');
const FORCE = process.argv.includes('--force');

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
  return (catalog.declarativeWidgets || []).filter((w) => wanted.has(w.id));
}

function makeDesktopItems() {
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
  return [
    ...apps,
    {
      id: 'decl-daily-fortune',
      kind: 'widget',
      widgetType: 'decl:daily-fortune',
      size: '2x2',
    },
    {
      id: 'decl-meal-decider',
      kind: 'widget',
      widgetType: 'decl:meal-decider',
      size: '2x2',
    },
    { id: 'w-todo', kind: 'widget', widgetType: 'todo', size: '4x2' },
  ];
}

function makeSettings({ paradigm, mode, seedColor, m3Variant = 'tonal-spot' }) {
  return {
    version: 2,
    locale: 'zh-CN',
    theme: {
      paradigm,
      mode,
      seedColor,
      m3Variant,
      fontFamily: paradigm === 'terminal-mono' ? 'mono' : 'sans',
      customCss: '',
      tokenOverrides: {},
      elementStyles: [],
    },
    wallpaper: {
      source: 'none',
      presetId: 'aurora-mist',
      liveId: 'aurora',
      blur: 0,
      dim: 0,
      surfaceOpacity: 1,
      autoExtractM3: true,
    },
    clock: { use24Hour: true, showSeconds: false, showHeroClock: true },
    todos: [
      { id: 't1', text: '打磨 v1.1 动效曲线与色彩细节', done: true },
      { id: 't2', text: '午休下楼喝一杯冰美式', done: false },
      { id: 't3', text: '早点下班去江边吹吹风', done: false },
    ],
    notes: [],
    activeNoteId: null,
    layout: {
      zenMode: false,
      useFavicons: false,
      desktopItems: makeDesktopItems(),
      showOmniBar: true,
      showFooter: true,
      footerText: '',
    },
  };
}

const SHOTS = [
  {
    file: '01-zen-light.png',
    paradigm: 'zen-bento',
    mode: 'light',
    seedColor: '#2563eb',
  },
  {
    file: '03-m3-terracotta.png',
    paradigm: 'material-you-m3',
    mode: 'light',
    seedColor: '#c25934',
    m3Variant: 'expressive',
  },
  {
    file: '12-m3-sage-light.png',
    paradigm: 'material-you-m3',
    mode: 'light',
    seedColor: '#2f7d57',
    m3Variant: 'tonal-spot',
  },
  {
    file: '13-m3-ocean-light.png',
    paradigm: 'material-you-m3',
    mode: 'light',
    seedColor: '#0284c7',
    m3Variant: 'vibrant',
  },
  {
    file: '04-m3-dark.png',
    paradigm: 'material-you-m3',
    mode: 'dark',
    seedColor: '#6750a4',
    m3Variant: 'tonal-spot',
  },
  {
    file: '05-terminal-dark.png',
    paradigm: 'terminal-mono',
    mode: 'dark',
    seedColor: '#22c55e',
  },
];

async function main() {
  if (!existsSync(path.join(DIST_DIR, 'newtab.html'))) {
    throw new Error('Missing .output/chrome-mv3/newtab.html. Run `pnpm build` first.');
  }
  mkdirSync(OUT_DIR, { recursive: true });

  const todo = SHOTS.filter((s) => FORCE || !existsSync(path.join(OUT_DIR, s.file)));
  if (todo.length === 0) {
    console.log('[capture] All 6 tribute theme screenshots already cached.');
    return;
  }

  const demoSpecs = loadDemoSpecs();
  const { server, baseUrl } = await startStaticServer();
  const hasBundled = existsSync(chromium.executablePath());
  const browser = await chromium.launch({
    ...(hasBundled ? {} : { channel: 'chrome' }),
    headless: true,
  });

  try {
    const context = await browser.newContext({
      viewport: VIEWPORT,
      deviceScaleFactor: 2,
      locale: 'zh-CN',
    });

    for (const shot of todo) {
      console.log(`[capture] Rendering ${shot.file}...`);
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

      const state = makeSettings(shot);
      await page.addInitScript(
        ({ specs, s }) => {
          localStorage.clear();
          localStorage.setItem('omt:l1:locale', 'zh-CN');
          localStorage.setItem(
            'omt:l1:onboarding',
            JSON.stringify({
              schemaVersion: 1,
              status: 'completed',
              tourCompleted: true,
              lastSeenVersion: '1.1.0',
            }),
          );
          localStorage.setItem(
            'omt:l2:custom-declarative-specs',
            JSON.stringify(specs),
          );
          localStorage.setItem(
            'omt:l2:settings',
            JSON.stringify({ state: s, version: 2 }),
          );
        },
        { specs: demoSpecs, s: state },
      );

      await page.goto(`${baseUrl}/newtab.html`, { waitUntil: 'domcontentloaded' });
      await page.locator('[data-desktop-grid="true"]').waitFor({ state: 'visible' });
      await page.locator('.omt-widget-slot').first().waitFor({ state: 'visible' });
      await page.waitForTimeout(500);
      await page.screenshot({ path: path.join(OUT_DIR, shot.file) });
      await page.close();
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log('[capture] All 6 tribute showcase screens ready.');
}

main().catch((err) => {
  console.error('[capture] Failed:', err);
  process.exit(1);
});
