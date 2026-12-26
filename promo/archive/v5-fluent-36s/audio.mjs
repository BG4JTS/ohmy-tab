import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { FOLEY_CUES, VIDEO } from './cues.mjs';

const ROOT = process.cwd();
const OUT_DIR = path.resolve(ROOT, 'promo/.cache/audio');
const CUSTOM_BGM_CANDIDATES = [
  path.resolve(ROOT, 'promo/assets/bgm.mp3'),
  path.resolve(ROOT, 'promo/assets/bgm.wav'),
  path.resolve(ROOT, 'promo/assets/bgm.m4a'),
];

const SR = 48000;
const DURATION = VIDEO.duration; // 36s
const TOTAL_SAMPLES = Math.floor(SR * DURATION);
const TWO_PI = Math.PI * 2;
const BEAT = 60 / VIDEO.bpm; // 126 BPM -> 0.47619s per beat

function midiToHz(midi) {
  return 440 * 2 ** ((midi - 69) / 12);
}

function createRng(seed = 12636) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return (s / 0xffffffff) * 2 - 1;
  };
}

function addStereo(L, R, idx, vL, vR) {
  if (idx >= 0 && idx < TOTAL_SAMPLES) {
    L[idx] += vL;
    R[idx] += vR;
  }
}

function panGains(pan) {
  const a = ((pan + 1) * Math.PI) / 4;
  return [Math.cos(a), Math.sin(a)];
}

/** Crisp modern Felt Piano chord stab / motif */
function synthFeltPiano(
  L,
  R,
  startSec,
  durSec,
  midi,
  vel = 0.2,
  pan = 0,
  rng = createRng(9),
) {
  const f = midiToHz(midi);
  const s0 = Math.floor(startSec * SR);
  const len = Math.floor((durSec + 1.1) * SR);
  const [gL, gR] = panGains(pan);
  let lp = 0;
  for (let i = 0; i < len; i += 1) {
    const t = i / SR;
    const atk = t < 0.008 ? t / 0.008 : 1;
    const rel = t > durSec ? Math.exp(-(t - durSec) * 4.5) : 1;
    const raw = rng();
    lp += (raw - lp) * 0.1;
    const thump = t < 0.022 ? lp * 0.28 * Math.exp(-t * 160) : 0;
    const body =
      Math.sin(TWO_PI * f * t) * Math.exp(-t * 0.72) +
      Math.sin(TWO_PI * f * 2.001 * t) * 0.22 * Math.exp(-t * 2.1) +
      Math.sin(TWO_PI * f * 3.002 * t) * 0.06 * Math.exp(-t * 5.0);
    const s = (body + thump) * atk * rel * vel;
    addStereo(L, R, s0 + i, s * gL, s * gR);
  }
}

/** Tight, bouncy, restrained plucked bass (Fluent / Apple modern commercial groove) */
function synthPluckBass(L, R, startSec, durSec, midi, vel = 0.24) {
  const f = midiToHz(midi);
  const s0 = Math.floor(startSec * SR);
  const len = Math.floor((durSec + 0.12) * SR);
  for (let i = 0; i < len; i += 1) {
    const t = i / SR;
    const atk = t < 0.006 ? t / 0.006 : 1;
    const rel = t > durSec ? Math.exp(-(t - durSec) * 24) : 1;
    const env = Math.exp(-t * 4.2);
    const s =
      (Math.sin(TWO_PI * f * t) * 0.82 +
        Math.sin(TWO_PI * f * 2 * t) * 0.24 * Math.exp(-t * 14) +
        Math.sin(TWO_PI * f * 3 * t) * 0.08 * Math.exp(-t * 28)) *
      atk *
      rel *
      env *
      vel;
    addStereo(L, R, s0 + i, s * 0.71, s * 0.71);
  }
}

/** Snappy muted tactile kick (tight, clean, never loud EDM) */
function synthTightKick(L, R, startSec, vel = 0.28) {
  const s0 = Math.floor(startSec * SR);
  const len = Math.floor(0.14 * SR);
  let ph = 0;
  for (let i = 0; i < len; i += 1) {
    const t = i / SR;
    ph += (TWO_PI * (46 + 98 * Math.exp(-t * 58))) / SR;
    const env = (t < 0.002 ? t / 0.002 : 1) * Math.exp(-t * 26);
    const clk = Math.sin(TWO_PI * 1650 * t) * Math.exp(-t * 280) * 0.14;
    const s = (Math.sin(ph) * 0.9 + clk) * env * vel;
    addStereo(L, R, s0 + i, s * 0.71, s * 0.71);
  }
}

