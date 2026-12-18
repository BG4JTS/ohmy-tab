import { describe, expect, it } from 'vitest';
import {
  parsePkgIndex,
  sanitizePkgEntryPath,
  unpackPkgToMap,
} from '@/wallpapers/pkg/pkg-unpacker';
import {
  ParticleEmitterSystem,
  parseParticleJson,
} from '@/wallpapers/pkg/scene-particles';
import { analyzeSceneScript } from '@/wallpapers/pkg/scene-script-bridge';

function buildSyntheticPkg(
  version: string,
  entries: Array<{ path: string; data: Uint8Array }>,
): Uint8Array {
  const enc = new TextEncoder();
  const verBytes = enc.encode(version);
  const encodedNames = entries.map((e) => enc.encode(e.path));

  let headerLen = 4 + verBytes.length + 4;
  for (const name of encodedNames) {
    headerLen += 4 + name.length + 8;
  }
  let payloadLen = 0;
  for (const e of entries) payloadLen += e.data.length;

  const out = new Uint8Array(headerLen + payloadLen);
  const view = new DataView(out.buffer);
  let cursor = 0;

  view.setUint32(cursor, verBytes.length, true);
  cursor += 4;
  out.set(verBytes, cursor);
  cursor += verBytes.length;

  view.setUint32(cursor, entries.length, true);
  cursor += 4;

  let dataOffset = 0;
  for (let i = 0; i < entries.length; i += 1) {
    const name = encodedNames[i];
    const entry = entries[i];
    if (!name || !entry) continue;
    const data = entry.data;
    view.setUint32(cursor, name.length, true);
    cursor += 4;
    out.set(name, cursor);
    cursor += name.length;
    view.setUint32(cursor, dataOffset, true);
    view.setUint32(cursor + 4, data.length, true);
    cursor += 8;
    dataOffset += data.length;
  }

  for (const e of entries) {
    out.set(e.data, cursor);
    cursor += e.data.length;
  }

  return out;
}

describe('PKG Unpacker, Particles & SceneScript Guardrails', () => {
  it('unpacks PKGV0001-PKGV0022 archives and produces accurate diagnostics', () => {
    const enc = new TextEncoder();
    const pkg = buildSyntheticPkg('PKGV0022', [
      { path: 'scene.json', data: enc.encode('{"objects":[]}') },
      { path: 'materials/bg.tex', data: new Uint8Array([1, 2, 3, 4]) },
      { path: 'particles/snow.json', data: enc.encode('{"maxcount":64}') },
      { path: 'models/hero.mdl', data: new Uint8Array([9, 8, 7]) },
      { path: 'sounds/wind.ogg', data: new Uint8Array([5, 6]) },
      { path: 'evil/payload.exe', data: new Uint8Array([0x4d, 0x5a]) },
    ]);

    const { index, files } = unpackPkgToMap(pkg);
    expect(index.version).toBe('PKGV0022');
    expect(index.diagnostics.hasSceneJson).toBe(true);
    expect(index.diagnostics.texCount).toBe(1);
    expect(index.diagnostics.hasParticles).toBe(true);
    expect(index.diagnostics.hasAudio).toBe(true);
    expect(index.diagnostics.has3dModels).toBe(true);
    expect(index.diagnostics.mdlFiles).toEqual(['models/hero.mdl']);
    expect(index.diagnostics.skippedExecutables).toBe(1);
    expect(files.has('evil/payload.exe')).toBe(false);
    expect(new TextDecoder().decode(files.get('scene.json'))).toBe('{"objects":[]}');
  });

  it('blocks path traversal entries and unsupported magic versions', () => {
    expect(sanitizePkgEntryPath('../outside.txt')).toBeNull();
    expect(sanitizePkgEntryPath('/etc/passwd')).toBeNull();
    expect(sanitizePkgEntryPath('bin/run.ps1')).toBeNull();
    expect(sanitizePkgEntryPath('materials/bg.tex')).toBe('materials/bg.tex');

    const traversalPkg = buildSyntheticPkg('PKGV0015', [
      { path: '../escape.json', data: new Uint8Array([1, 2]) },
    ]);
    expect(() => parsePkgIndex(traversalPkg)).toThrow(/path traversal/i);

    const badMagicPkg = buildSyntheticPkg('PKGV0099', []);
    expect(() => parsePkgIndex(badMagicPkg)).toThrow(/Unsupported PKG version/i);
  });

  it('steps 2D particle emitter with gravity, fade, and audio reactivity', () => {
    const cfg = parseParticleJson({
      maxcount: 32,
      audioprocessing: true,
      emitter: [{ rate: 20, origin: '500 500', distancemax: '100 100' }],
      operator: [
        { name: 'movement', gravity: '0 -10' },
        { name: 'alphafade', fadeintime: 0.2, fadeouttime: 0.8 },
      ],
    });
    const sys = new ParticleEmitterSystem(cfg, () => 0.5);
    const spectrum = new Array<number>(128).fill(0.8);
    sys.step(0.1, spectrum);
    expect(sys.particles.length).toBeGreaterThan(0);
    const buf = sys.packVertexBuffer();
    expect(buf.length).toBe(sys.particles.length * 4);
  });

  it('analyzes SceneScript and blocks network/extension globals', () => {
    const safe = analyzeSceneScript(
      'export function update(v) { return v + Math.sin(engine.runtime); }',
    );
    expect(safe.safe).toBe(true);

    const unsafe = analyzeSceneScript(
      'export function update(v) { fetch("https://evil.test"); return v; }',
    );
    expect(unsafe.safe).toBe(false);
    expect(unsafe.blockedTokens).toContain('fetch');
  });
});
