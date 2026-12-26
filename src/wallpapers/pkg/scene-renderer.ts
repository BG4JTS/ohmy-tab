import { ParticleEmitterSystem, parseParticleJson } from './scene-particles';
import {
  SCENE_EFFECT_ID,
  SCENE_LAYER_FRAG,
  SCENE_PARTICLE_FRAG,
  SCENE_PARTICLE_VERT,
  SCENE_QUAD_VERT,
  type SceneEffectType,
} from './scene-shaders';
import {
  type DecodedTex,
  decodeDxtToRgba,
  decodeTexBinary,
  type TexSpriteFrame,
} from './tex-decoder';

export type SceneBlendMode = 'normal' | 'additive' | 'translucent';

export interface ResolvedSceneLayerAsset {
  texPath: string;
  blendMode?: SceneBlendMode;
  shader?: string;
  combos?: Record<string, number>;
  width?: number;
  height?: number;
  cropOffset?: [number, number];
}

export interface SceneParticleSpec {
  id: string;
  name?: string;
  particlePath: string;
  origin: [number, number];
  scale: [number, number];
  parallaxDepth: [number, number];
  visible: boolean;
}

export interface SceneLayerEffect {
  type: SceneEffectType;
  strength?: number;
  speed?: number;
  maskPath?: string;
  tintColor?: [number, number, number];
}

export interface SceneLayerSpec {
  id: string;
  name?: string;
  texPath: string;
  origin: [number, number];
  size: [number, number];
  scale: [number, number];
  rotation: number;
  alpha: number;
  parallaxDepth: [number, number];
  blendMode: SceneBlendMode;
  visible: boolean;
  effect?: SceneLayerEffect;
  propertyBindings?: Record<string, string>;
}

export interface ParsedSceneDocument {
  ortho: [number, number];
  clearColor: [number, number, number];
  parallaxEnabled: boolean;
  parallaxAmount: number;
  layers: SceneLayerSpec[];
  particles?: SceneParticleSpec[];
}

interface GpuLayer {
  spec: SceneLayerSpec;
  texture: WebGLTexture;
  maskTexture: WebGLTexture | null;
  width: number;
  height: number;
  sprites: TexSpriteFrame[];
  videoEl: HTMLVideoElement | null;
  videoUrl: string | null;
}

interface GpuParticleLayer {
  spec: SceneParticleSpec;
  system: ParticleEmitterSystem;
}

interface ExtTextureCompressionBptc {
  COMPRESSED_RGBA_BPTC_UNORM_EXT: number;
}

const textDecoder = new TextDecoder('utf-8');

function normalizeAssetPath(raw: string): string {
  let out = raw.replaceAll('\\', '/').trim();
  while (out.startsWith('/') || out.startsWith('./')) {
    out = out.startsWith('/') ? out.slice(1) : out.slice(2);
  }
  return out;
}

function buildCaseInsensitiveLookup(
  files: ReadonlyMap<string, Uint8Array>,
): Map<string, string> {
  const map = new Map<string, string>();
  for (const key of files.keys()) {
    map.set(normalizeAssetPath(key).toLowerCase(), key);
  }
  return map;
}

function findFileKey(
  lookup: ReadonlyMap<string, string>,
  candidates: string[],
): string | null {
  for (const cand of candidates) {
    const norm = normalizeAssetPath(cand).toLowerCase();
    const hit = lookup.get(norm);
    if (hit) return hit;
  }
  return null;
}

