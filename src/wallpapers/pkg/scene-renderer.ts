import {
  SCENE_EFFECT_ID,
  SCENE_LAYER_FRAG,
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

  for (let i = 0; i < rawObjects.length; i += 1) {
    const obj = rawObjects[i] as Record<string, unknown> | null;
    if (!obj || typeof obj !== 'object') continue;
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

  return { ortho, clearColor, parallaxEnabled, parallaxAmount, layers };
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
  if (!prog) throw new Error('Failed to create WebGL2 program');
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
  private s3tc: WEBGL_compressed_texture_s3tc | null;
  private scene: ParsedSceneDocument;
  private layers: GpuLayer[] = [];
  private rafId: number | null = null;
  private paused = false;
  private startTime = performance.now();
  private pointerTarget = { nx: 0.5, ny: 0.5 };
  private pointerCurrent = { nx: 0.5, ny: 0.5 };
  private audioLevel = 0;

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
    this.program = createProgram(gl, SCENE_QUAD_VERT, SCENE_LAYER_FRAG);

    const vao = gl.createVertexArray();
    const vbo = gl.createBuffer();
    if (!vao || !vbo) throw new Error('Failed to allocate WebGL2 quad geometry.');
    this.vao = vao;
    this.vbo = vbo;

    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vbo);
    // Quad vertices: pos.x, pos.y, uv.x, uv.y
    const quad = new Float32Array([0, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 1, 0]);
    gl.bufferData(gl.ARRAY_BUFFER, quad, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
    gl.bindVertexArray(null);

    this.uploadLayers(files);
  }

  private uploadDecodedTex(decoded: DecodedTex): {
    texture: WebGLTexture;
    videoEl: HTMLVideoElement | null;
    videoUrl: string | null;
  } {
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
      new Uint8Array([0, 0, 0, 255]),
    );
    if (decoded.isVideo && typeof document !== 'undefined') {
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
    return { texture, videoEl: null, videoUrl: null };
  }

  private uploadLayers(files: ReadonlyMap<string, Uint8Array>): void {
    for (const spec of this.scene.layers) {
      const raw = files.get(spec.texPath) ?? files.get(spec.texPath.toLowerCase());
      if (!raw) continue;
      try {
        const decoded = decodeTexBinary(raw);
        const uploaded = this.uploadDecodedTex(decoded);
        let maskTexture: WebGLTexture | null = null;
        if (spec.effect?.maskPath) {
          const maskRaw = files.get(spec.effect.maskPath);
          if (maskRaw) {
            maskTexture = this.uploadDecodedTex(decodeTexBinary(maskRaw)).texture;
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

  setPointer(nx: number, ny: number): void {
    this.pointerTarget.nx = Math.max(0, Math.min(1, nx));
    this.pointerTarget.ny = Math.max(0, Math.min(1, ny));
  }

  setAudioSpectrum(spectrum: readonly number[]): void {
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
    if (this.paused || this.rafId !== null) return;
    const tick = () => {
      this.rafId = null;
      if (this.paused || (typeof document !== 'undefined' && document.hidden)) {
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
      if (layer.videoEl && layer.videoEl.readyState >= 2) {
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

    gl.bindVertexArray(null);
  }

  dispose(): void {
    this.setPaused(true);
    const gl = this.gl;
    for (const layer of this.layers) {
      gl.deleteTexture(layer.texture);
      if (layer.maskTexture) gl.deleteTexture(layer.maskTexture);
      if (layer.videoUrl) URL.revokeObjectURL(layer.videoUrl);
    }
    this.layers = [];
    gl.deleteBuffer(this.vbo);
    gl.deleteVertexArray(this.vao);
    gl.deleteProgram(this.program);
  }
}
