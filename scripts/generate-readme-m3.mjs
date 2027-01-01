#!/usr/bin/env node
/**
 * OhMyTab M3 README Asset Generator
 *
 * 1. Fetches today's Bing Daily Wallpaper (zh-CN)
 * 2. Extracts the authentic M3 HCT seed color via OhMyTab's built wallpaper-quantizer
 *    (QuantizerCelebi + Score)
 * 3. Launches Playwright Chromium against .output/chrome-mv3 to capture fresh
 *    live desktop screenshots with the Bing wallpaper + extracted M3 theme
 * 4. Generates frameless, editorial Light & Dark M3 SVG graphics (transparent canvas,
 *    zero card-in-card borders) that blend seamlessly into GitHub Light & Dark modes
 *
 * Usage:
 *   node scripts/generate-readme-m3.mjs            # Full capture + SVG build
 *   node scripts/generate-readme-m3.mjs --svg-only # Fast SVG rebuild using meta.json
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from '@playwright/test';

const ROOT = process.cwd();
const DIST_DIR = path.resolve(ROOT, '.output/chrome-mv3');
const OUT_DIR = path.resolve(ROOT, 'docs/assets/readme');
const ICON_PATH = path.resolve(ROOT, 'public/icon/128.png');
const PKG_PATH = path.resolve(ROOT, 'package.json');
const META_PATH = path.join(OUT_DIR, 'meta.json');

const SVG_ONLY = process.argv.includes('--svg-only');
const pkg = JSON.parse(fs.readFileSync(PKG_PATH, 'utf8'));
const VERSION = `v${pkg.version}`;

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function hexToRgba(hex, alpha) {
  const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(
    String(hex || '').trim(),
  );
  if (!m) return `rgba(47, 129, 247, ${alpha})`;
  const r = Number.parseInt(m[1], 16);
  const g = Number.parseInt(m[2], 16);
  const b = Number.parseInt(m[3], 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function escapeXml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

function truncateText(text, maxLen) {
  const s = String(text || '').trim();
  if (s.length <= maxLen) return s;
  return `${s.slice(0, Math.max(1, maxLen - 1))}…`;
}

function paletteFromComputedTokens(seedHex, tokens, isDark) {
  return {
    seed: seedHex.toLowerCase(),
    surface: tokens['--omt-bg'],
    surfaceLowest: tokens['--omt-surface-lowest'],
    surfaceLow: tokens['--omt-surface-low'],
    surfaceContainer: tokens['--omt-surface'],
    surfaceHigh: tokens['--omt-surface-high'],
    surfaceHighest: tokens['--omt-surface-highest'],
    onSurface: tokens['--omt-on-surface'],
    onSurfaceVariant: tokens['--omt-on-surface-variant'],
    primary: tokens['--omt-primary'],
    onPrimary: tokens['--omt-on-primary'],
    primaryContainer: tokens['--omt-primary-container'],
    onPrimaryContainer: tokens['--omt-on-primary-container'],
    secondaryContainer: tokens['--omt-secondary-container'],
    onSecondaryContainer: tokens['--omt-on-secondary-container'],
    tertiaryContainer: tokens['--omt-tertiary-container'],
    onTertiaryContainer: tokens['--omt-on-tertiary-container'],
    outline: tokens['--omt-outline'],
    outlineVariant: tokens['--omt-outline-variant'],
    hairline: isDark ? 'rgba(255, 255, 255, 0.10)' : 'rgba(24, 24, 27, 0.10)',
    trackBg: isDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(24, 24, 27, 0.08)',
    glowPrimary: hexToRgba(tokens['--omt-primary'], isDark ? 0.24 : 0.16),
  };
}

async function fetchBingDailyWallpaper() {
  const endpoints = [
    'https://cn.bing.com/HPImageArchive.aspx?format=js&idx=0&n=1&mkt=zh-CN',
    'https://www.bing.com/HPImageArchive.aspx?format=js&idx=0&n=1&mkt=zh-CN',
  ];

  let lastError = null;
  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, {
        headers: { 'User-Agent': 'OhMyTab-ReadmeGenerator/1.0' },
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const img = json?.images?.[0];
      if (!img?.url) throw new Error('Missing Bing image entry');

      const host = new URL(endpoint).origin;
      const imageUrl = img.url.startsWith('http') ? img.url : `${host}${img.url}`;
      const imgRes = await fetch(imageUrl, {
        headers: { 'User-Agent': 'OhMyTab-ReadmeGenerator/1.0' },
      });
      if (!imgRes.ok) throw new Error(`Image HTTP ${imgRes.status}`);
      const buffer = Buffer.from(await imgRes.arrayBuffer());
      const contentType = imgRes.headers.get('content-type') || 'image/jpeg';

      return {
        title: img.title || 'Bing 每日壁纸',
        copyright: img.copyright || 'Bing Daily Wallpaper',
        date: img.startdate || '',
        imageUrl,
        buffer,
        contentType,
      };
    } catch (err) {
      lastError = err;
    }
  }
  throw new Error(`Failed to fetch Bing Daily Wallpaper: ${String(lastError)}`);
}

function startStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0] || '/');
      const rel = urlPath === '/' ? '/newtab.html' : urlPath;
      const target = path.resolve(DIST_DIR, `.${rel}`);
      if (
        !target.startsWith(DIST_DIR) ||
        !fs.existsSync(target) ||
        fs.statSync(target).isDirectory()
      ) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      const ext = path.extname(target).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      fs.createReadStream(target).pipe(res);
    });
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function extractSeedFromBingImage(browser, baseUrl, bing) {
  const chunksDir = path.join(DIST_DIR, 'chunks');
  const quantChunk = fs
    .readdirSync(chunksDir)
    .find((f) => f.startsWith('wallpaper-quantizer-') && f.endsWith('.js'));
  if (!quantChunk) {
    throw new Error('Could not find built wallpaper-quantizer chunk');
  }

  const page = await browser.newPage();
  try {
    await page.goto(`${baseUrl}/newtab.html`, { waitUntil: 'domcontentloaded' });
    const b64 = bing.buffer.toString('base64');
    const seed = await page.evaluate(
      async ({ chunkUrl, base64, contentType }) => {
        const mod = await import(chunkUrl);
        const fn =
          mod.extractSeedColorFromBlob ||
          Object.values(mod).find((v) => typeof v === 'function');
        const bin = atob(base64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const blob = new Blob([bytes], { type: contentType });
        return await fn(blob, 5000);
      },
      {
        chunkUrl: `${baseUrl}/chunks/${quantChunk}`,
        base64: b64,
        contentType: bing.contentType,
      },
    );
    return typeof seed === 'string' && /^#[0-9a-f]{6}$/i.test(seed)
      ? seed.toLowerCase()
      : '#2f81f7';
  } finally {
    await page.close();
  }
}

async function captureLiveView(browser, baseUrl, bing, opts) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 2,
    locale: 'zh-CN',
  });
  const page = await context.newPage();

  try {
    await page.clock.install({ time: new Date('2026-06-15T09:30:00') });

    await page.route('**/*', (route) => {
      const url = route.request().url();
      if (url === bing.imageUrl) {
        return route.fulfill({
          status: 200,
          contentType: bing.contentType,
          headers: { 'Access-Control-Allow-Origin': '*' },
          body: bing.buffer,
        });
      }
      if (
        url.startsWith(baseUrl) ||
        url.startsWith('data:') ||
        url.startsWith('blob:')
      ) {
        return route.continue();
      }
      return route.abort();
    });

    await page.addInitScript(
      ({ paradigm, mode, seedColor, imageUrl, title, copyright, dim }) => {
        localStorage.removeItem('omt:l1:theme-snapshot');
        const state = {
          version: 2,
          locale: 'zh-CN',
          theme: {
            paradigm,
            mode,
            seedColor,
            m3Variant: 'tonal-spot',
            fontFamily: 'sans',
            customCss: '',
          },
          wallpaper: {
            source: 'online',
            presetId: 'aurora-mist',
            bingIndex: 0,
            bingMarket: 'zh-CN',
            bingResolution: '1920',
            onlineCategory: 'custom',
            customUrl: imageUrl,
            onlineTitle: title,
            onlineAuthor: copyright,
            onlineDominantColor: seedColor,
            liveId: 'aurora',
            blur: 0,
            dim,
            surfaceOpacity: paradigm === 'material-you-m3' ? 0.94 : 0.88,
            autoExtractM3: true,
          },
        };
        localStorage.setItem('omt:l2:settings', JSON.stringify({ state, version: 2 }));
      },
      {
        paradigm: opts.paradigm,
        mode: opts.mode,
        seedColor: opts.seedColor,
        imageUrl: bing.imageUrl,
        title: bing.title,
        copyright: bing.copyright,
        dim: opts.dim,
      },
    );

    await page.goto(`${baseUrl}/newtab.html`, { waitUntil: 'domcontentloaded' });
    await page.locator('[data-desktop-grid="true"]').waitFor({ state: 'visible' });
    await page.locator('.omt-widget-slot').first().waitFor({ state: 'visible' });

    await page.waitForFunction(
      ({ p, m }) =>
        document.documentElement.getAttribute('data-paradigm') === p &&
        document.documentElement.getAttribute('data-mode') === m,
      { p: opts.paradigm, m: opts.mode },
      { timeout: 10_000 },
    );

    await page.waitForFunction(
      () => {
        const el = document.querySelector('.omt-backdrop-media');
        if (!el) return false;
        const bg = getComputedStyle(el).backgroundImage || '';
        return bg.includes('url(');
      },
      null,
      { timeout: 10_000 },
    );

    await page.evaluate(async (url) => {
      const img = new Image();
      img.src = url;
      try {
        await img.decode();
      } catch {
        // ignore
      }
    }, bing.imageUrl);

    await page.waitForTimeout(700);
    const dialog = page.locator('[role="dialog"]');
    if ((await dialog.count()) > 0) {
      await page.keyboard.press('Escape');
      await dialog
        .first()
        .waitFor({ state: 'detached', timeout: 3000 })
        .catch(() => {});
    }

    await page.waitForTimeout(400);

    const computedTokens = await page.evaluate(() => {
      const cs = getComputedStyle(document.documentElement);
      const keys = [
        '--omt-bg',
        '--omt-surface-lowest',
        '--omt-surface-low',
        '--omt-surface',
        '--omt-surface-high',
        '--omt-surface-highest',
        '--omt-on-surface',
        '--omt-on-surface-variant',
        '--omt-primary',
        '--omt-on-primary',
        '--omt-primary-container',
        '--omt-on-primary-container',
        '--omt-secondary-container',
        '--omt-on-secondary-container',
        '--omt-tertiary-container',
        '--omt-on-tertiary-container',
        '--omt-outline',
        '--omt-outline-variant',
      ];
      const out = {};
      for (const k of keys) out[k] = cs.getPropertyValue(k).trim();
      return out;
    });

    const outFile = path.join(OUT_DIR, opts.filename);
    await page.screenshot({ path: outFile, type: 'png' });
    console.log(`  [shot] ${opts.filename} (${opts.paradigm} / ${opts.mode})`);
    return computedTokens;
  } finally {
    await context.close();
  }
}