function parseJsonEntry(
  files: ReadonlyMap<string, Uint8Array>,
  key: string,
): Record<string, unknown> | null {
  const bytes = files.get(key);
  if (!bytes) return null;
  try {
    const parsed = JSON.parse(textDecoder.decode(bytes));
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

function normalizeBlendMode(raw: unknown): SceneBlendMode | undefined {
  if (typeof raw !== 'string') return undefined;
  const lower = raw.toLowerCase();
  if (lower === 'additive') return 'additive';
  if (lower === 'translucent') return 'translucent';
  if (lower === 'normal') return 'normal';
  return undefined;
}

function resolveTexCandidate(
  texRef: string,
  lookup: ReadonlyMap<string, string>,
): string | null {
  const norm = normalizeAssetPath(texRef);
  const withoutExt = norm.replace(/\.tex$/i, '');
  const candidates = [
    norm,
    `${withoutExt}.tex`,
    `materials/${norm}`,
    `materials/${withoutExt}.tex`,
  ];
  return findFileKey(lookup, candidates);
}

/**
 * Resolves a Wallpaper Engine `scene.json` layer reference through the 3-tier asset chain:
 * `models/*.json` -> `materials/*.json` -> `passes[0].textures[0]` -> `materials/*.tex`,
 * while also supporting direct `materials/*.json` or direct `*.tex` references.
 */
export function resolveSceneLayerAsset(
  refPath: string,
  files: ReadonlyMap<string, Uint8Array>,
): ResolvedSceneLayerAsset | null {
  const norm = normalizeAssetPath(refPath);
  if (!norm) return null;
  const lookup = buildCaseInsensitiveLookup(files);

  // Direct `.tex` passthrough
  if (norm.toLowerCase().endsWith('.tex')) {
    const directTex = resolveTexCandidate(norm, lookup);
    return directTex ? { texPath: directTex } : null;
  }

  let materialRef: string | null = null;
  let width: number | undefined;
  let height: number | undefined;
  let cropOffset: [number, number] | undefined;

  // Tier 1: `models/*.json`
  const modelKey = findFileKey(lookup, [
    norm,
    `${norm}.json`,
    `models/${norm}`,
    `models/${norm}.json`,
  ]);
  if (modelKey) {
    const modelJson = parseJsonEntry(files, modelKey);
    if (modelJson) {
      if (typeof modelJson.material === 'string') {
        materialRef = modelJson.material;
      }
      if (typeof modelJson.width === 'number' && modelJson.width > 0) {
        width = modelJson.width;
      }
      if (typeof modelJson.height === 'number' && modelJson.height > 0) {
        height = modelJson.height;
      }
      if (typeof modelJson.cropoffset === 'string') {
        cropOffset = parseVec2(modelJson.cropoffset, [0, 0]);
      }
    }
  }

  // Tier 2: `materials/*.json`
  const matTarget = materialRef ?? norm;
  const matKey = findFileKey(lookup, [
    matTarget,
    `${matTarget}.json`,
    `materials/${matTarget}`,
    `materials/${matTarget}.json`,
  ]);
  if (matKey) {
    const matJson = parseJsonEntry(files, matKey);
    if (matJson && Array.isArray(matJson.passes) && matJson.passes.length > 0) {
      const firstPass = matJson.passes[0] as Record<string, unknown> | undefined;
      const textures = Array.isArray(firstPass?.textures) ? firstPass.textures : [];
      const firstTex = textures.find(
        (t): t is string => typeof t === 'string' && t.trim().length > 0,
      );
      const blendMode = normalizeBlendMode(firstPass?.blending);
      const shader =
        typeof firstPass?.shader === 'string' ? firstPass.shader : undefined;
      let combos: Record<string, number> | undefined;
      if (firstPass?.combos && typeof firstPass.combos === 'object') {
        combos = {};
        for (const [k, v] of Object.entries(
          firstPass.combos as Record<string, unknown>,
        )) {
          if (typeof v === 'number') combos[k] = v;
        }
      }
      if (firstTex) {
        const texKey = resolveTexCandidate(firstTex, lookup);
        if (texKey) {
          return {
            texPath: texKey,
            blendMode,
            shader,
            combos,
            width,
            height,
            cropOffset,
          };
        }
      }
    }
  }

  // Fallback: direct texture lookup without `.tex` extension
  const fallbackTex = resolveTexCandidate(norm, lookup);
  if (fallbackTex) {
    return { texPath: fallbackTex, width, height, cropOffset };
  }
  return null;
}

function parseVec2(raw: unknown, fallback: [number, number]): [number, number] {
  if (typeof raw === 'string') {
    const parts = raw.trim().split(/\s+/).map(Number);
    if (parts.length >= 2 && parts.every((n) => Number.isFinite(n))) {
      return [parts[0] ?? fallback[0], parts[1] ?? fallback[1]];
    }
  }
  return fallback;
}

function parseVec3(
  raw: unknown,
  fallback: [number, number, number],
): [number, number, number] {
  if (typeof raw === 'string') {
    const parts = raw.trim().split(/\s+/).map(Number);
    if (parts.length >= 3 && parts.every((n) => Number.isFinite(n))) {
      return [
        parts[0] ?? fallback[0],
        parts[1] ?? fallback[1],
        parts[2] ?? fallback[2],
      ];
    }
  }
  return fallback;
}

/**
 * Parses Wallpaper Engine `scene.json` into a normalized 2D orthographic layer list.
 */
export function parseSceneJson(rawJson: unknown): ParsedSceneDocument {
  const root =
    rawJson && typeof rawJson === 'object' ? (rawJson as Record<string, unknown>) : {};
  const general =
    root.general && typeof root.general === 'object'
      ? (root.general as Record<string, unknown>)
      : {};
  const orthoObj =
    general.orthogonalprojection && typeof general.orthogonalprojection === 'object'
      ? (general.orthogonalprojection as Record<string, unknown>)
      : {};

  const ortho: [number, number] = [
    typeof orthoObj.width === 'number' && orthoObj.width > 0 ? orthoObj.width : 1920,
    typeof orthoObj.height === 'number' && orthoObj.height > 0 ? orthoObj.height : 1080,
  ];
  const clearColor = parseVec3(general.clearcolor, [0.05, 0.07, 0.1]);
  const parallaxEnabled = Boolean(general.cameraparallax ?? true);
  const parallaxAmount =
    typeof general.cameraparallaxamount === 'number'
      ? general.cameraparallaxamount
      : 0.5;

  const rawObjects = Array.isArray(root.objects) ? root.objects : [];
  const layers: SceneLayerSpec[] = [];
  const particles: SceneParticleSpec[] = [];

  for (let i = 0; i < rawObjects.length; i += 1) {
    const obj = rawObjects[i] as Record<string, unknown> | null;
    if (!obj || typeof obj !== 'object') continue;

    if (typeof obj.particle === 'string' && obj.particle.trim().length > 0) {
      particles.push({
        id: String(obj.id ?? `particle-${i}`),
        name: typeof obj.name === 'string' ? obj.name : undefined,
        particlePath: obj.particle,
        origin: parseVec2(obj.origin, [ortho[0] / 2, ortho[1] / 2]),
        scale: parseVec2(obj.scale, [1, 1]),
        parallaxDepth: parseVec2(obj.parallaxDepth, [0, 0]),
        visible: obj.visible !== false,
      });
      continue;
    }

    const imageRef =
      typeof obj.image === 'string'
        ? obj.image
        : typeof obj.material === 'string'
          ? obj.material
          : null;
    if (!imageRef) continue;

    const blendRaw = String(obj.blendMode ?? obj.blending ?? 'normal').toLowerCase();
    const blendMode: SceneBlendMode =
      blendRaw === 'additive'
        ? 'additive'
        : blendRaw === 'translucent'
          ? 'translucent'
          : 'normal';

    let effect: SceneLayerEffect | undefined;
    if (Array.isArray(obj.effects) && obj.effects.length > 0) {
      const firstEff = obj.effects[0] as Record<string, unknown> | undefined;
      const effName = String(firstEff?.name ?? firstEff?.file ?? '').toLowerCase();
      for (const candidate of Object.keys(SCENE_EFFECT_ID) as SceneEffectType[]) {
        if (effName.includes(candidate)) {
          effect = {
            type: candidate,
            strength: typeof firstEff?.strength === 'number' ? firstEff.strength : 1,
            speed: typeof firstEff?.speed === 'number' ? firstEff.speed : 1,
            maskPath: typeof firstEff?.mask === 'string' ? firstEff.mask : undefined,
          };
          break;
        }
      }
    }

    layers.push({
      id: String(obj.id ?? `layer-${i}`),
      name: typeof obj.name === 'string' ? obj.name : undefined,
      texPath: imageRef,
      origin: parseVec2(obj.origin, [ortho[0] / 2, ortho[1] / 2]),
      size: parseVec2(obj.size, ortho),
      scale: parseVec2(obj.scale, [1, 1]),
      rotation: parseVec3(obj.angles, [0, 0, 0])[2],
      alpha: typeof obj.alpha === 'number' ? obj.alpha : 1,
      parallaxDepth: parseVec2(obj.parallaxDepth, [0, 0]),
      blendMode,
      visible: obj.visible !== false,
      effect,
    });
  }

  return { ortho, clearColor, parallaxEnabled, parallaxAmount, layers, particles };
}

function compileShader(
  gl: WebGL2RenderingContext,
  type: number,
  source: string,
): WebGLShader {
  const shader = gl.createShader(type);
  if (!shader) throw new Error('Failed to create WebGL2 shader');
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(shader) || 'Unknown shader compile error';
    gl.deleteShader(shader);
    throw new Error(log);
  }
  return shader;
}

function createProgram(
  gl: WebGL2RenderingContext,
  vsSrc: string,
  fsSrc: string,
): WebGLProgram {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  const prog = gl.createProgram();
  if (!prog) {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    throw new Error('Failed to create WebGL2 program');
  }
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    const log = gl.getProgramInfoLog(prog) || 'Unknown link error';
    gl.deleteProgram(prog);
    throw new Error(log);
  }
  return prog;
}

