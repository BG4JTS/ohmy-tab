import { existsSync } from 'node:fs';
import { chromium, defineConfig } from '@playwright/test';

const PORT = 4173;
const BASE_URL = `http://127.0.0.1:${PORT}`;

const STATIC_SERVER_SOURCE = `
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const root = path.resolve('.output/chrome-mv3');
const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

http
  .createServer((req, res) => {
    const urlPath = decodeURIComponent((req.url || '/').split('?')[0] || '/');
    const rel = urlPath === '/' ? '/newtab.html' : urlPath;
    const target = path.resolve(root, '.' + rel);
    if (
      !target.startsWith(root) ||
      !fs.existsSync(target) ||
      fs.statSync(target).isDirectory()
    ) {
      res.writeHead(404);
      res.end('Not Found');
      return;
    }
    const ext = path.extname(target).toLowerCase();
    res.writeHead(200, {
      'Content-Type': mime[ext] || 'application/octet-stream',
      'Cache-Control': 'no-store',
    });
    fs.createReadStream(target).pipe(res);
  })
  .listen(${PORT}, '127.0.0.1');
`.trim();

const STATIC_SERVER_B64 = Buffer.from(STATIC_SERVER_SOURCE, 'utf8').toString('base64');
const HAS_BUNDLED_CHROMIUM = existsSync(chromium.executablePath());

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 30_000,
  snapshotPathTemplate: '{testDir}/__snapshots__/{arg}{ext}',
  expect: {
    timeout: 5_000,
    toHaveScreenshot: {
      maxDiffPixelRatio: 0.02,
      animations: 'disabled',
    },
  },
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: BASE_URL,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: HAS_BUNDLED_CHROMIUM
        ? { browserName: 'chromium' }
        : { browserName: 'chromium', channel: 'chrome' },
    },
  ],
  webServer: {
    command: `node -e "import('data:text/javascript;base64,${STATIC_SERVER_B64}')"`,
    url: `${BASE_URL}/newtab.html`,
    reuseExistingServer: !process.env.CI,
    timeout: 15_000,
  },
});
