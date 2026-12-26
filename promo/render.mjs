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
import { ACTS, PROOF_TIMES, VIDEO } from './timeline.mjs';

const ROOT = process.cwd();
const SCENE_DIR = path.resolve(ROOT, 'promo/scene');
const CLIPS_DIR = path.resolve(ROOT, 'promo/.cache/clips');
const WE_FRAMES_DIR = path.resolve(ROOT, 'promo/.cache/we-frames');
const AUDIO_DIR = path.resolve(ROOT, 'promo/.cache/audio');
const AUDIO_MASTER = path.join(AUDIO_DIR, 'master.m4a');
const OUT_DIR = path.resolve(ROOT, 'promo/.cache/out');
const WE_VIDEO_SRC = path.resolve(ROOT, 'site/public/media/we-demo.mp4');
const SITE_FRAMES_DIR = path.resolve(ROOT, 'site/public/frames');

const VIDEO_ONLY_MP4 = path.join(OUT_DIR, 'video-only.mp4');
const FINAL_MP4 = path.join(OUT_DIR, 'ohmytab-v1.1-tribute-16x9.mp4');
const COVER_PNG = path.join(OUT_DIR, 'cover-16x9.png');
const CONTACT_SHEET_PNG = path.join(OUT_DIR, 'contact-sheet-100s.png');

const DEFAULT_WORKERS = 6;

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

function parseSegmentArg() {
  const flag = process.argv.find((a) => a.startsWith('--segment='));
  if (!flag) return null;
  const id = flag.split('=')[1];
  const act = ACTS.find((a) => a.id === id);
  if (!act) {
    throw new Error(
      `Unknown segment "${id}". Valid: ${ACTS.map((a) => a.id).join(', ')}`,
    );
  }
  return act;
}

function detectHwEncoder() {
  if (process.argv.includes('--cpu')) return 'libx264';
  const candidates = ['h264_nvenc', 'h264_qsv', 'h264_amf'];
  for (const enc of candidates) {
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
      // Try next hardware encoder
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
      '16',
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
      '16',
      '-qp_p',
      '17',
    ];
  }
  if (encoder === 'h264_qsv') {
    return [...common, '-c:v', 'h264_qsv', '-global_quality', '17'];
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

  if (!existsSync(WE_VIDEO_SRC)) return 0;
  console.log('[render] Pre-extracting 60fps Wallpaper Engine frames...');
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-v',
      'error',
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

function startCompositorServer() {
  return new Promise((resolvePromise) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0] || '/');
      let target = null;

      if (urlPath === '/' || urlPath === '/index.html') {
        target = path.join(SCENE_DIR, 'index.html');
      } else if (urlPath === '/timeline.mjs') {
        target = path.resolve(ROOT, 'promo/timeline.mjs');
      } else if (urlPath.startsWith('/audio/')) {
        target = path.resolve(AUDIO_DIR, urlPath.slice('/audio/'.length));
      } else if (urlPath.startsWith('/clips/')) {
        target = path.resolve(CLIPS_DIR, urlPath.slice('/clips/'.length));
      } else if (urlPath.startsWith('/we-frames/')) {
        target = path.resolve(WE_FRAMES_DIR, urlPath.slice('/we-frames/'.length));
      } else if (urlPath.startsWith('/site-frames/')) {
        target = path.resolve(SITE_FRAMES_DIR, urlPath.slice('/site-frames/'.length));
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

function muxFinalAudio(videoPath, outPath, startSec = 0, durationSec = VIDEO.duration) {
  if (!existsSync(videoPath)) {
    throw new Error(`Missing video stream: ${videoPath}`);
  }
  if (!existsSync(AUDIO_MASTER)) {
    throw new Error(
      'Missing promo/.cache/audio/master.m4a. Run `node promo/audio.mjs` first.',
    );
  }
  console.log(`[render] Muxing 60fps video + 48kHz tribute BGM -> ${outPath}`);
  const audioArgs =
    startSec > 0 || durationSec < VIDEO.duration
      ? [
          '-ss',
          startSec.toFixed(3),
          '-t',
          durationSec.toFixed(3),
          '-i',
          AUDIO_MASTER,
          '-c:a',
          'aac',
          '-b:a',
          '256k',
        ]
      : ['-i', AUDIO_MASTER, '-c:a', 'copy'];

  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-v',
      'error',
      '-i',
      videoPath,
      ...audioArgs,
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      '-c:v',
      'copy',
      '-movflags',
      '+faststart',
      '-shortest',
      outPath,
    ],
    { stdio: 'inherit' },
  );
  console.log(`[render] Master MP4 ready -> ${outPath}`);
}