/**
 * Pure native WebGL2 2D Scene Renderer (< 15 KB gzip, zero Three.js).
 * Supports ortho camera, cursor parallax, multi-layer blend modes, 12 WE GLSL effects,
 * `TEXB0004` video textures, `TEXS` sprites, audio level binding, and 0% GPU pause.
 */
export class WebGl2SceneRenderer {
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram;
  private vao: WebGLVertexArrayObject;
  private vbo: WebGLBuffer;
  private particleProgram: WebGLProgram;
  private particleVao: WebGLVertexArrayObject;
  private particleVbo: WebGLBuffer;
  private s3tc: WEBGL_compressed_texture_s3tc | null;
  private bptc: ExtTextureCompressionBptc | null;
  private scene: ParsedSceneDocument;
  private layers: GpuLayer[] = [];
  private particleLayers: GpuParticleLayer[] = [];
  private rafId: number | null = null;
  private paused = false;
  private disposed = false;
  private startTime = performance.now();
  private lastFrameTime = 0;
  private pointerTarget = { nx: 0.5, ny: 0.5 };
  private pointerCurrent = { nx: 0.5, ny: 0.5 };
  private audioLevel = 0;
  private audioSpectrum: readonly number[] = [];

  constructor(
    canvas: HTMLCanvasElement,
    scene: ParsedSceneDocument,
    files: ReadonlyMap<string, Uint8Array>,
  ) {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      antialias: false,
      powerPreference: 'low-power',
    });
    if (!gl) {
      throw new Error('WebGL2 context unavailable.');
    }
    this.gl = gl;
    this.scene = scene;
    this.s3tc = gl.getExtension('WEBGL_compressed_texture_s3tc');
    this.bptc = gl.getExtension(
      'EXT_texture_compression_bptc',
    ) as ExtTextureCompressionBptc | null;
    this.program = createProgram(gl, SCENE_QUAD_VERT, SCENE_LAYER_FRAG);
    let particleProgram: WebGLProgram | null = null;
    let vao: WebGLVertexArrayObject | null = null;
    let vbo: WebGLBuffer | null = null;
    let particleVao: WebGLVertexArrayObject | null = null;
    let particleVbo: WebGLBuffer | null = null;
    try {
      particleProgram = createProgram(gl, SCENE_PARTICLE_VERT, SCENE_PARTICLE_FRAG);
      vao = gl.createVertexArray();
      vbo = gl.createBuffer();
      particleVao = gl.createVertexArray();
      particleVbo = gl.createBuffer();
      if (!vao || !vbo || !particleVao || !particleVbo) {
        throw new Error('Failed to allocate WebGL2 geometry.');
      }
    } catch (err) {
      const contextLost = typeof gl.isContextLost === 'function' && gl.isContextLost();
      if (!contextLost) {
        if (vbo) gl.deleteBuffer(vbo);
        if (vao) gl.deleteVertexArray(vao);
        if (particleVbo) gl.deleteBuffer(particleVbo);
        if (particleVao) gl.deleteVertexArray(particleVao);
        if (particleProgram) gl.deleteProgram(particleProgram);
        gl.deleteProgram(this.program);
      }
      throw err;
    }
    this.particleProgram = particleProgram;
    this.vao = vao;
    this.vbo = vbo;
    this.particleVao = particleVao;
    this.particleVbo = particleVbo;

    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    // Quad vertices: pos.x, pos.y, uv.x, uv.y
    const quad = new Float32Array([0, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 0]);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);

    gl.bindVertexArray(particleVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, particleVbo);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
    gl.bindVertexArray(null);

    this.uploadLayers(files);
    this.initParticles(files);
  }

  private uploadDecodedTex(
    decoded: DecodedTex,
    options?: { allowVideo?: boolean },
  ): {
    texture: WebGLTexture;
    videoEl: HTMLVideoElement | null;
    videoUrl: string | null;
  } {
    const allowVideo = options?.allowVideo ?? true;
    const gl = this.gl;
    const texture = gl.createTexture();
    if (!texture) throw new Error('Failed to allocate WebGL2 texture.');
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    if (decoded.kind === 'rgba') {
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        decoded.width,
        decoded.height,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        decoded.rgba,
      );
      return { texture, videoEl: null, videoUrl: null };
    }

    if (decoded.kind === 'compressed') {
      if (decoded.compression === 'bc7') {
        if (this.bptc) {
          gl.compressedTexImage2D(
            gl.TEXTURE_2D,
            0,
            this.bptc.COMPRESSED_RGBA_BPTC_UNORM_EXT,
            decoded.width,
            decoded.height,
            0,
            decoded.data,
          );
        } else {
          gl.texImage2D(
            gl.TEXTURE_2D,
            0,
            gl.RGBA,
            1,
            1,
            0,
            gl.RGBA,
            gl.UNSIGNED_BYTE,
            new Uint8Array([0, 0, 0, 255]),
          );
        }
        return { texture, videoEl: null, videoUrl: null };
      }
      if (this.s3tc) {
        const fmt =
          decoded.compression === 'dxt1'
            ? this.s3tc.COMPRESSED_RGBA_S3TC_DXT1_EXT
            : decoded.compression === 'dxt3'
              ? this.s3tc.COMPRESSED_RGBA_S3TC_DXT3_EXT
              : this.s3tc.COMPRESSED_RGBA_S3TC_DXT5_EXT;
        gl.compressedTexImage2D(
          gl.TEXTURE_2D,
          0,
          fmt,
          decoded.width,
          decoded.height,
          0,
          decoded.data,
        );
      } else {
        const rgba = decodeDxtToRgba(
          decoded.data,
          decoded.width,
          decoded.height,
          decoded.compression,
        );
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          decoded.width,
          decoded.height,
          0,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          rgba,
        );
      }
      return { texture, videoEl: null, videoUrl: null };
    }

    // Embedded MP4 or image passthrough
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.RGBA,
      1,
      1,
      0,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      new Uint8Array([0, 0, 0, 0]),
    );
    if (allowVideo && decoded.isVideo && typeof document !== 'undefined') {
      const blob = new Blob([decoded.data.slice()], { type: decoded.mimeType });
      const videoUrl = URL.createObjectURL(blob);
      const videoEl = document.createElement('video');
      videoEl.src = videoUrl;
      videoEl.loop = true;
      videoEl.muted = true;
      videoEl.playsInline = true;
      void videoEl.play().catch(() => {});
      return { texture, videoEl, videoUrl };
    }
    if (!decoded.isVideo && typeof createImageBitmap === 'function') {
      const blob = new Blob([decoded.data.slice()], { type: decoded.mimeType });
      void createImageBitmap(blob)
        .then((bitmap) => {
          const contextLost =
            typeof gl.isContextLost === 'function' && gl.isContextLost();
          if (this.disposed || contextLost) {
            bitmap.close();
            return;
          }
          gl.bindTexture(gl.TEXTURE_2D, texture);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
          bitmap.close();
        })
        .catch(() => {});
    }
    return { texture, videoEl: null, videoUrl: null };
  }

  private uploadLayers(files: ReadonlyMap<string, Uint8Array>): void {
    const lookup = buildCaseInsensitiveLookup(files);
    for (const rawSpec of this.scene.layers) {
      const resolved = resolveSceneLayerAsset(rawSpec.texPath, files);
      const texKey =
        resolved?.texPath ?? findFileKey(lookup, [rawSpec.texPath]) ?? null;
      if (!texKey) continue;
      const raw = files.get(texKey);
      if (!raw) continue;
      const spec: SceneLayerSpec = {
        ...rawSpec,
        texPath: texKey,
        blendMode: resolved?.blendMode ?? rawSpec.blendMode,
        size:
          resolved?.width && resolved?.height && rawSpec.size === this.scene.ortho
            ? [resolved.width, resolved.height]
            : rawSpec.size,
      };
      try {
        const decoded = decodeTexBinary(raw);
        const uploaded = this.uploadDecodedTex(decoded);
        let maskTexture: WebGLTexture | null = null;
        if (spec.effect?.maskPath) {
          const maskResolved = resolveSceneLayerAsset(spec.effect.maskPath, files);
          const maskKey =
            maskResolved?.texPath ?? findFileKey(lookup, [spec.effect.maskPath]);
          const maskRaw = maskKey ? files.get(maskKey) : undefined;
          if (maskRaw) {
            const maskDecoded = decodeTexBinary(maskRaw);
            const isVideoMask = maskDecoded.kind === 'embedded' && maskDecoded.isVideo;
            if (!isVideoMask) {
              maskTexture = this.uploadDecodedTex(maskDecoded, {
                allowVideo: false,
              }).texture;
            }
          }
        }
        this.layers.push({
          spec,
          texture: uploaded.texture,
          maskTexture,
          width: decoded.width,
          height: decoded.height,
          sprites: decoded.sprites,
          videoEl: uploaded.videoEl,
          videoUrl: uploaded.videoUrl,
        });
      } catch {
        // Skip corrupt layer texture without crashing the scene
      }
    }
  }

  private initParticles(files: ReadonlyMap<string, Uint8Array>): void {
    const specs = this.scene.particles ?? [];
    if (specs.length === 0) return;
    const lookup = buildCaseInsensitiveLookup(files);
    for (const spec of specs) {
      const key = findFileKey(lookup, [
        spec.particlePath,
        `${spec.particlePath}.json`,
        `particles/${spec.particlePath}`,
        `particles/${spec.particlePath}.json`,
      ]);
      const json = key ? parseJsonEntry(files, key) : null;
      if (!json) continue;
      const cfg = parseParticleJson(json);
      cfg.origin = spec.origin;
      this.particleLayers.push({
        spec,
        system: new ParticleEmitterSystem(cfg),
      });
    }
  }

  setPointer(nx: number, ny: number): void {
    this.pointerTarget.nx = Math.max(0, Math.min(1, nx));
    this.pointerTarget.ny = Math.max(0, Math.min(1, ny));
  }

  setAudioSpectrum(spectrum: readonly number[]): void {
    this.audioSpectrum = spectrum;
    if (spectrum.length === 0) {
      this.audioLevel = 0;
      return;
    }
    let sum = 0;
    const bands = Math.min(16, spectrum.length);
    for (let i = 0; i < bands; i += 1) {
      sum += spectrum[i] ?? 0;
    }
    this.audioLevel = sum / bands;
  }

  applyUserProperties(props: Record<string, string | number | boolean>): void {
    for (const layer of this.layers) {
      if (layer.spec.name && typeof props[layer.spec.name] === 'boolean') {
        layer.spec.visible = Boolean(props[layer.spec.name]);
      }
    }
  }

  setPaused(paused: boolean): void {
    if (this.disposed) return;
    this.paused = paused;
    for (const layer of this.layers) {
      if (layer.videoEl) {
        if (paused) layer.videoEl.pause();
        else void layer.videoEl.play().catch(() => {});
      }
    }
    if (paused && this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    } else if (!paused && this.rafId === null) {
      this.start();
    }
  }

  start(): void {
    if (this.disposed || this.paused || this.rafId !== null) return;
    const tick = () => {
      this.rafId = null;
      if (
        this.disposed ||
        this.paused ||
        (typeof document !== 'undefined' && document.hidden)
      ) {
        return;
      }
      this.renderFrame((performance.now() - this.startTime) / 1000);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  renderFrame(elapsedSec: number): void {
    const gl = this.gl;
    const [cr, cg, cb] = this.scene.clearColor;
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.clearColor(cr, cg, cb, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL2 gl.useProgram is not a React hook
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    this.pointerCurrent.nx += (this.pointerTarget.nx - this.pointerCurrent.nx) * 0.14;
    this.pointerCurrent.ny += (this.pointerTarget.ny - this.pointerCurrent.ny) * 0.14;
    const px = (this.pointerCurrent.nx - 0.5) * 2;
    const py = (0.5 - this.pointerCurrent.ny) * 2;

    gl.uniform2f(
      gl.getUniformLocation(this.program, 'u_ortho'),
      this.scene.ortho[0],
      this.scene.ortho[1],
    );
    gl.uniform1f(gl.getUniformLocation(this.program, 'u_time'), elapsedSec);
    gl.uniform1f(gl.getUniformLocation(this.program, 'u_audioLevel'), this.audioLevel);

    for (const layer of this.layers) {
      if (!layer.spec.visible) continue;

      if (layer.spec.blendMode === 'additive') {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      } else if (layer.spec.blendMode === 'translucent') {
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      } else {
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      }

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, layer.texture);
      if (
        layer.videoEl &&
        layer.videoEl.readyState >= 2 &&
        (typeof document === 'undefined' || !document.hidden)
      ) {
        gl.texImage2D(
          gl.TEXTURE_2D,
          0,
          gl.RGBA,
          gl.RGBA,
          gl.UNSIGNED_BYTE,
          layer.videoEl,
        );
      }
      gl.uniform1i(gl.getUniformLocation(this.program, 'u_tex'), 0);

      if (layer.maskTexture) {
        gl.activeTexture(gl.TEXTURE1);
        gl.bindTexture(gl.TEXTURE_2D, layer.maskTexture);
        gl.uniform1i(gl.getUniformLocation(this.program, 'u_mask'), 1);
        gl.uniform1i(gl.getUniformLocation(this.program, 'u_hasMask'), 1);
      } else {
        gl.uniform1i(gl.getUniformLocation(this.program, 'u_hasMask'), 0);
      }

      const parallaxScale = this.scene.parallaxEnabled
        ? this.scene.parallaxAmount * 48
        : 0;
      gl.uniform2f(
        gl.getUniformLocation(this.program, 'u_origin'),
        layer.spec.origin[0],
        layer.spec.origin[1],
      );
      gl.uniform2f(
        gl.getUniformLocation(this.program, 'u_size'),
        layer.spec.size[0],
        layer.spec.size[1],
      );
      gl.uniform2f(
        gl.getUniformLocation(this.program, 'u_scale'),
        layer.spec.scale[0],
        layer.spec.scale[1],
      );
      gl.uniform1f(
        gl.getUniformLocation(this.program, 'u_rotation'),
        layer.spec.rotation,
      );
      gl.uniform2f(
        gl.getUniformLocation(this.program, 'u_parallax'),
        px * layer.spec.parallaxDepth[0] * parallaxScale,
        py * layer.spec.parallaxDepth[1] * parallaxScale,
      );

      // TEXS sprite sheet frame animation
      let uvX = 0;
      let uvY = 0;
      let uvW = 1;
      let uvH = 1;
      if (layer.sprites.length > 0 && layer.width > 0 && layer.height > 0) {
        const frameDuration = Math.max(0.016, layer.sprites[0]?.frametime || 0.05);
        const frameIdx = Math.floor(elapsedSec / frameDuration) % layer.sprites.length;
        const frame = layer.sprites[frameIdx];
        if (frame) {
          uvX = frame.x / layer.width;
          uvY = frame.y / layer.height;
          uvW = frame.width / layer.width;
          uvH = frame.height / layer.height;
        }
      }
      gl.uniform4f(gl.getUniformLocation(this.program, 'u_uvRect'), uvX, uvY, uvW, uvH);

      const eff = layer.spec.effect;
      gl.uniform1i(
        gl.getUniformLocation(this.program, 'u_effectId'),
        eff ? SCENE_EFFECT_ID[eff.type] : 0,
      );
      gl.uniform1f(gl.getUniformLocation(this.program, 'u_alpha'), layer.spec.alpha);
      gl.uniform1f(
        gl.getUniformLocation(this.program, 'u_strength'),
        eff?.strength ?? 1,
      );
      gl.uniform1f(gl.getUniformLocation(this.program, 'u_speed'), eff?.speed ?? 1);
      const tint = eff?.tintColor ?? [1, 1, 1];
      gl.uniform3f(
        gl.getUniformLocation(this.program, 'u_tintColor'),
        tint[0],
        tint[1],
        tint[2],
      );
      gl.uniform2f(
        gl.getUniformLocation(this.program, 'u_texelSize'),
        1 / Math.max(1, layer.width),
        1 / Math.max(1, layer.height),
      );

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    if (this.particleLayers.length > 0) {
      const dt =
        this.lastFrameTime > 0
          ? Math.max(0.001, Math.min(0.1, elapsedSec - this.lastFrameTime))
          : 0.016;
      const parallaxScale = this.scene.parallaxEnabled
        ? this.scene.parallaxAmount * 48
        : 0;
      // biome-ignore lint/correctness/useHookAtTopLevel: WebGL2 gl.useProgram is not a React hook
      gl.useProgram(this.particleProgram);
      gl.bindVertexArray(this.particleVao);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.uniform2f(
        gl.getUniformLocation(this.particleProgram, 'u_ortho'),
        this.scene.ortho[0],
        this.scene.ortho[1],
      );

      for (const pLayer of this.particleLayers) {
        if (!pLayer.spec.visible) continue;
        pLayer.system.step(dt, this.audioSpectrum);
        if (pLayer.system.particles.length === 0) continue;
        const vertexData = pLayer.system.packVertexBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.particleVbo);
        gl.bufferData(gl.ARRAY_BUFFER, vertexData, gl.DYNAMIC_DRAW);
        gl.uniform2f(
          gl.getUniformLocation(this.particleProgram, 'u_parallax'),
          px * pLayer.spec.parallaxDepth[0] * parallaxScale,
          py * pLayer.spec.parallaxDepth[1] * parallaxScale,
        );
        const [r, g, b] = pLayer.system.config.color;
        gl.uniform3f(gl.getUniformLocation(this.particleProgram, 'u_color'), r, g, b);
        gl.drawArrays(gl.POINTS, 0, pLayer.system.particles.length);
      }
    }

    this.lastFrameTime = elapsedSec;
    gl.bindVertexArray(null);
  }

  dispose(): void {
    if (this.disposed) return;
    this.setPaused(true);
    this.disposed = true;
    const gl = this.gl;
    const contextLost = typeof gl.isContextLost === 'function' && gl.isContextLost();
    for (const layer of this.layers) {
      if (!contextLost) {
        gl.deleteTexture(layer.texture);
        if (layer.maskTexture) gl.deleteTexture(layer.maskTexture);
      }
      if (layer.videoEl) {
        layer.videoEl.pause();
        layer.videoEl.removeAttribute('src');
        layer.videoEl.load();
      }
      if (layer.videoUrl) URL.revokeObjectURL(layer.videoUrl);
    }
    this.layers = [];
    this.particleLayers = [];
    if (!contextLost) {
      gl.deleteBuffer(this.vbo);
      gl.deleteVertexArray(this.vao);
      gl.deleteProgram(this.program);
      gl.deleteBuffer(this.particleVbo);
      gl.deleteVertexArray(this.particleVao);
      gl.deleteProgram(this.particleProgram);
    }
  }
}