/* ── Frameless Editorial M3 SVG Generators ────────────────────────────────── */

/**
 * 1. Frameless M3 Editorial Hero — NO outer box, NO borders.
 *    Transparent canvas melts directly into GitHub Light (#ffffff) & Dark (#0d1117).
 */
function buildFramelessHeroSvg(p, iconDataUri, bing, lang = 'zh') {
  const isEn = lang === 'en';
  const bingTitle = escapeXml(truncateText(bing.title, 18));
  const seedUpper = p.seed.toUpperCase();
  const aria = isEn
    ? 'OhMyTab — Ready from tab one. Built to be yours.'
    : 'OhMyTab — 生来顺手，生而由你';
  const slogan = isEn
    ? 'Ready from tab one. Built to be yours.  ·  Zero Telemetry · &lt;16ms Cold Start · Material You (M3)'
    : '生来顺手，生而由你。  ·  零追踪、&lt;16ms 冷启动、完整 Material You (M3)';
  const seedLine = isEn
    ? `Live Bing Seed ${seedUpper} · Auto Light &amp; Dark HCT`
    : `今日 Bing《${bingTitle}》实时取色 ${seedUpper} · 明暗自适应`;
  const stripX = isEn ? 304 : 274;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="218" viewBox="0 0 960 218" fill="none" role="img" aria-label="${aria}">
  <defs>
    <radialGradient id="aura" cx="50%" cy="28%" r="36%">
      <stop offset="0%" stop-color="${p.glowPrimary}" />
      <stop offset="100%" stop-color="${p.glowPrimary}" stop-opacity="0" />
    </radialGradient>
    <clipPath id="iconClip">
      <rect x="444" y="16" width="72" height="72" rx="22" />
    </clipPath>
  </defs>
  <style>
    .font-sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif; }
    .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    @keyframes softBreathe {
      0%, 100% { opacity: 0.95; }
      50% { opacity: 0.55; }
    }
    .aura { animation: softBreathe 5.5s ease-in-out infinite; }
  </style>

  <!-- Soft ambient HCT glow only — zero card box -->
  <ellipse cx="480" cy="64" rx="240" ry="74" fill="url(#aura)" class="aura" />

  <!-- Centered Icon -->
  <image href="${iconDataUri}" x="444" y="16" width="72" height="72" clip-path="url(#iconClip)" />

  <!-- Display Wordmark + Version Pill -->
  <text x="454" y="134" text-anchor="middle" class="font-sans" font-size="40" font-weight="800" letter-spacing="-1.2" fill="${p.onSurface}">OhMyTab</text>
  <rect x="548" y="109" width="66" height="24" rx="12" fill="${p.primaryContainer}" />
  <text x="581" y="125" text-anchor="middle" class="font-mono" font-size="11.5" font-weight="700" fill="${p.onPrimaryContainer}">${escapeXml(VERSION)}</text>

  <!-- One-line Slogan -->
  <text x="480" y="166" text-anchor="middle" class="font-sans" font-size="${isEn ? 15.5 : 17}" font-weight="600" fill="${p.onSurfaceVariant}">${slogan}</text>

  <!-- Minimalist Live HCT Palette Strip -->
  <g transform="translate(${stripX}, 186)">
    <circle cx="8" cy="10" r="5.5" fill="${p.seed}" />
    <circle cx="22" cy="10" r="5.5" fill="${p.primary}" />
    <circle cx="36" cy="10" r="5.5" fill="${p.primaryContainer}" />
    <circle cx="50" cy="10" r="5.5" fill="${p.tertiaryContainer}" />
    <text x="68" y="14" class="font-mono" font-size="11.5" fill="${p.onSurfaceVariant}">${seedLine}</text>
  </g>