/** Crisp tactile wooden snap / rimshot */
function synthSnapRim(L, R, startSec, vel = 0.16, pan = 0.12, rng = createRng(4)) {
  const s0 = Math.floor(startSec * SR);
  const len = Math.floor(0.065 * SR);
  const [gL, gR] = panGains(pan);
  let lp = 0;
  for (let i = 0; i < len; i += 1) {
    const t = i / SR;
    const n = rng();
    lp += (n - lp) * 0.3;
    const body =
      Math.sin(TWO_PI * 920 * t) * Math.exp(-t * 95) * 0.55 +
      Math.sin(TWO_PI * 2150 * t) * Math.exp(-t * 160) * 0.25 +
      (n - lp) * Math.exp(-t * 110) * 0.35;
    const s = body * vel;
    addStereo(L, R, s0 + i, s * gL, s * gR);
  }
}

/** Delicate crisp shaker tick */
function synthShaker(L, R, startSec, vel = 0.05, pan = -0.2, rng = createRng(5)) {
  const s0 = Math.floor(startSec * SR);
  const len = Math.floor(0.042 * SR);
  const [gL, gR] = panGains(pan);
  let p1 = 0;
  let p2 = 0;
  for (let i = 0; i < len; i += 1) {
    const t = i / SR;
    const n = rng();
    const h1 = n - p1;
    p1 = n * 0.76 + p1 * 0.24;
    const h2 = h1 - p2;
    p2 = h1 * 0.76 + p2 * 0.24;
    const s = h2 * Math.exp(-t * 115) * vel;
    addStereo(L, R, s0 + i, s * gL, s * gR);
  }
}

/** Crystalline glass / marimba pluck */
function synthGlassPing(L, R, startSec, midi, vel = 0.14, pan = 0) {
  const f = midiToHz(midi);
  const s0 = Math.floor(startSec * SR);
  const len = Math.floor(0.95 * SR);
  const [gL, gR] = panGains(pan);
  for (let i = 0; i < len; i += 1) {
    const t = i / SR;
    const atk = t < 0.0025 ? t / 0.0025 : 1;
    const s =
      (Math.sin(TWO_PI * f * t) * Math.exp(-t * 5.2) +
        Math.sin(TWO_PI * f * 3.0 * t) * 0.16 * Math.exp(-t * 24)) *
      atk *
      vel;
    addStereo(L, R, s0 + i, s * gL, s * gR);
  }
}

/** Airy silk shimmer pad */
function synthSilkPad(L, R, startSec, durSec, midi, vel = 0.065) {
  const f = midiToHz(midi);
  const s0 = Math.floor(startSec * SR);
  const len = Math.floor((durSec + 1.2) * SR);
  for (let i = 0; i < len; i += 1) {
    const t = i / SR;
    const fadeIn = Math.min(1, t / 0.45);
    const fadeOut = t > durSec ? Math.exp(-(t - durSec) * 2.4) : 1;
    const env = fadeIn * fadeOut * vel;
    const l =
      Math.sin(TWO_PI * f * 0.9988 * t) * 0.72 + Math.sin(TWO_PI * f * 2 * t) * 0.18;
    const r =
      Math.sin(TWO_PI * f * 1.0012 * t + 0.6) * 0.72 +
      Math.sin(TWO_PI * f * 1.999 * t + 0.4) * 0.18;
    addStereo(L, R, s0 + i, l * env, r * env);
  }
}

/** Snappy bandpass air whip */
function synthAir(L, R, startSec, durSec, vel, f0, f1, rng) {
  const s0 = Math.floor(startSec * SR);
  const len = Math.floor(durSec * SR);
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < len; i += 1) {
    const u = i / len;
    const env = Math.sin(Math.PI * u) ** 1.5 * vel;
    const fc = f0 + (f1 - f0) * u;
    const a = Math.min(0.62, (TWO_PI * fc) / SR);
    const n = rng();
    y1 += a * (n - y1);
    y2 += a * 0.65 * (y1 - y2);
    const [gL, gR] = panGains((u - 0.5) * 0.5);
    addStereo(L, R, s0 + i, (y1 - y2) * env * gL, (y1 - y2) * env * gR);
  }
}

