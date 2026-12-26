/**
 * OhMyTab v1.1.0 Flagship Concept Film v5 — Pure Visual Metaphor × Living 3D UI
 * 1920x1080 (16:9) · 60fps · 36.0s (2160 frames) · 128 BPM
 *
 * Zero static boxed screenshots. Zero explanation bullet cards.
 * Every concept is expressed through living animated components, kinetic graphics,
 * and angled 3D Fluent-style modular choreography.
 */

export const VIDEO = {
  width: 1920,
  height: 1080,
  fps: 60,
  bpm: 128,
  duration: 36,
  get totalFrames() {
    return this.fps * this.duration;
  },
};

export const ACTS = [
  { id: 'prologue', label: '50× 痛点隐喻与开关俯冲', start: 0, end: 4.4 },
  { id: 'speed', label: '眨眼 300ms vs 16ms 与羽量冲击', start: 4.4, end: 9.6 },
  {
    id: 'beauty',
    label: '35° 活组件拼装 · 波浪变形 · 双重 WE 大片',
    start: 9.6,
    end: 19.6,
  },
  {
    id: 'security',
    label: '巨型 02 权限 · 锁闭图标 · 3D 玻璃沙箱',
    start: 19.6,
    end: 24.2,
  },
  {
    id: 'craft',
    label: '斜角活互动 · 液态 CSS 揉捏 · 开发者推杆',
    start: 24.2,
    end: 30.8,
  },
  { id: 'community', label: '磁吸生态星云 · 几何收束落版', start: 30.8, end: 36.0 },
];

export const FOLEY_CUES = [
  // Prologue: Rolling 50 counter -> Red 99+/Spinner chaos -> Orange slash -> Toggle Dive
  { time: 0.15, type: 'ratchetFast', count: 6, interval: 0.11, gain: 0.58 },
  { time: 1.4, type: 'whipHit', midi: 62, gain: 0.85 },
  { time: 2.35, type: 'airWhip', duration: 0.28, gain: 0.8 },
  { time: 3.1, type: 'toggleSnap', gain: 0.96 },
  { time: 3.55, type: 'diveSweep', duration: 0.85, gain: 0.88 },

  // Part 1: Blinking Eye vs 18x Cascade -> Feather 18.47KB launches MB monolith -> 2x Color hits
  { time: 4.65, type: 'glassPing', midi: 86, gain: 0.85 },
  { time: 5.1, type: 'ratchetFast', count: 6, interval: 0.085, gain: 0.62 },
  { time: 7.2, type: 'flipSnap', gain: 0.92 }, // 18.47 KB knocks away MB!
  { time: 8.15, type: 'blockHit', midi: 74, gain: 0.92 },
  { time: 8.9, type: 'blockHit', midi: 81, gain: 0.95 },

  // Part 2: 35° Living 3D UI Assembly -> Ref-1 Color Wave Morph -> Dark Flip -> WE Dive -> Aurora
  { time: 9.6, type: 'airWhip', duration: 0.3, gain: 0.72 },
  { time: 10.1, type: 'ratchetFast', count: 5, interval: 0.14, gain: 0.65 }, // Floating tiles land
  { time: 12.2, type: 'hctSweep', gain: 0.92 }, // Wave morphs real border-radius & colors!
  { time: 13.3, type: 'flipSnap', gain: 0.88 }, // Light -> Dark flip
  { time: 14.05, type: 'terminalSnap', gain: 0.86 }, // Terminal wireframe
  { time: 14.45, type: 'diveSweep', duration: 0.45, gain: 0.86 }, // .pkg dive -> WE!
  { time: 17.2, type: 'airWhip', duration: 0.4, gain: 0.68 },
  { time: 17.6, type: 'spaceDown', gain: 0.82 },
  { time: 19.0, type: 'spaceUp', gain: 0.68 },

  // Part 3: Giant 02 Permissions + 3 Locks snap + 3D Glass Sandbox Cube
  { time: 19.65, type: 'airWhip', duration: 0.3, gain: 0.68 },
  { time: 20.3, type: 'woodTick', pitch: 1.2, gain: 0.78 },
  { time: 20.85, type: 'ratchetFast', count: 3, interval: 0.16, gain: 0.72 }, // 3 locks snap shut!
  { time: 22.0, type: 'hctSweep', gain: 0.8 }, // Glass sandbox cube wraps widget!

  // Part 4: Angled Living Widget Micro-Actions + Liquid Card CSS Morph + Dev Slider
  { time: 24.2, type: 'typeCrisp', count: 6, interval: 0.08, gain: 0.56 }, // =299*0.85
  { time: 24.9, type: 'glassPing', midi: 88, gain: 0.85 }, // 254.15 pop
  { time: 25.4, type: 'flipSnap', gain: 0.84 }, // 3D flip 上上签
  { time: 26.2, type: 'ratchetFast', count: 4, interval: 0.09, gain: 0.68 }, // Slot roll 兰州拉面
  { time: 27.0, type: 'hctSweep', gain: 0.82 }, // Liquid card CSS morph
  { time: 28.1, type: 'glassPing', midi: 81, gain: 0.78 },
  { time: 29.4, type: 'ratchetFast', count: 4, interval: 0.22, gain: 0.75 }, // 4-step dev slider

  // Part 5: Orbiting Ecosystem Pills -> Ref-1 Geometric Collapse -> Clean Porcelain Logo
  { time: 30.8, type: 'airWhip', duration: 0.38, gain: 0.72 },
  { time: 31.3, type: 'ratchetFast', count: 6, interval: 0.14, gain: 0.66 },
  { time: 33.5, type: 'codaSnap', gain: 0.96 },
];