</svg>`;
}

/**
 * 2. Frameless M3 Editorial Metrics & Visual Benchmark Bar with sequential spotlight animation.
 */
function buildPerfStripSvg(p, lang = 'zh') {
  const isEn = lang === 'en';
  const stats = isEn
    ? [
        { val: '< 16ms', label: 'Zero-FOUC First Paint', delay: '0s' },
        { val: '113 KB', label: 'Cold Preload (gzip)', delay: '1.2s' },
        { val: '0% GPU', label: 'Paused When Hidden', delay: '2.4s' },
        { val: '36 / 36', label: 'WCAG AA Contrast', delay: '3.6s' },
        { val: '0', label: 'Telemetry Requests', delay: '4.8s' },
      ]
    : [
        { val: '< 16ms', label: '零白屏首帧', delay: '0s' },
        { val: '113 KB', label: '首屏预加载 (gzip)', delay: '1.2s' },
        { val: '0% GPU', label: '后台标签页休眠', delay: '2.4s' },
        { val: '36 / 36', label: 'WCAG AA 对比度', delay: '3.6s' },
        { val: '0', label: '遥测与追踪请求', delay: '4.8s' },
      ];

  const colW = 192;
  const statCols = stats
    .map((s, i) => {
      const cx = i * colW + colW / 2;
      const divider =
        i > 0
          ? `<line x1="${i * colW}" y1="18" x2="${i * colW}" y2="76" stroke="${p.hairline}" stroke-width="1" />`
          : '';
      return `${divider}
  <g class="stat-node" style="animation-delay: ${s.delay}">
    <text x="${cx}" y="48" text-anchor="middle" class="font-mono stat-val" font-size="30" font-weight="800" letter-spacing="-0.8" fill="${p.onSurface}">${escapeXml(s.val)}</text>
    <rect x="${cx - 18}" y="55" width="36" height="3" rx="1.5" fill="${p.primary}" class="stat-bar" style="animation-delay: ${s.delay}" />
    <text x="${cx}" y="76" text-anchor="middle" class="font-sans" font-size="12.5" font-weight="500" fill="${p.onSurfaceVariant}">${escapeXml(s.label)}</text>
  </g>`;
    })
    .join('\n');

  const omtNote = isEn
    ? '113 KB · &lt;16ms Paint · storage-only perms · 0 trackers'
    : '113 KB · &lt;16ms 首帧 · 仅 storage 默认权限 · 0 追踪';
  const otherLabel = isEn ? 'Typical Portal' : '常见商业新标签页';
  const otherNote = isEn
    ? '1.5–4 MB+ · White flash · Cloud lock-in &amp; trackers'
    : '1.5–4 MB+ · 白屏闪烁 · 云账号与埋点';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="202" viewBox="0 0 960 202" fill="none" role="img" aria-label="${isEn ? 'OhMyTab Performance Benchmark' : 'OhMyTab 实测性能对比'}">
  <style>
    .font-sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; }
    .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    @keyframes spotBar {
      0%, 100% { opacity: 0.16; transform: scaleX(0.55); }
      14%, 24% { opacity: 1; transform: scaleX(1.25); }
      38% { opacity: 0.16; transform: scaleX(0.55); }
    }
    @keyframes beamMove {
      0% { stroke-dashoffset: 920; }
      100% { stroke-dashoffset: -220; }
    }
    .stat-bar {
      transform-box: fill-box;
      transform-origin: center;
      animation: spotBar 6s cubic-bezier(0.05, 0.7, 0.1, 1) infinite;
    }
    .beam-line {
      stroke-dasharray: 120 920;
      animation: beamMove 6s linear infinite;
    }
  </style>

  <!-- Top: 5 Giant Display Figures sequentially illuminated -->
  ${statCols}

  <!-- Connected Horizontal Signal Rail with traveling HCT pulse -->
  <line x1="24" y1="102" x2="936" y2="102" stroke="${p.hairline}" stroke-width="1.5" />
  <line x1="24" y1="102" x2="936" y2="102" stroke="${p.primary}" stroke-width="2" stroke-linecap="round" class="beam-line" />

  <!-- Bottom: Clean Horizontal Bar Comparison -->
  <g transform="translate(24, 124)">
    <text x="0" y="14" class="font-sans" font-size="12.5" font-weight="700" fill="${p.onSurface}">OhMyTab</text>
    <rect x="136" y="2" width="62" height="16" rx="8" fill="${p.primary}" />
    <text x="210" y="14" class="font-mono" font-size="12" font-weight="700" fill="${p.primary}">${omtNote}</text>

    <text x="0" y="48" class="font-sans" font-size="12.5" font-weight="500" fill="${p.onSurfaceVariant}">${otherLabel}</text>
    <rect x="136" y="36" width="520" height="16" rx="8" fill="${p.trackBg}" />
    <text x="668" y="48" class="font-mono" font-size="11.5" fill="${p.onSurfaceVariant}">${otherNote}</text>
  </g>
</svg>`;
}

