/**
 * OhMyTab v1.1.0 — v6 One-Take 3D Architectural Fly-Through (S-Curve 6-DOF Spline)
 * 1920x1080 (16:9) · 60fps · 36.0s (2160 frames) · 128 BPM
 * Isolated in promo/onetake-3d/ so it coexists cleanly with the 100s tribute film.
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

export const FOLEY_CUES = [
  // Station 0: 50x sculpture + debris -> S-curve into Fluent Toggle -> Dive!
  { time: 0.15, type: 'ratchetFast', count: 6, interval: 0.11, gain: 0.58 },
  { time: 1.5, type: 'airWhip', duration: 0.32, gain: 0.72 },
  { time: 3.1, type: 'toggleSnap', gain: 0.96 },
  { time: 3.55, type: 'diveSweep', duration: 0.85, gain: 0.88 },

  // Station 1: Glass Archways Blinking Eye -> S-curve -> 18.47KB Sphere strikes MB!
  { time: 5.1, type: 'glassPing', midi: 86, gain: 0.84 },
  { time: 5.5, type: 'ratchetFast', count: 5, interval: 0.09, gain: 0.58 },
  { time: 7.6, type: 'flipSnap', gain: 0.94 },
  { time: 8.4, type: 'airWhip', duration: 0.35, gain: 0.72 },

  // Station 2: Elevated 3D Modular Plaza -> HCT Clay -> Dark Flip -> Terminal -> .pkg Dive -> Dual WE
  { time: 9.8, type: 'ratchetFast', count: 4, interval: 0.14, gain: 0.62 },
  { time: 11.6, type: 'hctSweep', gain: 0.92 },
  { time: 12.75, type: 'flipSnap', gain: 0.88 },
  { time: 13.55, type: 'terminalSnap', gain: 0.86 },
  { time: 14.25, type: 'diveSweep', duration: 0.5, gain: 0.88 },
  { time: 17.2, type: 'airWhip', duration: 0.4, gain: 0.68 },
  { time: 17.55, type: 'spaceDown', gain: 0.82 },
  { time: 18.95, type: 'spaceUp', gain: 0.68 },

  // Station 3: Security 02 + 3 Locks -> S-curve -> 3D Glass Sandbox Vault
  { time: 19.7, type: 'airWhip', duration: 0.32, gain: 0.66 },
  { time: 20.6, type: 'ratchetFast', count: 3, interval: 0.15, gain: 0.72 },
  { time: 22.1, type: 'hctSweep', gain: 0.8 },

  // Station 4: Living OmniBar / Fortune Flip / Meal Slot -> Liquid CSS Card + Dev Mode
  { time: 24.4, type: 'typeCrisp', count: 6, interval: 0.08, gain: 0.56 },
  { time: 25.05, type: 'glassPing', midi: 88, gain: 0.84 },
  { time: 25.35, type: 'flipSnap', gain: 0.84 },
  { time: 25.85, type: 'ratchetFast', count: 4, interval: 0.09, gain: 0.68 },
  { time: 27.4, type: 'hctSweep', gain: 0.8 },
  { time: 28.4, type: 'glassPing', midi: 81, gain: 0.76 },
  { time: 29.0, type: 'ratchetFast', count: 3, interval: 0.25, gain: 0.74 },

  // Station 5: 3D Ecosystem Orbital Ring -> Converge to Porcelain Logo
  { time: 30.8, type: 'airWhip', duration: 0.38, gain: 0.72 },
  { time: 31.4, type: 'ratchetFast', count: 6, interval: 0.14, gain: 0.65 },
  { time: 33.6, type: 'codaSnap', gain: 0.96 },
];
