import { describe, expect, it, vi } from 'vitest';
import {
  checkVideoCodecSupport,
  evaluatePackCondition,
  importLocalDynamicPack,
  normalizePackProperties,
  type PackInputFile,
  sanitizePackRelativePath,
  stripPackLabelHtml,
} from '@/wallpapers/pack-importer';
import {
  postPackGeneralProperties,
  postPackLoad,
  postPackPause,
  postPackPointer,
  postPackProperties,
} from '@/wallpapers/pack-sandbox-runtime';

function makeInputFile(
  relativePath: string,
  content: string | Uint8Array,
  type = 'text/plain',
): PackInputFile {
  const bytes =
    typeof content === 'string'
      ? new TextEncoder().encode(content)
      : new Uint8Array(content);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type });
  // Ensure `.text()` works consistently across jsdom/Node versions
  if (typeof blob.text !== 'function') {
    Object.defineProperty(blob, 'text', {
      value: async () =>
        typeof content === 'string' ? content : new TextDecoder().decode(bytes),
    });
  }
  return {
    relativePath,
    file: blob,
    name: relativePath.split('/').pop() ?? relativePath,
    type,
    size: blob.size,
  };
}

describe('Phase 3: Local Dynamic Wallpaper Pack Importer & MV3 Sandbox', () => {
  it('blocks path traversal and absolute paths in sanitizePackRelativePath', () => {
    expect(sanitizePackRelativePath('../secret.txt')).toBeNull();
    expect(sanitizePackRelativePath('assets/../../etc/passwd')).toBeNull();
    expect(sanitizePackRelativePath('/etc/hosts')).toBeNull();
    expect(sanitizePackRelativePath('C:\\Windows\\System32')).toBeNull();
    expect(sanitizePackRelativePath('assets\\bg\\loop.mp4')).toBe('assets/bg/loop.mp4');
    expect(sanitizePackRelativePath('index.html')).toBe('index.html');
  });

  it('rejects packs containing path traversal entries before reading project.json', async () => {
    const res = await importLocalDynamicPack([
      makeInputFile('project.json', JSON.stringify({ title: 'Bad', type: 'web' })),
      makeInputFile('../escape.js', 'alert(1)', 'application/javascript'),
    ]);
    expect(res.ok).toBe(false);
    expect(res.error).toMatch(/path traversal/i);
  });

  it('rejects unsupported video containers (MKV/AVI) with clear guidance', () => {
    expect(checkVideoCodecSupport('video/x-matroska', 'clip.mkv').supported).toBe(
      false,
    );
    expect(checkVideoCodecSupport('video/mp4', 'loop.mp4').supported).toBe(true);
    expect(checkVideoCodecSupport('video/webm', 'loop.webm').supported).toBe(true);
  });

  it('never parses .pkg or .exe for scene/application packs and extracts plaintext preview only', async () => {
    const pkgBytes = new Uint8Array([0x50, 0x4b, 0x47, 0x31, 0x00, 0x01]);
    const pkgFile = makeInputFile('scene.pkg', pkgBytes, 'application/octet-stream');
    const pkgReadSpy = vi.spyOn(pkgFile.file, 'arrayBuffer');

    // Scene pack WITHOUT preview image -> cleanly fails without touching .pkg
    const noPreview = await importLocalDynamicPack([
      makeInputFile(
        'project.json',
        JSON.stringify({ title: 'Closed Scene', type: 'scene', file: 'scene.pkg' }),
        'application/json',
      ),
      pkgFile,
    ]);
    expect(noPreview.ok).toBe(false);
    expect(noPreview.packType).toBe('scene');
    expect(noPreview.error).toMatch(/\.pkg/i);
    expect(pkgReadSpy).not.toHaveBeenCalled();

    // Application pack WITH .exe and plaintext preview.jpg -> never reads .exe
    const exeFile = makeInputFile('app.exe', new Uint8Array([0x4d, 0x5a]));
    const exeSpy = vi.spyOn(exeFile.file, 'arrayBuffer');
    const appWithPreview = await importLocalDynamicPack([
      makeInputFile(
        'project.json',
        JSON.stringify({
          title: 'Native App Pack',
          type: 'application',
          file: 'app.exe',
          preview: 'preview.jpg',
        }),
        'application/json',
      ),
      exeFile,
      makeInputFile('preview.jpg', new Uint8Array([0xff, 0xd8, 0xff]), 'image/jpeg'),
    ]);
    expect(exeSpy).not.toHaveBeenCalled();
    // In jsdom without IndexedDB, saveLibraryWallpaper returns null; verify packType routing & zero .exe reads
    expect(appWithPreview.packType).toBe('application');
  });

  it('validates web pack entry HTML and skips forbidden .pkg/.exe binaries', async () => {
    const missingEntry = await importLocalDynamicPack([
      makeInputFile(
        'project.json',
        JSON.stringify({ title: 'Web Pack', type: 'web', file: 'missing.html' }),
        'application/json',
      ),
    ]);
    expect(missingEntry.ok).toBe(false);
    expect(missingEntry.error).toMatch(/not found/i);

    const invalidExt = await importLocalDynamicPack([
      makeInputFile(
        'project.json',
        JSON.stringify({ title: 'Web Pack', type: 'web', file: 'script.exe' }),
        'application/json',
      ),
    ]);
    expect(invalidExt.ok).toBe(false);
    expect(invalidExt.error).toMatch(/HTML/i);
  });

  it('sends Transferable ArrayBuffers and control messages via pack-sandbox-runtime', () => {
    const postMessage = vi.fn();
    const fakeWindow = { postMessage } as unknown as Window;
    const htmlBuf = new TextEncoder().encode('<h1>Hello</h1>').buffer;

    postPackLoad(
      fakeWindow,
      'index.html',
      [{ path: 'index.html', mimeType: 'text/html', data: htmlBuf }],
      { speed: 2, glow: true },
    );

    expect(postMessage).toHaveBeenCalledTimes(1);
    const [payload, origin, transfer] = postMessage.mock.calls[0] as [
      {
        type: string;
        entryFile: string;
        files: unknown[];
        properties: Record<string, unknown>;
      },
      string,
      Transferable[],
    ];
    expect(payload.type).toBe('omt:pack:load');
    expect(payload.entryFile).toBe('index.html');
    expect(payload.properties).toEqual({ speed: 2, glow: true });
    expect(origin).toBe('*');
    expect(transfer).toHaveLength(1);

    postPackProperties(fakeWindow, { speed: 5 });
    expect(postMessage).toHaveBeenLastCalledWith(
      { type: 'omt:pack:properties', properties: { speed: 5 } },
      '*',
    );

    postPackPause(fakeWindow, true);
    expect(postMessage).toHaveBeenLastCalledWith(
      { type: 'omt:pack:pause', paused: true },
      '*',
    );

    postPackPointer(fakeWindow, { kind: 'move', x: 320, y: 180, buttons: 0 });
    expect(postMessage).toHaveBeenLastCalledWith(
      { type: 'omt:pack:pointer', kind: 'move', x: 320, y: 180, buttons: 0 },
      '*',
    );

    postPackGeneralProperties(fakeWindow, { fps: 60 });
    expect(postMessage).toHaveBeenLastCalledWith(
      { type: 'omt:pack:general', properties: { fps: 60 } },
      '*',
    );
  });

  it('parses combo, section headers, order sorting, HTML labels, and visibility conditions', () => {
    expect(stripPackLabelHtml('<h4>Audio &amp; Glow</h4><br/>Settings')).toBe(
      'Audio & Glow Settings',
    );

    const specs = normalizePackProperties({
      accent: {
        type: 'color',
        text: '<b>Accent</b>',
        value: '0.1 0.5 0.9',
        order: 20,
      },
      header_audio: {
        type: 'text',
        text: '<h4>Visualizer</h4>',
        order: 1,
      },
      mode: {
        type: 'combo',
        text: 'Render Mode',
        value: 2,
        order: 10,
        options: [
          { label: 'Bars', value: 1 },
          { label: '<b>Wave</b>', value: 2 },
        ],
      },
      gain: {
        type: 'slider',
        text: 'Gain',
        value: 1.5,
        min: 0,
        max: 3,
        precision: 2,
        order: 15,
        condition: 'mode.value == 2',
      },
    });

    expect(specs.map((s) => s.key)).toEqual(['header_audio', 'mode', 'gain', 'accent']);
    expect(specs[0]?.type).toBe('section');
    expect(specs[0]?.label).toBe('Visualizer');
    expect(specs[1]?.type).toBe('combo');
    expect(specs[1]?.options).toEqual([
      { label: 'Bars', value: 1 },
      { label: 'Wave', value: 2 },
    ]);
    expect(specs[2]?.step).toBeCloseTo(0.01);

    expect(evaluatePackCondition('mode.value == 2', { mode: 2 })).toBe(true);
    expect(evaluatePackCondition('mode.value == 2', { mode: 1 })).toBe(false);
    expect(
      evaluatePackCondition('!muted.value && mode.value != 0', {
        muted: false,
        mode: 2,
      }),
    ).toBe(true);
    expect(
      evaluatePackCondition('!muted.value && mode.value != 0', {
        muted: true,
        mode: 2,
      }),
    ).toBe(false);
  });
});