/**
 * 3. Frameless Animated Signal-Flow Diagram connecting all 4 core subsystems.
 *    A glowing HCT pulse travels along the spine and sequentially lights up each milestone.
 */
function buildFlowSvg(p, lang = 'zh') {
  const isEn = lang === 'en';
  const nodes = isEn
    ? [
        {
          x: 120,
          num: '01',
          title: 'Zero-FOUC Boot',
          sub1: 'boot.js Sync L1',
          sub2: '<16ms First Paint',
          delay: '0s',
          bg: p.primaryContainer,
          fg: p.onPrimaryContainer,
        },
        {
          x: 360,
          num: '02',
          title: 'Themes & Studio',
          sub1: 'Zen · M3 HCT · Mono',
          sub2: 'L1 / L2 / L3 Styling',
          delay: '1.5s',
          bg: p.secondaryContainer,
          fg: p.onSecondaryContainer,
        },
        {
          x: 600,
          num: '03',
          title: 'Wallpaper Engine 3.0',
          sub1: '.pkg WebGL2 · 7 Engines',
          sub2: 'OPFS · 0% GPU Idle',
          delay: '3.0s',
          bg: p.tertiaryContainer,
          fg: p.onTertiaryContainer,
        },
        {
          x: 840,
          num: '04',
          title: 'Bento & MV3 Sandbox',
          sub1: '9 Blueprints · 4+1',
          sub2: 'omt:* RPC · Dotfiles',
          delay: '4.5s',
          bg: p.primaryContainer,
          fg: p.onPrimaryContainer,
        },
      ]
    : [
        {
          x: 120,
          num: '01',
          title: '零白屏冷启动',
          sub1: 'boot.js 同步 L1',
          sub2: '<16ms 首帧直出',
          delay: '0s',
          bg: p.primaryContainer,
          fg: p.onPrimaryContainer,
        },
        {
          x: 360,
          num: '02',
          title: '范式与样式工作室',
          sub1: 'Zen · M3 HCT · Mono',
          sub2: 'L1 / L2 / L3 渐进定制',
          delay: '1.5s',
          bg: p.secondaryContainer,
          fg: p.onSecondaryContainer,
        },
        {
          x: 600,
          num: '03',
          title: '壁纸引擎 3.0',
          sub1: '.pkg WebGL2 · 7 源',
          sub2: 'OPFS · 0% GPU 休眠',
          delay: '3.0s',
          bg: p.tertiaryContainer,
          fg: p.onTertiaryContainer,
        },
        {
          x: 840,
          num: '04',
          title: 'Bento & MV3 沙箱',
          sub1: '9 蓝图 · 4+1 生态',
          sub2: 'omt:* RPC · Dotfiles',
          delay: '4.5s',
          bg: p.primaryContainer,
          fg: p.onPrimaryContainer,
        },
      ];

  const nodesXml = nodes
    .map(
      (n) => `
  <g>
    <!-- Expanding glow ring synced with traveling pulse -->
    <circle cx="${n.x}" cy="52" r="24" fill="${p.primary}" class="node-ring" style="animation-delay: ${n.delay}" />
    <circle cx="${n.x}" cy="52" r="22" fill="${n.bg}" stroke="${p.primary}" stroke-width="1.5" class="node-core" style="animation-delay: ${n.delay}" />
    <text x="${n.x}" y="57" text-anchor="middle" class="font-mono" font-size="13" font-weight="800" fill="${n.fg}">${n.num}</text>
    <text x="${n.x}" y="102" text-anchor="middle" class="font-sans" font-size="15" font-weight="800" fill="${p.onSurface}">${escapeXml(n.title)}</text>
    <text x="${n.x}" y="124" text-anchor="middle" class="font-mono" font-size="11.5" font-weight="600" fill="${p.primary}">${escapeXml(n.sub1)}</text>
    <text x="${n.x}" y="144" text-anchor="middle" class="font-sans" font-size="12" fill="${p.onSurfaceVariant}">${escapeXml(n.sub2)}</text>
  </g>`,
    )
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="168" viewBox="0 0 960 168" fill="none" role="img" aria-label="OhMyTab 全链路运行架构">
  <style>
    .font-sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; }
    .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    @keyframes flowPulse {
      0% { stroke-dashoffset: 840; }
      100% { stroke-dashoffset: -120; }
    }
    @keyframes ringLight {
      0%, 100% { opacity: 0; transform: scale(0.95); }
      10%, 22% { opacity: 0.28; transform: scale(1.42); }
      34% { opacity: 0; transform: scale(1.55); }
    }
    @keyframes coreLight {
      0%, 100% { stroke-opacity: 0.25; }
      10%, 22% { stroke-opacity: 1; }
      34% { stroke-opacity: 0.25; }
    }
    .flow-beam {
      stroke-dasharray: 110 850;
      animation: flowPulse 6s linear infinite;
    }
    .node-ring {
      transform-box: fill-box;
      transform-origin: center;
      animation: ringLight 6s cubic-bezier(0.05, 0.7, 0.1, 1) infinite;
    }
    .node-core {
      animation: coreLight 6s cubic-bezier(0.05, 0.7, 0.1, 1) infinite;
    }
  </style>

  <!-- Continuous spine connecting all 4 milestones -->
  <line x1="120" y1="52" x2="840" y2="52" stroke="${p.hairline}" stroke-width="2" />
  <line x1="120" y1="52" x2="840" y2="52" stroke="${p.primary}" stroke-width="3" stroke-linecap="round" class="flow-beam" />

  ${nodesXml}