function buildContactSheet() {
  console.log('[render] Generating 25-frame 100s contact sheet (every 4s)...');
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-v',
      'error',
      '-i',
      FINAL_MP4,
      '-vf',
      'fps=1/4,scale=480:270,tile=5x5:padding=5:color=0x111216',
      '-frames:v',
      '1',
      CONTACT_SHEET_PNG,
    ],
    { stdio: 'pipe' },
  );
  console.log(`[render] Contact sheet ready -> ${CONTACT_SHEET_PNG}`);
}

async function renderRangeToVideo(
  startSec,
  endSec,
  videoOutPath,
  captureCover = false,
) {
  ensureWeFrames();
  const workerCount = parseWorkerCount();
  const encoder = detectHwEncoder();
  const startFrame = Math.floor(startSec * VIDEO.fps);
  const endFrame = Math.floor(endSec * VIDEO.fps);
  const total = endFrame - startFrame;

  console.log(
    `[render] Starting ${workerCount}-worker parallel render (${total} frames @ ${VIDEO.fps}fps) with ${encoder}...`,
  );

  const { server, baseUrl } = await startCompositorServer();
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
        '-v',
        'error',
        '-f',
        'image2pipe',
        '-vcodec',
        'mjpeg',
        '-framerate',
        String(VIDEO.fps),
        '-i',
        '-',
        ...buildEncoderArgs(encoder),
        videoOutPath,
      ],
      { stdio: ['pipe', 'pipe', 'inherit'] },
    );

    const ffmpegDone = new Promise((resolveDone, rejectDone) => {
      ffmpeg.on('close', (code) => {
        if (code === 0) resolveDone();
        else rejectDone(new Error(`ffmpeg exited with code ${code}`));
      });
      ffmpeg.on('error', rejectDone);
    });

    const t0 = Date.now();
    // Cover frame: iconic 6-theme Retina fan-out at 84.35s
    const coverFrame = Math.floor(84.35 * VIDEO.fps);

    for (let offset = 0; offset < total; offset += workerCount) {
      const batchSize = Math.min(workerCount, total - offset);
      const buffers = await Promise.all(
        Array.from({ length: batchSize }, async (_, slot) => {
          const f = startFrame + offset + slot;
          const { page, cdp } = workers[slot];
          await page.evaluate((ts) => window.__seek(ts), f / VIDEO.fps);
          const { data } = await cdp.send('Page.captureScreenshot', {
            format: 'jpeg',
            quality: 94,
          });
          if (captureCover && f === coverFrame) {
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

      const done = Math.min(total, offset + batchSize);
      if (done % 600 < workerCount || done === total) {
        const elapsed = ((Date.now() - t0) / 1000).toFixed(1);
        const fpsEff = (done / Math.max(0.1, (Date.now() - t0) / 1000)).toFixed(1);
        console.log(
          `[render] Frame ${done}/${total} (${((done / total) * 100).toFixed(1)}%) — ${elapsed}s (${fpsEff} fps)`,
        );
      }
    }

    ffmpeg.stdin.end();
    await ffmpegDone;
  } finally {
    await browser.close();
    server.close();
  }
}

async function renderProofSheet() {
  ensureWeFrames();
  const { server, baseUrl } = await startCompositorServer();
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

  const proofDir = path.join(OUT_DIR, 'proof');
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

    for (let i = 0; i < PROOF_TIMES.length; i += 1) {
      await page.evaluate((ts) => window.__seek(ts), PROOF_TIMES[i]);
      await page.screenshot({
        path: path.join(proofDir, `p-${String(i + 1).padStart(2, '0')}.png`),
      });
    }
  } finally {
    await browser.close();
    server.close();
  }

  const proofSheet = path.join(OUT_DIR, 'proof-sheet.png');
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-v',
      'error',
      '-framerate',
      '1',
      '-i',
      path.join(proofDir, 'p-%02d.png'),
      '-vf',
      'scale=480:270,tile=5x5:padding=6:color=0x111216',
      '-frames:v',
      '1',
      proofSheet,
    ],
    { stdio: 'pipe' },
  );
  console.log(`[render] 25-frame proof sheet ready -> ${proofSheet}`);
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });

  if (process.argv.includes('--proof')) {
    await renderProofSheet();
    return;
  }

  const segAct = parseSegmentArg();
  if (segAct) {
    const segVideo = path.join(OUT_DIR, `segment-${segAct.id}-video.mp4`);
    const segFinal = path.join(OUT_DIR, `segment-${segAct.id}.mp4`);
    await renderRangeToVideo(segAct.start, segAct.end, segVideo, false);
    muxFinalAudio(segVideo, segFinal, segAct.start, segAct.end - segAct.start);
    return;
  }

  const muxOnly = process.argv.includes('--mux-only');
  if (!muxOnly) {
    await renderRangeToVideo(0, VIDEO.duration, VIDEO_ONLY_MP4, true);
  }
  muxFinalAudio(VIDEO_ONLY_MP4, FINAL_MP4, 0, VIDEO.duration);
  buildContactSheet();
}

main().catch((err) => {
  console.error('[render] Failed:', err);
  process.exit(1);
});