/**
 * 36s High-Tempo Yet Ultra-Clean Tactile Design Score (126 BPM).
 * Snappy, kinetic, modern — zero drag, with a clean 1.6s Aurora breath drop-out at 17.2s.
 */
function renderScore(L, R) {
  const rng = createRng(202636);

  // Chord cycles aligned to 126 BPM (4 beats = 1.905s, 8 beats = 3.81s)
  const prog = [
    { bass: 38, notes: [50, 57, 61, 66] }, // Dmaj7
    { bass: 35, notes: [47, 54, 57, 62] }, // Bm7
    { bass: 43, notes: [55, 62, 66, 71] }, // Gmaj7
    { bass: 45, notes: [57, 64, 67, 73] }, // A13
  ];

  // 0.0–4.8s: Crisp expectant opening (minimal piano pings + build into Toggle Dive)
  synthFeltPiano(L, R, 0.05, 1.4, 62, 0.15, -0.15, rng);
  synthFeltPiano(L, R, 1.35, 1.4, 59, 0.16, 0.15, rng);
  synthFeltPiano(L, R, 2.55, 1.8, 66, 0.15, 0, rng);
  synthPluckBass(L, R, 3.15, 0.9, 38, 0.22);

  // 4.8–33.6s: Energetic yet refined modern kinetic groove!
  const barLen = BEAT * 4; // 1.90476s
  let barIdx = 0;
  for (let t = 4.8; t < 33.4; t += barLen) {
    const ch = prog[barIdx % prog.length];
    barIdx += 1;
    const isAuroraBreath = t >= 16.2 && t < 18.9;

    if (isAuroraBreath) {
      // Clean breathing suspension over Alpine Aurora Space hold!
      for (const n of ch.notes) {
        synthSilkPad(L, R, t, 2.4, n, 0.055);
      }
      synthFeltPiano(L, R, t, 2.4, 74, 0.12, 0, rng);
      continue;
    }

    // Syncopated modern Felt Piano rhythm
    for (let k = 0; k < ch.notes.length; k += 1) {
      synthFeltPiano(
        L,
        R,
        t + k * 0.015,
        1.2,
        ch.notes[k],
        0.105,
        (k - 1.5) * 0.22,
        rng,
      );
      synthFeltPiano(
        L,
        R,
        t + BEAT * 2.5 + k * 0.01,
        0.55,
        ch.notes[k],
        0.072,
        (1.5 - k) * 0.22,
        rng,
      );
    }

    // Bouncy tight plucked bass line
    synthPluckBass(L, R, t, 0.42, ch.bass, 0.24);
    synthPluckBass(L, R, t + BEAT * 1.5, 0.35, ch.bass + 12, 0.15);
    synthPluckBass(L, R, t + BEAT * 2.0, 0.42, ch.bass, 0.22);
    synthPluckBass(L, R, t + BEAT * 3.5, 0.28, ch.bass + 7, 0.16);

    // Light silk pad lift in Part 2 (WE Beauty) & Part 5 (Community)
    if ((t >= 11.0 && t < 16.5) || t >= 30.0) {
      synthSilkPad(L, R, t, barLen, ch.notes[2], 0.045);
      synthSilkPad(L, R, t, barLen, ch.notes[3], 0.04);
    }

    // Snappy restrained percussion (tight kick + crisp wooden snap + airy 8th shaker)
    for (let b = 0; b < 4; b += 1) {
      const bt = t + b * BEAT;
      if (bt >= 33.4) break;
      if (b === 0 || b === 2) synthTightKick(L, R, bt, 0.26);
      if (b === 1 || b === 3) synthSnapRim(L, R, bt, 0.15, b === 1 ? 0.15 : -0.15, rng);
      synthShaker(L, R, bt, 0.04, -0.22, rng);
      synthShaker(L, R, bt + BEAT * 0.5, 0.052, 0.22, rng);
    }

    // Playful sparkling top motif
    const topNotes = [74, 78, 81, 86];
    synthGlassPing(L, R, t + BEAT * 0.5, topNotes[barIdx % 4], 0.085, -0.28);
    synthGlassPing(L, R, t + BEAT * 2.5, topNotes[(barIdx + 2) % 4], 0.09, 0.28);
  }

  // 33.6–36.0s: Crisp, glowing, ultra-clean final logo resolution!
  const endNotes = [50, 57, 61, 66, 74];
  for (let k = 0; k < endNotes.length; k += 1) {
    synthFeltPiano(
      L,
      R,
      33.6 + k * 0.025,
      2.2,
      endNotes[k],
      0.125,
      (k - 2) * 0.18,
      rng,
    );
  }
  synthPluckBass(L, R, 33.6, 1.4, 38, 0.2);
  synthSilkPad(L, R, 33.6, 2.0, 74, 0.05);
}