</svg>`;
}

/**
 * 3. Frameless 3-Column Editorial Capability Spec Sheet.
 *    Clean typography + 3 M3 Tonal icon circles + hairlines. Zero cards, zero boxes.
 */
function buildPillarsSvg(p, lang = 'zh') {
  const isEn = lang === 'en';
  const cols = isEn
    ? [
        {
          num: '01',
          title: '3-Layer Style Studio',
          badgeBg: p.primaryContainer,
          badgeFg: p.onPrimaryContainer,
          rows: [
            ['L1 Style Lab', 'Recipes · glass, radii & opacity sliders'],
            ['L2 Click-to-Style', 'Direct canvas edit via data-omt-part'],
            ['L3 Pro CSS', '--omt-* autocomplete · Safe Mode reset'],
          ],
        },
        {
          num: '02',
          title: 'Wallpaper Engine 3.0',
          badgeBg: p.secondaryContainer,
          badgeFg: p.onSecondaryContainer,
          rows: [
            ['Native .pkg WebGL2', '12 GLSL effects · particles · FFT audio'],
            ['Mode Link & Showcase', 'Light/Dark scenes · hold Space to view'],
            ['7 Engines + OPFS', 'Bing · live canvas · 4K video · 0% idle'],
          ],
        },
        {
          num: '03',
          title: 'Bento & MV3 Sandbox',
          badgeBg: p.tertiaryContainer,
          badgeFg: p.onTertiaryContainer,
          rows: [
            ['OmniBar 2.0', '> commands · = calc · FLIP drag-drop'],
            ['9 Blueprints + 4+1', 'Glance · Homepage · RSS · YAML editor'],
            ['Null-Origin MV3', 'omt:* RPC · 4-tier safety · Dotfiles'],
          ],
        },
      ]
    : [
        {
          num: '01',
          title: '三层样式工作室',
          badgeBg: p.primaryContainer,
          badgeFg: p.onPrimaryContainer,
          rows: [
            ['L1 样式实验室', '一键配方 · 毛玻璃与圆角滑块'],
            ['L2 点选即改', '桌面直点 data-omt-part 部件'],
            ['L3 Pro CSS', '--omt-* 补全 · Safe Mode 秒回退'],
          ],
        },
        {
          num: '02',
          title: '壁纸引擎 3.0',
          badgeBg: p.secondaryContainer,
          badgeFg: p.onSecondaryContainer,
          rows: [
            ['原生 .pkg 渲染', 'WebGL2 · 12 特效 · 粒子 · 音频 FFT'],
            ['明暗联动赏画', '深浅独立壁纸 · 长按 Space 隐藏 UI'],
            ['7 源离线缓存', 'Bing · 画布 · 4K 视频 · OPFS 存储'],
          ],
        },
        {
          num: '03',
          title: '工作台与开放沙箱',
          badgeBg: p.tertiaryContainer,
          badgeFg: p.onTertiaryContainer,
          rows: [
            ['OmniBar 2.0', '> 命令 · = 计算器 · FLIP 网格拖拽'],
            ['9 蓝图 + 4+1', 'Glance · Homepage · RSS · YAML'],
            ['零源 MV3 沙箱', 'omt:* RPC · 4 级安全 · Dotfiles JSON'],
          ],
        },
      ];

  const colW = 320;
  const rendered = cols
    .map((c, idx) => {
      const x = idx * colW;
      const divider =
        idx > 0
          ? `<line x1="${x}" y1="14" x2="${x}" y2="194" stroke="${p.hairline}" stroke-width="1" />`
          : '';
      const rowsXml = c.rows
        .map(
          ([k, v], rIdx) => `
      <text x="${x + 24}" y="${92 + rIdx * 36}" class="font-sans" font-size="13.5" font-weight="700" fill="${p.onSurface}">${escapeXml(k)}</text>
      <text x="${x + 24}" y="${110 + rIdx * 36}" class="font-sans" font-size="12" fill="${p.onSurfaceVariant}">${escapeXml(v)}</text>`,
        )
        .join('');

      return `${divider}
  <g>
    <circle cx="${x + 42}" cy="38" r="18" fill="${c.badgeBg}" />
    <text x="${x + 42}" y="42.5" text-anchor="middle" class="font-mono" font-size="12" font-weight="800" fill="${c.badgeFg}">${c.num}</text>
    <text x="${x + 72}" y="44" class="font-sans" font-size="18" font-weight="800" fill="${p.onSurface}">${escapeXml(c.title)}</text>
    ${rowsXml}
  </g>`;
    })
    .join('\n');

  return `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="208" viewBox="0 0 960 208" fill="none" role="img" aria-label="OhMyTab 三大核心能力">
  <style>
    .font-sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; }
    .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
  </style>
  ${rendered}
