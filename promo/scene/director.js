import { ACTS, getBeatInfo, VIDEO } from '../timeline.mjs';
import { renderAct1 } from './acts/act1-intro.js';
import { renderAct2 } from './acts/act2-paradigms.js';
import { renderAct3 } from './acts/act3-wallpaper.js';
import { renderAct4 } from './acts/act4-monochrome.js';
import { renderAct5 } from './acts/act5-widgets.js';
import { renderAct6 } from './acts/act6-climax.js';
import { renderAct7 } from './acts/act7-parade.js';
import { renderAct8 } from './acts/act8-coda.js';
import { H, W } from './motion.js';

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d', { alpha: false });

const RENDERERS = {
  act1: renderAct1,
  act2: renderAct2,
  act3: renderAct3,
  act4: renderAct4,
  act5: renderAct5,
  act6: renderAct6,
  act7: renderAct7,
  act8: renderAct8,
};

let audioEnv = null;
const assets = {
  zenLight: null,
  m3Terracotta: null,
  m3Sage: null,
  m3Ocean: null,
  m3Dark: null,
  terminalDark: null,
  alpineAurora: null,
  weFrames: [],
};

function loadImage(url) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

async function preloadAll() {
  const [
    envRes,
    zenLight,
    m3Terracotta,
    m3Sage,
    m3Ocean,
    m3Dark,
    terminalDark,
    alpineAurora,
    weManifestRes,
  ] = await Promise.all([
    fetch('/audio/bgm-envelope.json')
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
    loadImage('/clips/01-zen-light.png'),
    loadImage('/clips/03-m3-terracotta.png'),
    loadImage('/clips/12-m3-sage-light.png'),
    loadImage('/clips/13-m3-ocean-light.png'),
    loadImage('/clips/04-m3-dark.png'),
    loadImage('/clips/05-terminal-dark.png'),
    loadImage('/site-frames/wp-alpine-aurora.jpg'),
    fetch('/we-frames/manifest.json')
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null),
  ]);

  audioEnv = envRes;
  assets.zenLight = zenLight;
  assets.m3Terracotta = m3Terracotta;
  assets.m3Sage = m3Sage;
  assets.m3Ocean = m3Ocean;
  assets.m3Dark = m3Dark;
  assets.terminalDark = terminalDark;
  assets.alpineAurora = alpineAurora;

  // Load up to 165 frames of the 60fps Wallpaper Engine .pkg scene for Act III portal
  const weCount = Math.min(165, weManifestRes?.count || 0);
  if (weCount > 0) {
    const loaded = await Promise.all(
      Array.from({ length: weCount }, (_, i) =>
        loadImage(`/we-frames/frame-${String(i + 1).padStart(4, '0')}.jpg`),
      ),
    );
    assets.weFrames = loaded.filter(Boolean);
  }
}

function sampleAudio(t) {
  if (!audioEnv) {
    return { rms: 0.35, bass: 0.3, mid: 0.3, high: 0.2 };
  }
  const idx = Math.max(0, Math.min(audioEnv.frames - 1, Math.floor(t * VIDEO.fps)));
  return {
    rms: audioEnv.rms[idx] ?? 0,
    bass: audioEnv.bass[idx] ?? 0,
    mid: audioEnv.mid[idx] ?? 0,
    high: audioEnv.high[idx] ?? 0,
  };
}

function seek(tSec) {
  const t = Math.max(0, Math.min(VIDEO.duration, tSec));
  const beat = getBeatInfo(t);
  const audio = sampleAudio(t);

  let activeAct = ACTS[ACTS.length - 1];
  for (const act of ACTS) {
    if (t >= act.start && t < act.end) {
      activeAct = act;
      break;
    }
  }

  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, W, H);
  const fn = RENDERERS[activeAct.id];
  if (fn) {
    fn(ctx, t, beat, audio, assets);
  }
  ctx.restore();
}

window.__seek = seek;
window.__readyPromise = preloadAll().then(() => {
  seek(0);
  return true;
});