function renderFoley(L, R) {
  const rng = createRng(77126);

  for (const cue of FOLEY_CUES) {
    const t = cue.time;
    const g = cue.gain ?? 0.7;

    switch (cue.type) {
      case 'typeCrisp': {
        const count = cue.count ?? 8;
        const step = cue.interval ?? 0.075;
        for (let k = 0; k < count; k += 1) {
          const s0 = Math.floor((t + k * step) * SR);
          const f = 1650 + ((k * 211) % 480);
          const len = Math.floor(0.024 * SR);
          for (let i = 0; i < len; i += 1) {
            const dt = i / SR;
            const s =
              (Math.sin(TWO_PI * f * dt) * Math.exp(-dt * 260) * 0.48 +
                Math.sin(TWO_PI * 260 * dt) * Math.exp(-dt * 140) * 0.52) *
              0.2 *
              g;
            addStereo(L, R, s0 + i, s * 0.71, s * 0.71);
          }
        }
        break;
      }
      case 'whipHit':
      case 'blockHit':
        synthAir(L, R, t - 0.1, 0.26, 0.18 * g, 350, 2800, rng);
        synthSnapRim(L, R, t, 0.19 * g, 0, rng);
        synthGlassPing(L, R, t, cue.midi ?? 81, 0.14 * g, 0.1);
        break;
      case 'airWhip':
        synthAir(L, R, t - 0.08, cue.duration ?? 0.32, 0.18 * g, 320, 2500, rng);
        break;
      case 'toggleSnap': {
        // Iconic tactile Apple/Fluent mechanical toggle click-pop!
        const s0 = Math.floor(t * SR);
        const len = Math.floor(0.11 * SR);
        let ph = 0;
        for (let i = 0; i < len; i += 1) {
          const dt = i / SR;
          ph += (TWO_PI * (340 + 620 * Math.min(1, dt * 32))) / SR;
          const pop = Math.sin(ph) * Math.exp(-dt * 42) * 0.58;
          const clk = Math.sin(TWO_PI * 2600 * dt) * Math.exp(-dt * 240) * 0.3;
          const s = (pop + clk) * 0.36 * g;
          addStereo(L, R, s0 + i, s * 0.71, s * 0.71);
        }
        synthGlassPing(L, R, t + 0.02, 86, 0.12 * g, 0);
        break;
      }
      case 'diveSweep':
        synthAir(L, R, t, cue.duration ?? 0.85, 0.22 * g, 180, 3400, rng);
        break;
      case 'woodTick':
        synthSnapRim(L, R, t, 0.16 * g, 0, rng);
        break;
      case 'glassPing':
        synthGlassPing(L, R, t, cue.midi ?? 86, 0.15 * g, 0.1);
        break;
      case 'hctSweep':
        synthAir(L, R, t - 0.08, 0.38, 0.16 * g, 280, 2200, rng);
        synthGlassPing(L, R, t, 78, 0.11 * g, -0.25);
        synthGlassPing(L, R, t + 0.055, 83, 0.12 * g, 0.25);
        break;
      case 'flipSnap':
        synthTightKick(L, R, t, 0.22 * g);
        synthSnapRim(L, R, t + 0.015, 0.16 * g, 0.1, rng);
        break;
      case 'terminalSnap':
        synthSnapRim(L, R, t, 0.22 * g, -0.1, rng);
        break;
      case 'spaceDown':
      case 'spaceUp': {
        const down = cue.type === 'spaceDown';
        const s0 = Math.floor(t * SR);
        const len = Math.floor(0.08 * SR);
        for (let i = 0; i < len; i += 1) {
          const dt = i / SR;
          const s =
            (Math.sin(TWO_PI * (down ? 160 : 300) * dt) * Math.exp(-dt * 54) * 0.65 +
              Math.sin(TWO_PI * 2400 * dt) * Math.exp(-dt * 210) * 0.2) *
            0.3 *
            g;
          addStereo(L, R, s0 + i, s * 0.71, s * 0.71);
        }
        break;
      }
      case 'ratchetFast': {
        const count = cue.count ?? 4;
        const step = cue.interval ?? 0.2;
        for (let k = 0; k < count; k += 1) {
          synthGlassPing(L, R, t + k * step, 74 + k * 4, 0.11 * g, (k - 1.5) * 0.18);
          synthSnapRim(L, R, t + k * step, 0.11 * g, 0, rng);
        }
        break;
      }
      case 'codaSnap':
        synthTightKick(L, R, t, 0.25 * g);
        synthGlassPing(L, R, t, 86, 0.14 * g, -0.12);
        synthGlassPing(L, R, t + 0.06, 90, 0.12 * g, 0.12);
        break;
      default:
        break;
    }
  }
}

