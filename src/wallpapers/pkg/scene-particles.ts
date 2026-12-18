export interface ParticleEmitterConfig {
  maxCount: number;
  rate: number; // particles per second
  lifetimeMin: number;
  lifetimeMax: number;
  origin: [number, number];
  spread: [number, number];
  velocityMin: [number, number];
  velocityMax: [number, number];
  gravity: [number, number];
  turbulence: number;
  sizeMin: number;
  sizeMax: number;
  fadeIn: number; // 0..1 normalized life
  fadeOut: number; // 0..1 normalized life
  color: [number, number, number];
  audioReactive: boolean;
  audioBand: number; // 0..63
}

export interface ParticleState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  alpha: number;
}

const DEFAULT_EMITTER: ParticleEmitterConfig = {
  maxCount: 256,
  rate: 24,
  lifetimeMin: 2,
  lifetimeMax: 5,
  origin: [960, 540],
  spread: [1920, 1080],
  velocityMin: [-20, 10],
  velocityMax: [20, 60],
  gravity: [0, -12],
  turbulence: 14,
  sizeMin: 3,
  sizeMax: 9,
  fadeIn: 0.15,
  fadeOut: 0.75,
  color: [1, 1, 1],
  audioReactive: false,
  audioBand: 2,
};

function parsePair(raw: unknown, fallback: [number, number]): [number, number] {
  if (typeof raw === 'string') {
    const nums = raw.trim().split(/\s+/).map(Number);
    if (nums.length >= 2 && nums.every((n) => Number.isFinite(n))) {
      return [nums[0] ?? fallback[0], nums[1] ?? fallback[1]];
    }
  }
  return fallback;
}

/**
 * Parses a Wallpaper Engine `particles/*.json` definition into a normalized emitter config.
 */
export function parseParticleJson(raw: unknown): ParticleEmitterConfig {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const emitters = Array.isArray(obj.emitter) ? obj.emitter : [];
  const primary = (emitters[0] as Record<string, unknown> | undefined) ?? {};
  const operators = Array.isArray(obj.operator) ? obj.operator : [];

  let gravity: [number, number] = DEFAULT_EMITTER.gravity;
  let turbulence = DEFAULT_EMITTER.turbulence;
  let fadeIn = DEFAULT_EMITTER.fadeIn;
  let fadeOut = DEFAULT_EMITTER.fadeOut;
  let audioReactive = false;

  for (const opRaw of operators) {
    const op = opRaw as Record<string, unknown> | null;
    if (!op || typeof op !== 'object') continue;
    const name = String(op.name ?? '').toLowerCase();
    if (name.includes('movement')) {
      gravity = parsePair(op.gravity, gravity);
    } else if (name.includes('turbulence')) {
      turbulence = typeof op.speed === 'number' ? op.speed : turbulence;
    } else if (name.includes('alphafade')) {
      if (typeof op.fadeintime === 'number') fadeIn = op.fadeintime;
      if (typeof op.fadeouttime === 'number') fadeOut = op.fadeouttime;
    } else if (name.includes('audio')) {
      audioReactive = true;
    }
  }

  return {
    ...DEFAULT_EMITTER,
    maxCount: Math.max(
      1,
      Math.min(2048, typeof obj.maxcount === 'number' ? obj.maxcount : 256),
    ),
    rate: Math.max(
      0.5,
      typeof primary.rate === 'number' ? primary.rate : DEFAULT_EMITTER.rate,
    ),
    origin: parsePair(primary.origin, DEFAULT_EMITTER.origin),
    spread: parsePair(primary.distancemax, DEFAULT_EMITTER.spread),
    gravity,
    turbulence,
    fadeIn: Math.max(0.01, Math.min(0.9, fadeIn)),
    fadeOut: Math.max(0.1, Math.min(0.99, fadeOut)),
    audioReactive: audioReactive || Boolean(obj.audioprocessing),
  };
}

/**
 * 2D GPU-ready particle emitter system with gravity, curl turbulence,
 * alpha fade envelope, and 128-band stereo audio reactivity.
 */
export class ParticleEmitterSystem {
  readonly config: ParticleEmitterConfig;
  readonly particles: ParticleState[] = [];
  private spawnCarry = 0;
  private rng: () => number;

  constructor(config: Partial<ParticleEmitterConfig> = {}, rng = Math.random) {
    this.config = { ...DEFAULT_EMITTER, ...config };
    this.rng = rng;
  }

  private randRange(min: number, max: number): number {
    return min + (max - min) * this.rng();
  }

  private spawnOne(audioBoost: number): void {
    const c = this.config;
    const life = this.randRange(c.lifetimeMin, c.lifetimeMax);
    this.particles.push({
      x: c.origin[0] + (this.rng() - 0.5) * c.spread[0],
      y: c.origin[1] + (this.rng() - 0.5) * c.spread[1],
      vx: this.randRange(c.velocityMin[0], c.velocityMax[0]),
      vy: this.randRange(c.velocityMin[1], c.velocityMax[1]) * (1 + audioBoost * 0.6),
      age: 0,
      life: Math.max(0.1, life),
      size: this.randRange(c.sizeMin, c.sizeMax) * (1 + audioBoost * 0.45),
      alpha: 0,
    });
  }

  step(dtSec: number, spectrum?: readonly number[]): void {
    const dt = Math.max(0, Math.min(0.1, dtSec));
    const c = this.config;
    let audioBoost = 0;
    if (c.audioReactive && spectrum && spectrum.length >= 64) {
      const band = Math.max(0, Math.min(63, c.audioBand));
      const l = spectrum[band] ?? 0;
      const r = spectrum[band + 64] ?? l;
      audioBoost = Math.min(1.5, (l + r) * 0.5);
    }

    const effectiveRate = c.rate * (1 + audioBoost * 1.5);
    this.spawnCarry += effectiveRate * dt;
    while (this.spawnCarry >= 1 && this.particles.length < c.maxCount) {
      this.spawnOne(audioBoost);
      this.spawnCarry -= 1;
    }

    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const p = this.particles[i];
      if (!p) continue;
      p.age += dt;
      if (p.age >= p.life) {
        this.particles.splice(i, 1);
        continue;
      }

      const normAge = p.age / p.life;
      p.vx += (c.gravity[0] + Math.sin(p.y * 0.02 + p.age * 2.1) * c.turbulence) * dt;
      p.vy += (c.gravity[1] + Math.cos(p.x * 0.02 + p.age * 1.7) * c.turbulence) * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;

      if (normAge < c.fadeIn) {
        p.alpha = normAge / c.fadeIn;
      } else if (normAge > c.fadeOut) {
        p.alpha = Math.max(0, 1 - (normAge - c.fadeOut) / (1 - c.fadeOut));
      } else {
        p.alpha = 1;
      }
    }
  }

  /**
   * Packs active particles into a flat Float32Array `[x, y, size, alpha]` for WebGL2 VBO upload.
   */
  packVertexBuffer(): Float32Array {
    const out = new Float32Array(this.particles.length * 4);
    for (let i = 0; i < this.particles.length; i += 1) {
      const p = this.particles[i];
      if (!p) continue;
      out[i * 4] = p.x;
      out[i * 4 + 1] = p.y;
      out[i * 4 + 2] = p.size;
      out[i * 4 + 3] = p.alpha;
    }
    return out;
  }
}
