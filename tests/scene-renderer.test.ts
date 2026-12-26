import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  parseSceneJson,
  resolveSceneLayerAsset,
  WebGl2SceneRenderer,
} from '@/wallpapers/pkg/scene-renderer';

const enc = new TextEncoder();

function concatBytes(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((acc, p) => acc + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

function u32(val: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, val, true);
  return b;
}

function i32(val: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setInt32(0, val, true);
  return b;
}

function cstr(s: string): Uint8Array {
  return concatBytes([enc.encode(s), new Uint8Array([0])]);
}

function buildMinimalTexRgba(width = 1, height = 1): Uint8Array {
  const rgba = new Uint8Array(width * height * 4).fill(255);
  return concatBytes([
    cstr('TEXV0005'),
    cstr('TEXI0001'),
    u32(0), // format RGBA8888
    u32(0), // flags
    u32(width),
    u32(height),
    u32(width),
    u32(height),
    u32(0), // unk
    cstr('TEXB0002'),
    u32(1), // imageCount
    u32(1), // mipCount
    u32(width),
    u32(height),
    u32(0), // isLz4
    u32(rgba.length),
    u32(rgba.length),
    rgba,
  ]);
}

function buildMinimalVideoTex(): Uint8Array {
  const fakeMp4 = new Uint8Array([
    0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32,
  ]);
  return concatBytes([
    cstr('TEXV0005'),
    cstr('TEXI0001'),
    u32(0),
    u32(0),
    u32(2),
    u32(2),
    u32(2),
    u32(2),
    u32(0),
    cstr('TEXB0004'),
    u32(1), // imageCount
    i32(-1), // freeImageFormat
    u32(1), // isVideoMp4
    u32(1), // mipCount
    u32(2),
    u32(2),
    u32(0),
    u32(0), // not lz4
    u32(fakeMp4.length),
    fakeMp4,
  ]);
}

function createMockGl(contextLost = false) {
  const calls = {
    deleteTexture: 0,
    deleteBuffer: 0,
    deleteVertexArray: 0,
    deleteProgram: 0,
    deleteShader: 0,
  };
  const gl = {
    VERTEX_SHADER: 1,
    FRAGMENT_SHADER: 2,
    COMPILE_STATUS: 3,
    LINK_STATUS: 4,
    ARRAY_BUFFER: 5,
    STATIC_DRAW: 6,
    FLOAT: 7,
    TEXTURE_2D: 8,
    TEXTURE_WRAP_S: 9,
    TEXTURE_WRAP_T: 10,
    TEXTURE_MIN_FILTER: 11,
    TEXTURE_MAG_FILTER: 12,
    CLAMP_TO_EDGE: 13,
    LINEAR: 14,
    RGBA: 15,
    UNSIGNED_BYTE: 16,
    canvas: { width: 100, height: 100 },
    getExtension: () => null,
    createShader: () => ({}),
    shaderSource: () => {},
    compileShader: () => {},
    getShaderParameter: () => true,
    getShaderInfoLog: () => '',
    deleteShader: () => {
      calls.deleteShader += 1;
    },
    createProgram: (): WebGLProgram | null => ({}),
    attachShader: () => {},
    linkProgram: () => {},
    getProgramParameter: () => true,
    getProgramInfoLog: () => '',
    deleteProgram: () => {
      calls.deleteProgram += 1;
    },
    createVertexArray: () => ({}),
    createBuffer: () => ({}),
    bindVertexArray: () => {},
    bindBuffer: () => {},
    bufferData: () => {},
    enableVertexAttribArray: () => {},
    vertexAttribPointer: () => {},
    createTexture: () => ({}),
    bindTexture: () => {},
    texParameteri: () => {},
    texImage2D: () => {},
    deleteTexture: () => {
      calls.deleteTexture += 1;
    },
    deleteBuffer: () => {
      calls.deleteBuffer += 1;
    },
    deleteVertexArray: () => {
      calls.deleteVertexArray += 1;
    },
    isContextLost: () => contextLost,
  };
  return { gl, calls };
}

describe('Scene JSON & 3-tier Asset Reference Resolver', () => {
  it('resolves models/*.json -> materials/*.json -> materials/*.tex chain', () => {
    const files = new Map<string, Uint8Array>([
      [
        'models/bg_layer.json',
        enc.encode(
          JSON.stringify({
            material: 'materials/bg_layer.json',
            width: 1920,
            height: 1080,
            cropoffset: '10 20',
          }),
        ),
      ],
      [
        'materials/bg_layer.json',
        enc.encode(
          JSON.stringify({
            passes: [
              {
                blending: 'additive',
                shader: 'genericimage2',
                combos: { VERSION: 2 },
                textures: ['bg_layer_tex'],
              },
            ],
          }),
        ),
      ],
      ['materials/bg_layer_tex.tex', new Uint8Array([1, 2, 3])],
    ]);

    const resolved = resolveSceneLayerAsset('models/bg_layer.json', files);
    expect(resolved).toEqual({
      texPath: 'materials/bg_layer_tex.tex',
      blendMode: 'additive',
      shader: 'genericimage2',
      combos: { VERSION: 2 },
      width: 1920,
      height: 1080,
      cropOffset: [10, 20],
    });
  });

  it('supports case-insensitive lookup, omitted prefixes/extensions, and direct .tex passthrough', () => {
    const files = new Map<string, Uint8Array>([
      [
        'Materials/Glow.json',
        enc.encode(
          JSON.stringify({
            passes: [{ blending: 'translucent', textures: ['glow_map'] }],
          }),
        ),
      ],
      ['Materials/Glow_Map.tex', new Uint8Array([9, 9])],
      ['materials/direct.tex', new Uint8Array([4, 5])],
    ]);

    const matResolved = resolveSceneLayerAsset('glow', files);
    expect(matResolved?.texPath).toBe('Materials/Glow_Map.tex');
    expect(matResolved?.blendMode).toBe('translucent');

    const direct = resolveSceneLayerAsset('./materials/direct.tex', files);
    expect(direct?.texPath).toBe('materials/direct.tex');
  });

  it('parses image layers and particle objects from scene.json', () => {
    const doc = parseSceneJson({
      general: {
        orthogonalprojection: { width: 2560, height: 1440 },
        clearcolor: '0.1 0.2 0.3',
        cameraparallax: true,
        cameraparallaxamount: 0.75,
      },
      objects: [
        {
          id: 1,
          name: 'bg',
          image: 'models/bg.json',
          origin: '1280 720 0',
          size: '2560 1440',
          scale: '1 1 1',
          parallaxDepth: '0.2 0.2',
        },
        {
          id: 2,
          name: 'snow',
          particle: 'particles/snow.json',
          origin: '1280 1400 0',
          parallaxDepth: '0.6 0.6',
        },
      ],
    });

    expect(doc.ortho).toEqual([2560, 1440]);
    expect(doc.layers).toHaveLength(1);
    expect(doc.layers[0]?.texPath).toBe('models/bg.json');
    expect(doc.particles).toHaveLength(1);
    expect(doc.particles?.[0]?.particlePath).toBe('particles/snow.json');
    expect(doc.particles?.[0]?.origin).toEqual([1280, 1400]);
  });
});

describe('WebGl2SceneRenderer resource cleanup (SLOP-P1-02)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('skips creating video Blob URLs for video maskTexture and cleans up shaders on createProgram failure', () => {
    const createObjectUrlSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:mock-video');
    const revokeObjectUrlSpy = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => {});

    const failMock = createMockGl(false);
    failMock.gl.createProgram = () => null;
    const failCanvas = document.createElement('canvas');
    Object.defineProperty(failCanvas, 'getContext', { value: () => failMock.gl });

    const baseDoc = parseSceneJson({
      general: { orthogonalprojection: { width: 100, height: 100 } },
      objects: [],
    });
    expect(() => new WebGl2SceneRenderer(failCanvas, baseDoc, new Map())).toThrow(
      /Failed to create WebGL2 program/,
    );
    expect(failMock.calls.deleteShader).toBe(2);

    const mock = createMockGl(false);
    const canvas = document.createElement('canvas');
    Object.defineProperty(canvas, 'getContext', { value: () => mock.gl });
    const doc = parseSceneJson({
      general: { orthogonalprojection: { width: 100, height: 100 } },
      objects: [
        {
          id: 1,
          name: 'layer',
          image: 'materials/base.tex',
        },
      ],
    });
    if (doc.layers[0]) {
      doc.layers[0].effect = { type: 'mask', maskPath: 'materials/mask_vid.tex' };
    }
    const files = new Map<string, Uint8Array>([
      ['materials/base.tex', buildMinimalTexRgba()],
      ['materials/mask_vid.tex', buildMinimalVideoTex()],
    ]);

    const renderer = new WebGl2SceneRenderer(canvas, doc, files);
    expect(createObjectUrlSpy).not.toHaveBeenCalled();
    renderer.dispose();
    expect(mock.calls.deleteTexture).toBe(1);
    expect(mock.calls.deleteBuffer).toBe(2);
    expect(mock.calls.deleteVertexArray).toBe(2);
    expect(mock.calls.deleteProgram).toBe(2);
    expect(revokeObjectUrlSpy).not.toHaveBeenCalled();
  });

  it('skips GL delete calls when context is lost while still revoking layer video URLs', () => {
    const createObjectUrlSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:layer-video');
    const revokeObjectUrlSpy = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => {});
    const pauseSpy = vi
      .spyOn(HTMLMediaElement.prototype, 'pause')
      .mockImplementation(() => {});
    const loadSpy = vi
      .spyOn(HTMLMediaElement.prototype, 'load')
      .mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);

    const mock = createMockGl(true);
    const canvas = document.createElement('canvas');
    Object.defineProperty(canvas, 'getContext', { value: () => mock.gl });
    const doc = parseSceneJson({
      general: { orthogonalprojection: { width: 100, height: 100 } },
      objects: [{ id: 1, name: 'vid', image: 'materials/vid.tex' }],
    });
    const files = new Map<string, Uint8Array>([
      ['materials/vid.tex', buildMinimalVideoTex()],
    ]);

    const renderer = new WebGl2SceneRenderer(canvas, doc, files);
    expect(createObjectUrlSpy).toHaveBeenCalledTimes(1);
    renderer.dispose();

    expect(revokeObjectUrlSpy).toHaveBeenCalledWith('blob:layer-video');
    expect(pauseSpy).toHaveBeenCalled();
    expect(loadSpy).toHaveBeenCalled();
    expect(mock.calls.deleteTexture).toBe(0);
    expect(mock.calls.deleteBuffer).toBe(0);
    expect(mock.calls.deleteVertexArray).toBe(0);
    expect(mock.calls.deleteProgram).toBe(0);
  });

  it('cleans up partial GL allocations if constructor fails on particleProgram or geometry', () => {
    const mock = createMockGl(false);
    let programCount = 0;
    mock.gl.createProgram = () => {
      programCount += 1;
      return programCount === 2 ? null : {};
    };
    const canvas = document.createElement('canvas');
    Object.defineProperty(canvas, 'getContext', { value: () => mock.gl });
    const doc = parseSceneJson({
      general: { orthogonalprojection: { width: 100, height: 100 } },
      objects: [],
    });

    expect(() => new WebGl2SceneRenderer(canvas, doc, new Map())).toThrow(
      /Failed to create WebGL2 program/,
    );
    expect(mock.calls.deleteProgram).toBe(1);
    expect(mock.calls.deleteShader).toBe(4);
  });

  it('guards start/setPaused after dispose and skips video texture upload when hidden', () => {
    const texImageSpy = vi.fn();
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:hidden-video');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);

    const mock = createMockGl(false);
    const fullGl = {
      ...mock.gl,
      BLEND: 17,
      SRC_ALPHA: 18,
      ONE: 19,
      ONE_MINUS_SRC_ALPHA: 20,
      COLOR_BUFFER_BIT: 21,
      TEXTURE0: 22,
      TRIANGLE_STRIP: 23,
      viewport: () => {},
      clearColor: () => {},
      clear: () => {},
      enable: () => {},
      useProgram: () => {},
      getUniformLocation: () => ({}),
      uniform1i: () => {},
      uniform1f: () => {},
      uniform2f: () => {},
      uniform3f: () => {},
      uniform4f: () => {},
      blendFunc: () => {},
      activeTexture: () => {},
      texImage2D: texImageSpy,
      drawArrays: () => {},
    };
    const canvas = document.createElement('canvas');
    Object.defineProperty(canvas, 'getContext', { value: () => fullGl });
    const doc = parseSceneJson({
      general: { orthogonalprojection: { width: 100, height: 100 } },
      objects: [{ id: 1, name: 'vid', image: 'materials/vid.tex' }],
    });
    const files = new Map<string, Uint8Array>([
      ['materials/vid.tex', buildMinimalVideoTex()],
    ]);

    const renderer = new WebGl2SceneRenderer(canvas, doc, files);
    const prevHidden = Object.getOwnPropertyDescriptor(document, 'hidden');
    const prevReadyState = Object.getOwnPropertyDescriptor(
      HTMLMediaElement.prototype,
      'readyState',
    );
    Object.defineProperty(HTMLMediaElement.prototype, 'readyState', {
      value: 2,
      configurable: true,
    });
    try {
      Object.defineProperty(document, 'hidden', { value: false, configurable: true });
      texImageSpy.mockClear();
      renderer.renderFrame(0.2);
      expect(texImageSpy).toHaveBeenCalledTimes(1);

      Object.defineProperty(document, 'hidden', { value: true, configurable: true });
      texImageSpy.mockClear();
      renderer.renderFrame(0.5);
      expect(texImageSpy).not.toHaveBeenCalled();
    } finally {
      if (prevHidden) Object.defineProperty(document, 'hidden', prevHidden);
      else delete (document as unknown as { hidden?: boolean }).hidden;
      if (prevReadyState) {
        Object.defineProperty(HTMLMediaElement.prototype, 'readyState', prevReadyState);
      } else {
        delete (HTMLMediaElement.prototype as unknown as { readyState?: number })
          .readyState;
      }
    }

    renderer.dispose();
    rafSpy.mockClear();
    renderer.setPaused(false);
    renderer.start();
    expect(rafSpy).not.toHaveBeenCalled();
  });
});