function writeStereoWav(filePath, L, R) {
  const dataSize = TOTAL_SAMPLES * 4;
  const buf = Buffer.alloc(44 + dataSize);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataSize, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(2, 22);
  buf.writeUInt32LE(SR, 24);
  buf.writeUInt32LE(SR * 4, 28);
  buf.writeUInt16LE(4, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataSize, 40);

  let off = 44;
  for (let i = 0; i < TOTAL_SAMPLES; i += 1) {
    const tail = i > TOTAL_SAMPLES - SR * 1.4 ? (TOTAL_SAMPLES - i) / (SR * 1.4) : 1;
    const sL = Math.tanh(L[i] * 1.15) * tail;
    const sR = Math.tanh(R[i] * 1.15) * tail;
    buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(sL * 32767))), off);
    buf.writeInt16LE(
      Math.max(-32767, Math.min(32767, Math.round(sR * 32767))),
      off + 2,
    );
    off += 4;
  }
  writeFileSync(filePath, buf);
}

function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const customBgm = CUSTOM_BGM_CANDIDATES.find((p) => existsSync(p)) || null;

  const foleyL = new Float32Array(TOTAL_SAMPLES);
  const foleyR = new Float32Array(TOTAL_SAMPLES);
  renderFoley(foleyL, foleyR);
  const foleyWav = path.join(OUT_DIR, 'foley-raw.wav');
  writeStereoWav(foleyWav, foleyL, foleyR);

  const masterM4a = path.join(OUT_DIR, 'master.m4a');

  if (customBgm) {
    console.log(
      `[audio] Mixing custom BGM (${path.basename(customBgm)}) + 36s v4 Foley...`,
    );
    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-i',
        customBgm,
        '-i',
        foleyWav,
        '-filter_complex',
        `[0:a]atrim=0:${DURATION},asetpts=PTS-STARTPTS,afade=t=in:st=0:d=0.3,afade=t=out:st=${DURATION - 1.8}:d=1.8,volume=0.72[bgm];[1:a]aecho=0.82:0.86:36:0.15,volume=1.05[sfx];[bgm][sfx]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9[out]`,
        '-map',
        '[out]',
        '-c:a',
        'aac',
        '-b:a',
        '256k',
        '-ar',
        '48000',
        masterM4a,
      ],
      { stdio: 'inherit' },
    );
  } else {
    console.log('[audio] Synthesizing 36s 126 BPM Kinetic × Fluent Score + Foley...');
    const bgmL = new Float32Array(TOTAL_SAMPLES);
    const bgmR = new Float32Array(TOTAL_SAMPLES);
    renderScore(bgmL, bgmR);
    const bgmWav = path.join(OUT_DIR, 'bgm-raw.wav');
    writeStereoWav(bgmWav, bgmL, bgmR);

    execFileSync(
      'ffmpeg',
      [
        '-y',
        '-i',
        bgmWav,
        '-i',
        foleyWav,
        '-filter_complex',
        '[0:a]aecho=0.84:0.86:34|62:0.15|0.09,equalizer=f=250:t=q:w=1.2:g=-1.6,highshelf=f=9000:g=1.8[bgm];[1:a]aecho=0.82:0.84:28:0.14,volume=1.06[sfx];[bgm][sfx]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=9[out]',
        '-map',
        '[out]',
        '-c:a',
        'aac',
        '-b:a',
        '256k',
        '-ar',
        '48000',
        masterM4a,
      ],
      { stdio: 'inherit' },
    );
  }
  console.log(`[audio] Done! 36s v4 master -> ${masterM4a}`);
}

main();
