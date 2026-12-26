import { execFileSync, spawn } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { chromium } from '@playwright/test';
import { VIDEO } from './cues.mjs';

const ROOT = process.cwd();
const SCENE_DIR = path.resolve(ROOT, 'promo/onetake-3d/scene');
const CLIPS_DIR = path.resolve(ROOT, 'promo/.cache/clips');
const WE_FRAMES_DIR = path.resolve(ROOT, 'promo/.cache/we-frames');
const AUDIO_MASTER = path.resolve(ROOT, 'promo/.cache/onetake-3d/master.m4a');
const OUT_DIR = path.resolve(ROOT, 'promo/.cache/out');
const WE_VIDEO_SRC = path.resolve(ROOT, 'site/public/media/we-demo.mp4');
const SITE_FRAMES_DIR = path.resolve(ROOT, 'site/public/frames');
const PUBLIC_ICON_DIR = path.resolve(ROOT, 'public/icon');

const VIDEO_ONLY_MP4 = path.resolve(ROOT, 'promo/.cache/onetake-3d/video-only.mp4');
const FINAL_MP4 = path.join(OUT_DIR, 'ohmytab-v1.1-onetake-3d-16x9.mp4');
const COVER_PNG = path.join(OUT_DIR, 'cover-onetake-3d-16x9.png');
const CONTACT_SHEET_PNG = path.join(OUT_DIR, 'contact-sheet-onetake-3d.png');
const PROOF_SHEET_PNG = path.join(OUT_DIR, 'proof-onetake-3d.png');

const DEFAULT_WORKERS = 5;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
};

function parseWorkerCount() {
  const flag = process.argv.find((a) => a.startsWith('--workers='));
  if (!flag) return DEFAULT_WORKERS;
  const n = Number(flag.split('=')[1]);
  return Number.isFinite(n) && n >= 1 && n <= 12 ? Math.floor(n) : DEFAULT_WORKERS;
}

function detectHwEncoder() {
  if (process.argv.includes('--cpu')) return 'libx264';
  for (const enc of ['h264_nvenc', 'h264_qsv', 'h264_amf']) {
    try {
      execFileSync(
        'ffmpeg',
        [
          '-v',
          'error',
          '-f',
          'lavfi',
          '-i',
          'color=c=black:s=256x256:d=0.1',
          '-frames:v',
          '2',
          '-c:v',
          enc,
          '-f',
          'null',
          '-',
        ],
        { stdio: 'pipe' },
      );
      return enc;
    } catch {
      // try next
    }
  }
  return 'libx264';
}

function buildEncoderArgs(encoder) {
  const common = [
    '-vf',
    'scale=in_range=full:out_range=tv,format=yuv420p',
    '-pix_fmt',
    'yuv420p',
    '-color_range',
    'tv',
    '-colorspace',
    'bt709',
    '-color_primaries',
    'bt709',
    '-color_trc',
    'bt709',
    '-r',
    String(VIDEO.fps),
    '-movflags',
    '+faststart',
  ];

  if (encoder === 'h264_nvenc') {
    return [
      ...common,
      '-c:v',
      'h264_nvenc',
      '-preset',
      'p5',
      '-rc',
      'vbr',
      '-cq',
      '17',
      '-b:v',
      '0',
      '-profile:v',
      'high',
    ];
  }
  if (encoder === 'h264_amf') {
    return [
      ...common,
      '-c:v',
      'h264_amf',
      '-quality',
      'quality',
      '-qp_i',
      '17',
      '-qp_p',
      '18',
    ];
  }
  if (encoder === 'h264_qsv') {
    return [...common, '-c:v', 'h264_qsv', '-global_quality', '18'];
  }
  return [...common, '-c:v', 'libx264', '-preset', 'medium', '-crf', '16'];
}

