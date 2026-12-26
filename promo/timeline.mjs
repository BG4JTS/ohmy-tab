/**
 * OhMyTab v1.1.0 Flagship Tribute Film — "Wonderful Tools" Homage
 * 1920x1080 (16:9) · 60fps · 100.0s (6000 frames) · 144.058 BPM (56 musical bars)
 *
 * Exact beat & bar map measured directly from the reference 100s BGM waveform.
 */

export const VIDEO = {
  width: 1920,
  height: 1080,
  fps: 60,
  bpm: 144.058,
  beatSec: 0.4165,
  barSec: 1.666,
  phase: 0.08,
  duration: 100.0,
  get totalFrames() {
    return Math.round(this.fps * this.duration);
  },
};

export function barTime(barIndex) {
  return VIDEO.phase + barIndex * VIDEO.barSec;
}

export function beatTime(beatIndex) {
  return VIDEO.phase + beatIndex * VIDEO.beatSec;
}

export function getBeatInfo(t) {
  const rel = Math.max(0, t - VIDEO.phase);
  const exactBeat = rel / VIDEO.beatSec;
  const beatIndex = Math.floor(exactBeat);
  const beatFrac = exactBeat - beatIndex;
  const barIndex = Math.floor(beatIndex / 4);
  const barFrac = (exactBeat % 4) / 4;
  // Crisp percussive pulse: peaks right on the beat, decays exponentially
  const pulse = Math.exp(-beatFrac * 7.5);
  const downbeatPulse = beatIndex % 4 === 0 ? Math.exp(-beatFrac * 5.5) : 0;
  return {
    exactBeat,
    beatIndex,
    beatFrac,
    barIndex,
    barFrac,
    pulse,
    downbeatPulse,
  };
}

export const ACTS = [
  {
    id: 'act1',
    name: 'Act I · 开场觉醒',
    start: 0.0,
    end: 13.41, // Bar 0..8
  },
  {
    id: 'act2',
    name: 'Act II · 三大范式与样式工作室',
    start: 13.41,
    end: 26.74, // Bar 8..16 (Peak @ 24.0s)
  },
  {
    id: 'act3',
    name: 'Act III · 交互手感与壁纸引擎 3.0',
    start: 26.74,
    end: 40.06, // Bar 16..24 (Dip @ 33.4s, Stop @ 40.0s)
  },
  {
    id: 'act4',
    name: 'Act IV · 沉浸黑暗与 0% GPU 反转',
    start: 40.06,
    end: 53.39, // Bar 24..32 (Peak @ 52.0s)
  },
  {
    id: 'act5',
    name: 'Act V · 呼吸间奏与 30 款声明式组件',
    start: 53.39,
    end: 66.72, // Bar 32..40 (Bridge pullback -> crescendo)
  },
  {
    id: 'act6',
    name: 'Act VI · 开源初心与心跳高潮',
    start: 66.72,
    end: 73.38, // Bar 40..44 (MAX Peak @ 72.0s)
  },
  {
    id: 'act7',
    name: 'Act VII · 旗舰实机万花筒巡游',
    start: 73.38,
    end: 86.71, // Bar 44..52 (3x5 grid -> 6-card fan -> 8-blade pinwheel)
  },
  {
    id: 'act8',
    name: 'Act VIII · 致敬落版与纯粹留白',
    start: 86.71,
    end: 100.0, // Bar 52..60 (Silence @ 93.5s)
  },
];

/** 25 representative timestamps (5x5 proof sheet) covering every act & key beat */
export const PROOF_TIMES = [
  0.8, // Act 1: hello. blank tab
  4.2, // Act 1: <16ms precision dial
  8.4, // Act 1: 02 permissions security fingerprint
  10.4, // Act 1: zero-tracking checkmark
  12.4, // Act 1: light/dark twin pills orbiting
  14.4, // Act 2: 5x Material Design 3 HCT petals
  16.8, // Act 2: 5x Zen Bento geometric dance
  19.8, // Act 2: Terminal Mono + architectural tower
  22.3, // Act 2: L1/L2/L3 style studio color bar
  24.2, // Act 2: 36/36 WCAG HCT rainbow pinwheel PEAK
  28.4, // Act 3: OmniBar 2.0 origami fold
  32.2, // Act 3: Pointer+FLIP spring bezier curve
  34.4, // Act 3: .pkg wallpaper box pop
  36.4, // Act 3: Live BGM FFT spectrum wave
  38.6, // Act 3: WebGL2 mesh halo + 60fps WE portal
  41.0, // Act 4: Bold black O ring contrast
  44.5, // Act 4: Space Showcase dark box + aurora
  46.6, // Act 4: 0% GPU minimal typographic hit
  50.4, // Act 4: OTA dual-track radar ripple
  56.5, // Act 5: 2x4 wireframe Bento responsive grid
  62.2, // Act 5: Daily Fortune / Widget icon morphs
  70.4, // Act 6: Beating open-source red heart
  77.2, // Act 7: 3x5 Bento & widget parade wall
  84.2, // Act 7: 6-theme Retina fan-out
  95.0, // Act 8: Pure silent OhMyTab Logo coda
];