</svg>`;
}

function buildPillButtonSvg(p, { width, label, variant, iconPath }) {
  const isFilled = variant === 'filled';
  const isTonal = variant === 'tonal';
  const bg = isFilled ? p.primary : isTonal ? p.secondaryContainer : 'none';
  const fg = isFilled ? p.onPrimary : isTonal ? p.onSecondaryContainer : p.onSurface;
  const stroke = isFilled || isTonal ? 'none' : p.outlineVariant;
  const textX = iconPath ? 40 : width / 2;
  const anchor = iconPath ? 'start' : 'middle';

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="40" viewBox="0 0 ${width} 40" fill="none" role="img" aria-label="${escapeXml(label)}">
  <style>
    .font-sans { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif; }
  </style>
  <rect x="1" y="1" width="${width - 2}" height="38" rx="19" fill="${bg}" ${stroke !== 'none' ? `stroke="${stroke}" stroke-width="1"` : ''} />
  ${iconPath ? `<g transform="translate(15, 11)" fill="${fg}">${iconPath}</g>` : ''}
  <text x="${textX}" y="24.5" text-anchor="${anchor}" class="font-sans" font-size="13.5" font-weight="700" fill="${fg}">${escapeXml(label)}</text>
</svg>`;
}

const CHROME_ICON_PATH =
  '<path d="M9 1.5A7.5 7.5 0 1 0 16.5 9 7.508 7.508 0 0 0 9 1.5Zm0 4.5a3 3 0 1 1-3 3 3 3 0 0 1 3-3Zm5.91 1.5h-4.18A4.49 4.49 0 0 1 13.5 9a4.44 4.44 0 0 1-.61 2.25L9.9 16.43A7.5 7.5 0 0 0 14.91 7.5ZM9 4.5a4.5 4.5 0 0 0-3.89 2.25L3.02 3.13A7.49 7.49 0 0 1 14.33 4.5H9Z"/>';

