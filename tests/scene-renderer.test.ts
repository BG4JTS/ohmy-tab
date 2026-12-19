import { describe, expect, it } from 'vitest';
import {
  parseSceneJson,
  resolveSceneLayerAsset,
} from '@/wallpapers/pkg/scene-renderer';

const enc = new TextEncoder();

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