function ensureWeFrames() {
  mkdirSync(WE_FRAMES_DIR, { recursive: true });
  const manifestPath = path.join(WE_FRAMES_DIR, 'manifest.json');
  if (existsSync(manifestPath)) {
    const m = JSON.parse(readFileSync(manifestPath, 'utf8'));
    if (m.count > 100) return m.count;
  }
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      WE_VIDEO_SRC,
      '-vf',
      'fps=60,scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080',
      '-q:v',
      '2',
      path.join(WE_FRAMES_DIR, 'frame-%04d.jpg'),
    ],
    { stdio: 'pipe' },
  );
  const count = readdirSync(WE_FRAMES_DIR).filter((f) => f.endsWith('.jpg')).length;
  writeFileSync(manifestPath, JSON.stringify({ count }, null, 2));
  return count;
}

function startServer() {
  return new Promise((resolvePromise) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0] || '/');
      let target = null;

      if (urlPath === '/' || urlPath === '/index.html') {
        target = path.join(SCENE_DIR, 'index.html');
      } else if (urlPath === '/cues.mjs') {
        target = path.resolve(ROOT, 'promo/onetake-3d/cues.mjs');
      } else if (urlPath.startsWith('/clips/')) {
        target = path.resolve(CLIPS_DIR, urlPath.slice('/clips/'.length));
      } else if (urlPath.startsWith('/we-frames/')) {
        target = path.resolve(WE_FRAMES_DIR, urlPath.slice('/we-frames/'.length));
      } else if (urlPath.startsWith('/site-frames/')) {
        target = path.resolve(SITE_FRAMES_DIR, urlPath.slice('/site-frames/'.length));
      } else if (urlPath.startsWith('/icon/')) {
        target = path.resolve(PUBLIC_ICON_DIR, urlPath.slice('/icon/'.length));
      } else {
        target = path.resolve(SCENE_DIR, `.${urlPath}`);
      }

      if (!target || !existsSync(target)) {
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

function muxFinal() {
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      VIDEO_ONLY_MP4,
      '-i',
      AUDIO_MASTER,
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      '-c:v',
      'copy',
      '-c:a',
      'copy',
      '-movflags',
      '+faststart',
      '-shortest',
      FINAL_MP4,
    ],
    { stdio: 'pipe' },
  );
  console.log(`[onetake] Final MP4 ready -> ${FINAL_MP4}`);
}

function buildContactSheet() {
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-i',
      FINAL_MP4,
      '-vf',
      'fps=1/2,scale=480:270,tile=3x6:padding=5:color=0x0b0d12',
      '-frames:v',
      '1',
      CONTACT_SHEET_PNG,
    ],
    { stdio: 'pipe' },
  );
  console.log(`[onetake] Contact sheet ready -> ${CONTACT_SHEET_PNG}`);
}