const EDGE_ICON_PATH =
  '<path d="M10.36 16.38c-.12.01-.24.01-.36.01-.8 0-1.78-.47-2.56-1.32a5.06 5.06 0 0 1-1.22-3.44c0-1.06.39-1.92.9-2.55.94-1.15 2.67-1.19 5.26-1.19 1.26 0 2.04-.34 2.46-.52.16-.07.26-.12.33-.12.14 0 .21.08.21.23 0 .14-.07.24-.32.56l-.05.08a7.5 7.5 0 0 1-4.65 2.88Zm-2.34.06A7.5 7.5 0 0 1 1.5 9c0-.96.55-1.75 1.42-2.31A5.25 5.25 0 0 1 6 5.81c1.71 0 2.73.57 3.32 1.24.06.06.11.12.11.12A1.88 1.88 0 0 0 9 7.13a1.88 1.88 0 0 0-.9.23 4.76 4.76 0 0 0-1.31.96 4.76 4.76 0 0 0-1.31 3.31c0 1.6.64 2.97 1.53 3.94.31.34.66.63 1.02.87Zm2.36-6.24c.2-.21.49-.51.49-1.2 0-.64-.25-1.63-1-2.45C9.12 5.71 7.89 5.06 6 5.06c-1.19 0-2.48.35-3.49 1a7.5 7.5 0 0 1 6.49-4.56c4.14 0 7.5 3 7.5 6.38 0 2.1-1.65 3.64-3.75 3.64-1.5 0-2.55-.49-2.55-1.01 0-.11.08-.19.18-.31Z"/>';

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });

  let bing;
  let seedColor;
  let lightPalette;
  let darkPalette;

  if (SVG_ONLY && fs.existsSync(META_PATH)) {
    const cached = JSON.parse(fs.readFileSync(META_PATH, 'utf8'));
    bing = cached.bing;
    seedColor = cached.seedColor;
    lightPalette = cached.lightPalette;
    darkPalette = cached.darkPalette;
    if (!lightPalette || !darkPalette) {
      throw new Error('meta.json missing full palettes; run without --svg-only once.');
    }
    console.log(
      `Rebuilding SVGs from cached Bing seed ${seedColor} (${bing.title})...`,
    );
  } else {
    if (!fs.existsSync(path.join(DIST_DIR, 'newtab.html'))) {
      throw new Error(
        'Missing .output/chrome-mv3/newtab.html — run `pnpm build` first.',
      );
    }

    console.log('1. Fetching today’s Bing Daily Wallpaper (zh-CN)...');
    bing = await fetchBingDailyWallpaper();
    console.log(`   Bing: ${bing.title} (${bing.date})`);

    const { server, baseUrl } = await startStaticServer();
    const launchOpts = fs.existsSync(chromium.executablePath())
      ? { headless: true }
      : { headless: true, channel: 'chrome' };
    const browser = await chromium.launch(launchOpts);

    try {
      console.log('2. Extracting real M3 HCT seed color via wallpaper-quantizer...');
      seedColor = await extractSeedFromBingImage(browser, baseUrl, bing);
      console.log(`   Extracted M3 Seed: ${seedColor}`);

      console.log('3. Capturing fresh live screenshots with Bing wallpaper...');
      const lightTokens = await captureLiveView(browser, baseUrl, bing, {
        paradigm: 'material-you-m3',
        mode: 'light',
        seedColor,
        dim: 0.08,
        filename: 'capture-m3-light.png',
      });
      const darkTokens = await captureLiveView(browser, baseUrl, bing, {
        paradigm: 'material-you-m3',
        mode: 'dark',
        seedColor,
        dim: 0.24,
        filename: 'capture-m3-dark.png',
      });
      await captureLiveView(browser, baseUrl, bing, {
        paradigm: 'zen-bento',
        mode: 'dark',
        seedColor,
        dim: 0.22,
        filename: 'capture-zen-dark.png',
      });
      await captureLiveView(browser, baseUrl, bing, {
        paradigm: 'terminal-mono',
        mode: 'dark',
        seedColor,
        dim: 0.34,
        filename: 'capture-terminal-dark.png',
      });

      lightPalette = paletteFromComputedTokens(seedColor, lightTokens, false);
      darkPalette = paletteFromComputedTokens(seedColor, darkTokens, true);
    } finally {
      await browser.close();
      server.close();
    }
  }

  // Clean up old boxy SVGs so docs/assets/readme/ stays spotless
  for (const f of fs.readdirSync(OUT_DIR)) {
    if (f.endsWith('.svg')) {
      fs.unlinkSync(path.join(OUT_DIR, f));
    }
  }

  console.log('4. Generating frameless editorial M3 SVG assets...');
  const iconDataUri = `data:image/png;base64,${fs.readFileSync(ICON_PATH).toString('base64')}`;

  const files = {
    'hero-zh-light.svg': buildFramelessHeroSvg(lightPalette, iconDataUri, bing, 'zh'),
    'hero-zh-dark.svg': buildFramelessHeroSvg(darkPalette, iconDataUri, bing, 'zh'),
    'hero-en-light.svg': buildFramelessHeroSvg(lightPalette, iconDataUri, bing, 'en'),
    'hero-en-dark.svg': buildFramelessHeroSvg(darkPalette, iconDataUri, bing, 'en'),
    'perf-strip-zh-light.svg': buildPerfStripSvg(lightPalette, 'zh'),
    'perf-strip-zh-dark.svg': buildPerfStripSvg(darkPalette, 'zh'),
    'perf-strip-en-light.svg': buildPerfStripSvg(lightPalette, 'en'),
    'perf-strip-en-dark.svg': buildPerfStripSvg(darkPalette, 'en'),
    'flow-zh-light.svg': buildFlowSvg(lightPalette, 'zh'),
    'flow-zh-dark.svg': buildFlowSvg(darkPalette, 'zh'),
    'flow-en-light.svg': buildFlowSvg(lightPalette, 'en'),
    'flow-en-dark.svg': buildFlowSvg(darkPalette, 'en'),
    'pillars-zh-light.svg': buildPillarsSvg(lightPalette, 'zh'),
    'pillars-zh-dark.svg': buildPillarsSvg(darkPalette, 'zh'),
    'pillars-en-light.svg': buildPillarsSvg(lightPalette, 'en'),
    'pillars-en-dark.svg': buildPillarsSvg(darkPalette, 'en'),
    'btn-chrome-zh-light.svg': buildPillButtonSvg(lightPalette, {
      width: 174,
      label: 'Chrome 商店安装',
      variant: 'filled',
      iconPath: CHROME_ICON_PATH,
    }),
    'btn-chrome-zh-dark.svg': buildPillButtonSvg(darkPalette, {
      width: 174,
      label: 'Chrome 商店安装',
      variant: 'filled',
      iconPath: CHROME_ICON_PATH,
    }),
    'btn-chrome-en-light.svg': buildPillButtonSvg(lightPalette, {
      width: 178,
      label: 'Chrome Web Store',
      variant: 'filled',
      iconPath: CHROME_ICON_PATH,
    }),
    'btn-chrome-en-dark.svg': buildPillButtonSvg(darkPalette, {
      width: 178,
      label: 'Chrome Web Store',
      variant: 'filled',
      iconPath: CHROME_ICON_PATH,
    }),
    'btn-edge-zh-light.svg': buildPillButtonSvg(lightPalette, {
      width: 164,
      label: 'Edge 商店安装',
      variant: 'tonal',
      iconPath: EDGE_ICON_PATH,
    }),
    'btn-edge-zh-dark.svg': buildPillButtonSvg(darkPalette, {
      width: 164,
      label: 'Edge 商店安装',
      variant: 'tonal',
      iconPath: EDGE_ICON_PATH,
    }),
    'btn-edge-en-light.svg': buildPillButtonSvg(lightPalette, {
      width: 156,
      label: 'Edge Add-ons',
      variant: 'tonal',
      iconPath: EDGE_ICON_PATH,
    }),
    'btn-edge-en-dark.svg': buildPillButtonSvg(darkPalette, {
      width: 156,
      label: 'Edge Add-ons',
      variant: 'tonal',
      iconPath: EDGE_ICON_PATH,
    }),
    'btn-docs-zh-light.svg': buildPillButtonSvg(lightPalette, {
      width: 108,
      label: '在线文档',
      variant: 'outlined',
    }),
    'btn-docs-zh-dark.svg': buildPillButtonSvg(darkPalette, {
      width: 108,
      label: '在线文档',
      variant: 'outlined',
    }),
    'btn-docs-en-light.svg': buildPillButtonSvg(lightPalette, {
      width: 118,
      label: 'Online Docs',
      variant: 'outlined',
    }),
    'btn-docs-en-dark.svg': buildPillButtonSvg(darkPalette, {
      width: 118,
      label: 'Online Docs',
      variant: 'outlined',
    }),
    'btn-license-light.svg': buildPillButtonSvg(lightPalette, {
      width: 98,
      label: 'GPL-3.0',
      variant: 'outlined',
    }),
    'btn-license-dark.svg': buildPillButtonSvg(darkPalette, {
      width: 98,
      label: 'GPL-3.0',
      variant: 'outlined',
    }),
  };

  for (const [name, content] of Object.entries(files)) {
    fs.writeFileSync(path.join(OUT_DIR, name), content, 'utf8');
  }

  const meta = {
    generatedAt: new Date().toISOString(),
    version: VERSION,
    seedColor,
    bing: {
      title: bing.title,
      copyright: bing.copyright,
      date: bing.date,
      imageUrl: bing.imageUrl,
    },
    lightPalette,
    darkPalette,
  };
  fs.writeFileSync(META_PATH, `${JSON.stringify(meta, null, 2)}\n`, 'utf8');

  console.log(
    `\nDone! Generated ${Object.keys(files).length} frameless M3 SVGs in docs/assets/readme/`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
