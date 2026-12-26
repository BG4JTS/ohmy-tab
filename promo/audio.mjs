import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { VIDEO } from './timeline.mjs';

const ROOT = process.cwd();
const OUT_DIR = path.resolve(ROOT, 'promo/.cache/audio');
const MASTER_M4A = path.join(OUT_DIR, 'master.m4a');
const ANALYSIS_WAV = path.join(OUT_DIR, 'analysis-16k.wav');
const ENVELOPE_JSON = path.join(OUT_DIR, 'bgm-envelope.json');

const BGM_CANDIDATES = [
  path.resolve(ROOT, 'promo/assets/ref-apple-2019.mp4'),
  path.resolve(ROOT, 'promo/assets/bgm.mp4'),
  path.resolve(ROOT, 'promo/assets/bgm.m4a'),
  path.resolve(ROOT, 'promo/assets/bgm.wav'),
  path.resolve(ROOT, 'promo/assets/bgm.mp3'),
];

function resolveBgmSource() {
  const argIdx = process.argv.indexOf('--bgm');
  if (argIdx !== -1 && process.argv[argIdx + 1]) {
    const custom = path.resolve(ROOT, process.argv[argIdx + 1]);
    if (!existsSync(custom)) {
      throw new Error(`Custom BGM file not found: ${custom}`);
    }
    return custom;
  }
  const found = BGM_CANDIDATES.find((p) => existsSync(p));
  if (!found) {
    throw new Error(
      [
        'Missing local BGM source file.',
        'Place your reference video/audio at promo/assets/ref-apple-2019.mp4',
        '(or pass `--bgm <path>`). promo/assets/ is gitignored for copyright safety.',
      ].join('\n'),
    );
  }
  return found;
}

/**
 * Extracts a 60fps audio reactivity table (rms, bass, mid, high, onset)
 * directly from the real BGM so visual waves & heartbeat lock to the music.
 */
function buildEnvelopeJson(wavPath) {
  const buf = readFileSync(wavPath);
  let off = 12;
  while (off < buf.length - 8) {
    const id = buf.toString('ascii', off, off + 4);
    const sz = buf.readUInt32LE(off + 4);
    if (id === 'data') {
      off += 8;
      break;
    }
    off += 8 + sz;
  }

  const sr = 16000;
  const totalSamples = Math.floor((buf.length - off) / 2);
  const samples = new Float32Array(totalSamples);
  for (let i = 0; i < totalSamples; i += 1) {
    samples[i] = buf.readInt16LE(off + i * 2) / 32768;
  }

  // Simple 1-pole lowpass / highpass split for bass (<220Hz), mid, high (>2.4kHz)
  const lpAlphaBass = 1 - Math.exp((-2 * Math.PI * 220) / sr);
  const lpAlphaMid = 1 - Math.exp((-2 * Math.PI * 2400) / sr);
  const bassArr = new Float32Array(totalSamples);
  const midArr = new Float32Array(totalSamples);
  const highArr = new Float32Array(totalSamples);

  let lp1 = 0;
  let lp2 = 0;
  for (let i = 0; i < totalSamples; i += 1) {
    const x = samples[i];
    lp1 += (x - lp1) * lpAlphaBass;
    lp2 += (x - lp2) * lpAlphaMid;
    bassArr[i] = lp1;
    midArr[i] = lp2 - lp1;
    highArr[i] = x - lp2;
  }

  const frames = VIDEO.totalFrames;
  const spf = sr / VIDEO.fps;
  const rms = [];
  const bass = [];
  const mid = [];
  const high = [];

  let maxRms = 1e-5;
  let maxBass = 1e-5;
  let maxMid = 1e-5;
  let maxHigh = 1e-5;

  for (let f = 0; f < frames; f += 1) {
    const s0 = Math.floor(f * spf);
    const s1 = Math.min(totalSamples, Math.floor((f + 1) * spf));
    let eR = 0;
    let eB = 0;
    let eM = 0;
    let eH = 0;
    const count = Math.max(1, s1 - s0);
    for (let i = s0; i < s1; i += 1) {
      eR += samples[i] * samples[i];
      eB += bassArr[i] * bassArr[i];
      eM += midArr[i] * midArr[i];
      eH += highArr[i] * highArr[i];
    }
    const r = Math.sqrt(eR / count);
    const b = Math.sqrt(eB / count);
    const m = Math.sqrt(eM / count);
    const h = Math.sqrt(eH / count);
    rms.push(r);
    bass.push(b);
    mid.push(m);
    high.push(h);
    if (r > maxRms) maxRms = r;
    if (b > maxBass) maxBass = b;
    if (m > maxMid) maxMid = m;
    if (h > maxHigh) maxHigh = h;
  }

  // Smooth lightly & normalize 0..1, rounded to 3 decimals for compact JSON
  const smoothNorm = (arr, maxV) => {
    let prev = 0;
    return arr.map((v) => {
      const norm = Math.min(1, v / maxV);
      prev = norm > prev ? prev * 0.35 + norm * 0.65 : prev * 0.72 + norm * 0.28;
      return Math.round(prev * 1000) / 1000;
    });
  };

  const payload = {
    fps: VIDEO.fps,
    duration: VIDEO.duration,
    frames,
    rms: smoothNorm(rms, maxRms),
    bass: smoothNorm(bass, maxBass),
    mid: smoothNorm(mid, maxMid),
    high: smoothNorm(high, maxHigh),
  };

  writeFileSync(ENVELOPE_JSON, JSON.stringify(payload));
  console.log(
    `[audio] 60fps BGM reactivity envelope ready -> ${ENVELOPE_JSON} (${frames} frames)`,
  );
}

function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  const src = resolveBgmSource();
  console.log(`[audio] Mastering 100.0s tribute BGM from: ${src}`);

  // Master 48kHz stereo AAC at -14 LUFS broadcast target, padded/trimmed to exact 100.0s
  // Preserves the natural musical cut at 93.5s and clean silence through 100.0s
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-v',
      'error',
      '-i',
      src,
      '-vn',
      '-af',
      [
        'aresample=48000',
        'afade=t=in:st=0:d=0.04',
        'loudnorm=I=-14:TP=-1.0:LRA=11',
        `apad=whole_dur=${VIDEO.duration}`,
        `atrim=0:${VIDEO.duration}`,
      ].join(','),
      '-ac',
      '2',
      '-ar',
      '48000',
      '-c:a',
      'aac',
      '-b:a',
      '256k',
      MASTER_M4A,
    ],
    { stdio: 'inherit' },
  );

  // Extract 16kHz mono wav for fast 60fps multiband reactivity analysis
  execFileSync(
    'ffmpeg',
    [
      '-y',
      '-v',
      'error',
      '-i',
      MASTER_M4A,
      '-ac',
      '1',
      '-ar',
      '16000',
      '-f',
      'wav',
      ANALYSIS_WAV,
    ],
    { stdio: 'inherit' },
  );

  buildEnvelopeJson(ANALYSIS_WAV);

  const probe = execFileSync(
    'ffprobe',
    [
      '-v',
      'error',
      '-show_entries',
      'format=duration,bit_rate',
      '-of',
      'default=noprint_wrappers=1',
      MASTER_M4A,
    ],
    { encoding: 'utf8' },
  ).trim();
  console.log(`[audio] Mastered audio ready -> ${MASTER_M4A}\n${probe}`);
}

main();