async function renderFrames() {
  ensureWeFrames();
  mkdirSync(path.dirname(VIDEO_ONLY_MP4), { recursive: true });
  const workerCount = parseWorkerCount();
  const encoder = detectHwEncoder();
  console.log(`[onetake] GPU ${workerCount}-worker parallel render + ${encoder}...`);

  const { server, baseUrl } = await startServer();
  const hasBundled = existsSync(chromium.executablePath());
  const browser = await chromium.launch({
    ...(hasBundled ? {} : { channel: 'chrome' }),
    headless: true,
    args: [
      '--enable-gpu',
      '--use-gl=angle',
      '--use-angle=d3d11',
      '--ignore-gpu-blocklist',
      '--disable-gpu-vsync',
      '--font-render-hinting=none',
    ],
  });

  try {
    const workers = await Promise.all(
      Array.from({ length: workerCount }, async () => {
        const context = await browser.newContext({
          viewport: { width: VIDEO.width, height: VIDEO.height },
          deviceScaleFactor: 1,
          locale: 'zh-CN',
        });
        const page = await context.newPage();
        await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });
        await page.evaluate(() => window.__readyPromise);
        const cdp = await context.newCDPSession(page);
        return { context, page, cdp };
      }),
    );

    const ffmpeg = spawn(
      'ffmpeg',
      [
        '-y',
        '-f',
        'image2pipe',
        '-vcodec',
        'mjpeg',
        '-framerate',
        String(VIDEO.fps),
        '-i',
        '-',
        ...buildEncoderArgs(encoder),
        VIDEO_ONLY_MP4,
      ],
      { stdio: ['pipe', 'pipe', 'inherit'] },
    );

    const ffmpegDone = new Promise((resolveDone, rejectDone) => {
      ffmpeg.on('close', (code) => {
        if (code === 0) resolveDone();
        else rejectDone(new Error(`ffmpeg exited ${code}`));
      });
      ffmpeg.on('error', rejectDone);
    });

    const total = VIDEO.totalFrames;
    const t0 = Date.now();
    const coverFrame = Math.floor(12.2 * VIDEO.fps);

    for (let base = 0; base < total; base += workerCount) {
      const batchSize = Math.min(workerCount, total - base);
      const buffers = await Promise.all(
        Array.from({ length: batchSize }, async (_, slot) => {
          const f = base + slot;
          const { page, cdp } = workers[slot];
          await page.evaluate((t) => window.__seek(t), f / VIDEO.fps);
          const { data } = await cdp.send('Page.captureScreenshot', {
            format: 'jpeg',
            quality: 94,
          });
          if (f === coverFrame) {
            await page.screenshot({ path: COVER_PNG });
          }
          return Buffer.from(data, 'base64');
        }),
      );

      for (const buf of buffers) {
        if (!ffmpeg.stdin.write(buf)) {
          await new Promise((r) => ffmpeg.stdin.once('drain', r));
        }
      }

      const done = Math.min(total, base + batchSize);
      if (done % 360 < workerCount || done === total) {
        const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
        const fpsEff = (done / Math.max(0.1, (Date.now() - t0) / 1000)).toFixed(1);
        console.log(`[onetake] Frame ${done}/${total} — ${elapsed}s (${fpsEff} fps)`);
      }
    }

    ffmpeg.stdin.end();
    await ffmpegDone;
  } finally {
    await browser.close();
    server.close();
  }
}

async function renderProof() {
  ensureWeFrames();
  const { server, baseUrl } = await startServer();
  const hasBundled = existsSync(chromium.executablePath());
  const browser = await chromium.launch({
    ...(hasBundled ? {} : { channel: 'chrome' }),
    headless: true,
    args: [
      '--enable-gpu',
      '--use-gl=angle',
      '--use-angle=d3d11',
      '--ignore-gpu-blocklist',
    ],
  });

  const times = [
    0.8, 1.5, 3.25, 5.7, 8.0, 10.7, 12.2, 13.6, 15.8, 18.2, 20.6, 22.8, 25.4, 28.4,
    32.2, 34.8,
  ];
  const proofDir = path.resolve(ROOT, 'promo/.cache/onetake-3d/proof');
  mkdirSync(proofDir, { recursive: true });

  try {
    const context = await browser.newContext({
      viewport: { width: VIDEO.width, height: VIDEO.height },
      deviceScaleFactor: 1,
      locale: 'zh-CN',
    });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/index.html`, { waitUntil: 'domcontentloaded' });
    await page.evaluate(() => window.__readyPromise);

    for (let i = 0; i < times.length; i += 1) {
      await page.evaluate((t) => window.__seek(t), times[i]);
      await page.screenshot({
        path: path.join(proofDir, `p-${String(i + 1).padStart(2, '0')}.png`),
      });
    }
  } finally {
    await browser.close();
    server.close();
  }

  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-framerate',
      '1',
      '-i',
      path.join(proofDir, 'p-%02d.png'),
      '-vf',
      'scale=480:270,tile=4x4:padding=6:color=0x0b0d12',
      '-frames:v',
      '1',
      PROOF_SHEET_PNG,
    ],
    { stdio: 'pipe' },
  );
  console.log(`[onetake] 16-frame proof sheet ready -> ${PROOF_SHEET_PNG}`);
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  if (process.argv.includes('--proof')) {
    await renderProof();
    return;
  }
  if (!process.argv.includes('--mux-only')) {
    await renderFrames();
  }
  muxFinal();
  buildContactSheet();
}

main().catch((err) => {
  console.error('[onetake] Failed:', err);
  process.exit(1);
});
