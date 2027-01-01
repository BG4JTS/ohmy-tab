import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import * as wallpaperDb from '@/storage/wallpaper-db';
import {
  checkVideoCodecSupport,
  evaluatePackCondition,
  importLocalDynamicPack,
  normalizeDirectoryFiles,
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
  it('blocks path traversal, encoded traversal, and absolute paths in sanitizePackRelativePath', () => {
    expect(sanitizePackRelativePath('../secret.txt')).toBeNull();
    expect(sanitizePackRelativePath('assets/../../etc/passwd')).toBeNull();
    expect(sanitizePackRelativePath('assets/%2e%2e/escape.js')).toBeNull();
    expect(sanitizePackRelativePath('assets/a%2fb.js')).toBeNull();
    expect(sanitizePackRelativePath('assets/a%5cb.js')).toBeNull();
    expect(sanitizePackRelativePath('assets/%252e%252e/escape.js')).toBeNull();
    expect(sanitizePackRelativePath('assets/%E0%A4%A.js')).toBeNull();
    expect(sanitizePackRelativePath('index.html%00.png')).toBeNull();
    expect(sanitizePackRelativePath('/etc/hosts')).toBeNull();
    expect(sanitizePackRelativePath('C:\\Windows\\System32')).toBeNull();
    expect(sanitizePackRelativePath('assets\\bg\\loop.mp4')).toBe('assets/bg/loop.mp4');
    expect(sanitizePackRelativePath('index.html')).toBe('index.html');
  });

  it('enforces sandbox, CSP meta, ev.source checks, and pagehide cleanup in pack-sandbox.html', () => {
    const html = readFileSync(
      join(process.cwd(), 'public', 'pack-sandbox.html'),
      'utf8',
    );
    expect(html).toContain('sandbox="allow-scripts allow-forms allow-popups"');
    expect(html).toContain('referrerpolicy="no-referrer"');
    expect(html).toContain('http-equiv="Content-Security-Policy"');
    expect(html).toContain('function injectIntoHead(');
    expect(html).toContain('<!--');
    expect(html).toContain('if (ev.source !== window.parent) return;');
    expect(html).toContain('if(e.source!==window.parent)return;');
    expect(html).toContain("window.addEventListener('pagehide', cleanup)");
    expect(html).toContain("window.addEventListener('unload', cleanup)");

    const widgetHtml = readFileSync(
      join(process.cwd(), 'public', 'widget-sandbox.html'),
      'utf8',
    );
    expect(widgetHtml).toContain('function injectIntoHead(');
    expect(widgetHtml).toContain('ALLOWED_WIDGET_TO_HOST_TYPES');
    expect(widgetHtml).toContain("!m.type.startsWith('omt:sandbox:')");
  });

  it('deletes unpacked OPFS pkg directory when saveLibraryWallpaper returns null', async () => {
    const enc = new TextEncoder();
    const magic = enc.encode('PKGV0018');
    const pathBytes = enc.encode('scene.json');
    const payload = enc.encode('{}');
    const total = 4 + 8 + 4 + 4 + pathBytes.length + 4 + 4 + payload.length;
    const buf = new Uint8Array(total);
    const dv = new DataView(buf.buffer);
    let off = 0;
    dv.setUint32(off, 8, true);
    off += 4;
    buf.set(magic, off);
    off += 8;
    dv.setUint32(off, 1, true);
    off += 4;
    dv.setUint32(off, pathBytes.length, true);
    off += 4;
    buf.set(pathBytes, off);
    off += pathBytes.length;
    dv.setUint32(off, 0, true);
    off += 4;
    dv.setUint32(off, payload.length, true);
    off += 4;
    buf.set(payload, off);

    const removeEntry = vi.fn(async () => {});
    const mockDir: FileSystemDirectoryHandle = {
      kind: 'directory',
      name: 'mock',
      getDirectoryHandle: vi.fn(async () => mockDir),
      getFileHandle: vi.fn(async () => ({
        kind: 'file',
        name: 'scene.json',
        createWritable: async () => ({
          write: async () => {},
          close: async () => {},
        }),
      })),
      removeEntry,
    } as unknown as FileSystemDirectoryHandle;

    const prevStorage = Object.getOwnPropertyDescriptor(navigator, 'storage');
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { getDirectory: async () => mockDir },
    });
    const saveSpy = vi
      .spyOn(wallpaperDb, 'saveLibraryWallpaper')
      .mockResolvedValue(null);

    try {
      const res = await importLocalDynamicPack([
        makeInputFile(
          'project.json',
          JSON.stringify({ title: 'Scene Fail', type: 'scene', file: 'scene.pkg' }),
          'application/json',
        ),
        makeInputFile('scene.pkg', buf, 'application/octet-stream'),
      ]);
      expect(res.ok).toBe(false);
      expect(saveSpy).toHaveBeenCalledTimes(1);
      expect(removeEntry).toHaveBeenCalledWith(expect.stringMatching(/^pkg-/), {
        recursive: true,
      });
    } finally {
      saveSpy.mockRestore();
      if (prevStorage) {
        Object.defineProperty(navigator, 'storage', prevStorage);
      } else {
        Object.defineProperty(navigator, 'storage', {
          configurable: true,
          value: undefined,
        });
      }
    }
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

  it('rejects corrupt .pkg archives and strictly blocks .exe binaries while keeping preview fallback', async () => {
    const badPkgBytes = new Uint8Array([0x50, 0x4b, 0x47, 0x31, 0x00, 0x01]);
    const pkgFile = makeInputFile('scene.pkg', badPkgBytes, 'application/octet-stream');

    // Corrupt .pkg -> fails cleanly with error
    const badScene = await importLocalDynamicPack([
      makeInputFile(
        'project.json',
        JSON.stringify({ title: 'Corrupt Scene', type: 'scene', file: 'scene.pkg' }),
        'application/json',
      ),
      pkgFile,
    ]);
    expect(badScene.ok).toBe(false);
    expect(badScene.packType).toBe('scene');
    expect(badScene.error).toMatch(/PKG/i);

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

  it('imports WE video packs with UTF-8 BOM project.json, leading ./ paths, and octet-stream MIME', async () => {
    expect(sanitizePackRelativePath('./loop.mp4')).toBe('loop.mp4');

    const saveSpy = vi.spyOn(wallpaperDb, 'saveLibraryWallpaper').mockResolvedValue({
      id: 'wp-video-test',
      title: 'Cyber City 4K',
      mimeType: 'video/mp4',
      mediaKind: 'video',
      sizeBytes: 12,
      storageBackend: 'opfs',
      opfsPath: 'omt-wallpapers/wp-video-test.bin',
      packType: 'video',
      entryFile: 'loop.mp4',
      createdAt: Date.now(),
    });

    const bomJson = `\uFEFF${JSON.stringify({
      title: 'Cyber City 4K',
      type: 'Video',
      file: './loop.mp4',
      preview: './preview.jpg',
    })}`;
    const res = await importLocalDynamicPack([
      makeInputFile('project.json', bomJson, 'application/json'),
      makeInputFile(
        'loop.mp4',
        new Uint8Array([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32]),
        'application/octet-stream',
      ),
      makeInputFile('preview.jpg', new Uint8Array([0xff, 0xd8, 0xff]), 'image/jpeg'),
    ]);

    expect(res.ok).toBe(true);
    expect(res.packType).toBe('video');
    expect(saveSpy).toHaveBeenCalledTimes(1);
    const savedArg = saveSpy.mock.calls[0]?.[0];
    expect(savedArg?.mediaKind).toBe('video');
    expect(savedArg?.blob.type).toBe('video/mp4');
    saveSpy.mockRestore();
  });

  it('covers folder validation, normalization, property edge cases, and importer error paths (SLOP-P1-09)', async () => {
    expect((await importLocalDynamicPack([])).ok).toBe(false);

    const tooMany = Array.from({ length: 251 }, (_, i) =>
      makeInputFile(`f${i}.txt`, 'x'),
    );
    expect((await importLocalDynamicPack(tooMany)).error).toMatch(/too many files/i);

    const oversized = makeInputFile('big.mp4', new Uint8Array([1]));
    oversized.size = 600 * 1024 * 1024;
    expect((await importLocalDynamicPack([oversized])).error).toMatch(/limit/i);

    expect(
      (await importLocalDynamicPack([makeInputFile('other.txt', 'hi')])).error,
    ).toMatch(/project\.json/i);

    expect(
      (await importLocalDynamicPack([makeInputFile('project.json', '{bad')])).error,
    ).toMatch(/JSON syntax/i);

    expect(
      (await importLocalDynamicPack([makeInputFile('project.json', '[]')])).error,
    ).toMatch(/schema/i);

    // normalizeDirectoryFiles strips common root prefix
    const f1 = new File(['a'], 'project.json', { type: 'application/json' });
    Object.defineProperty(f1, 'webkitRelativePath', { value: 'my-pack/project.json' });
    const f2 = new File(['b'], 'index.html', { type: 'text/html' });
    Object.defineProperty(f2, 'webkitRelativePath', { value: 'my-pack/index.html' });
    const normalized = normalizeDirectoryFiles([f1, f2]);
    expect(normalized.map((f) => f.relativePath)).toEqual([
      'project.json',
      'index.html',
    ]);

    // Unsupported video containers
    expect(checkVideoCodecSupport('video/avi', 'a.avi').supported).toBe(false);
    expect(checkVideoCodecSupport('video/quicktime', 'a.mov').supported).toBe(false);

    // normalizePackProperties edge cases
    const edgeProps = normalizePackProperties({
      __proto__: { type: 'bool', value: true },
      flag: { type: 'bool', text: 'Flag', value: true },
      badSlider: { type: 'slider', text: 'Bad', value: 'not-a-num', min: 2, max: 10 },
      strSlider: { type: 'slider', text: 'Str', value: '4.5' },
      boolCombo: {
        type: 'combo',
        text: 'Toggle',
        options: [{ label: 'Yes', value: true }],
      },
      emptyCombo: { type: 'combo', text: 'Empty', options: [] },
      emptySection: { type: 'text', text: '<div></div>' },
      input: { type: 'textinput', text: 'Label', value: 'abc' },
    });
    expect(edgeProps.some((p) => p.key === 'flag' && p.type === 'bool')).toBe(true);
    expect(edgeProps.find((p) => p.key === 'badSlider')?.value).toBe(2);
    expect(edgeProps.find((p) => p.key === 'strSlider')?.value).toBe(4.5);
    expect(edgeProps.find((p) => p.key === 'boolCombo')?.value).toBe('true');
    expect(edgeProps.some((p) => p.key === 'emptyCombo')).toBe(false);
    expect(edgeProps.some((p) => p.key === 'emptySection')).toBe(false);
    expect(edgeProps.find((p) => p.key === 'input')?.type).toBe('text');

    // Video pack error branches
    expect(
      (
        await importLocalDynamicPack([
          makeInputFile(
            'project.json',
            JSON.stringify({ type: 'video', file: '../bad.mp4' }),
          ),
        ])
      ).error,
    ).toMatch(/invalid or unsafe/i);
    expect(
      (
        await importLocalDynamicPack([
          makeInputFile(
            'project.json',
            JSON.stringify({ type: 'video', file: 'missing.mp4' }),
          ),
        ])
      ).error,
    ).toMatch(/not found/i);
    expect(
      (
        await importLocalDynamicPack([
          makeInputFile('project.json', JSON.stringify({ type: 'video' })),
        ])
      ).error,
    ).toMatch(/No playable MP4/i);
    expect(
      (
        await importLocalDynamicPack([
          makeInputFile(
            'project.json',
            JSON.stringify({ type: 'video', file: 'clip.mkv' }),
          ),
          makeInputFile('clip.mkv', new Uint8Array([1, 2]), 'video/x-matroska'),
        ])
      ).error,
    ).toMatch(/not natively playable/i);

    // Web pack happy path + save failure
    const bundleSpy = vi.spyOn(wallpaperDb, 'saveLocalPackBundle').mockResolvedValue({
      id: 'pack-web-1',
      title: 'Web Pack',
      mimeType: 'text/html',
      mediaKind: 'pack-web',
      sizeBytes: 10,
      storageBackend: 'opfs',
      opfsPath: 'omt-packs/pack-web-1',
      packType: 'web',
      entryFile: 'index.html',
      createdAt: Date.now(),
    });
    const webOk = await importLocalDynamicPack([
      makeInputFile(
        'project.json',
        JSON.stringify({ title: 'Web Pack', type: 'web', file: 'index.html' }),
      ),
      makeInputFile('index.html', '<h1>hi</h1>', 'text/html'),
      makeInputFile('drop.exe', new Uint8Array([0x4d, 0x5a])),
    ]);
    expect(webOk.ok).toBe(true);
    bundleSpy.mockResolvedValueOnce(null);
    const webFail = await importLocalDynamicPack([
      makeInputFile(
        'project.json',
        JSON.stringify({ title: 'Web Fail', type: 'web', file: 'index.html' }),
      ),
      makeInputFile('index.html', '<h1>hi</h1>', 'text/html'),
    ]);
    expect(webFail.ok).toBe(false);
    bundleSpy.mockRestore();

    // Application pack without preview fails cleanly
    expect(
      (
        await importLocalDynamicPack([
          makeInputFile(
            'project.json',
            JSON.stringify({ title: 'App Only', type: 'application', file: 'run.exe' }),
          ),
        ])
      ).error,
    ).toMatch(/No plaintext preview/i);

    // Standalone corrupt .pkg import fails cleanly
    expect(
      (
        await importLocalDynamicPack([
          makeInputFile('broken.pkg', new Uint8Array([1, 2, 3, 4])),
        ])
      ).ok,
    ).toBe(false);
  });
});
