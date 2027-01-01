import { deflateRawSync } from 'node:zlib';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  deleteLocalWidgetPack,
  extractZipArchive,
  importJsWidgetFile,
  importLocalWidgetFile,
  importLocalWidgetFiles,
  importZipWidgetFile,
  isAllowedWidgetExtension,
  LOCAL_WIDGET_PACK_UPDATED_EVENT,
  loadLocalWidgetPackFiles,
  MAX_WIDGET_PACK_BYTES,
  reloadLocalWidgetPack,
  sanitizeWidgetPackPath,
  type WidgetPackInputFile,
} from '@/widgets/sandbox/widget-pack-importer';

function makeValidManifest(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    schemaVersion: 2,
    id: 'demo-local-clock',
    version: '1.0.0',
    name: { en: 'Demo Clock', zh: '演示时钟' },
    description: { en: 'A local test widget.', zh: '本地测试控件。' },
    author: 'Local Dev',
    category: 'time',
    defaultSize: '2x2',
    supportedSizes: ['2x1', '2x2'],
    surfaceStyle: 'card',
    themeMode: 'adaptive',
    source: {
      kind: 'local-pack',
      packId: 'placeholder',
      entryFile: 'index.html',
    },
    permissions: {
      storage: true,
      domains: [],
    },
    ...overrides,
  };
}

function makeInputFile(
  relativePath: string,
  content: string | Uint8Array,
  type = 'text/plain',
): WidgetPackInputFile {
  const bytes =
    typeof content === 'string'
      ? new TextEncoder().encode(content)
      : new Uint8Array(content);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type });
  if (typeof blob.text !== 'function') {
    Object.defineProperty(blob, 'text', {
      value: async () =>
        typeof content === 'string' ? content : new TextDecoder().decode(bytes),
    });
  }
  if (typeof blob.arrayBuffer !== 'function') {
    Object.defineProperty(blob, 'arrayBuffer', {
      value: async () =>
        bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength),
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

/**
 * Builds a valid ZIP archive buffer (STORE method 0 or DEFLATE method 8).
 */
function buildZipArchive(
  entries: Array<{ name: string; data: Uint8Array; compress?: boolean }>,
): ArrayBuffer {
  const enc = new TextEncoder();
  const localParts: Uint8Array[] = [];
  const cdParts: Uint8Array[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBytes = enc.encode(entry.name);
    const method = entry.compress ? 8 : 0;
    const compData = entry.compress
      ? new Uint8Array(deflateRawSync(entry.data))
      : entry.data;

    // Local File Header (30 bytes + name)
    const lfh = new Uint8Array(30 + nameBytes.length);
    const lv = new DataView(lfh.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint16(4, 20, true);
    lv.setUint16(8, method, true);
    lv.setUint32(18, compData.byteLength, true);
    lv.setUint32(22, entry.data.byteLength, true);
    lv.setUint16(26, nameBytes.length, true);
    lfh.set(nameBytes, 30);

    // Central Directory Header (46 bytes + name)
    const cdh = new Uint8Array(46 + nameBytes.length);
    const cv = new DataView(cdh.buffer);
    cv.setUint32(0, 0x02014b50, true);
    cv.setUint16(4, 20, true);
    cv.setUint16(6, 20, true);
    cv.setUint16(10, method, true);
    cv.setUint32(20, compData.byteLength, true);
    cv.setUint32(24, entry.data.byteLength, true);
    cv.setUint16(28, nameBytes.length, true);
    cv.setUint32(42, offset, true);
    cdh.set(nameBytes, 46);

    localParts.push(lfh, compData);
    cdParts.push(cdh);
    offset += lfh.byteLength + compData.byteLength;
  }

  const cdOffset = offset;
  const cdSize = cdParts.reduce((s, p) => s + p.byteLength, 0);

  // End of Central Directory (22 bytes)
  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, entries.length, true);
  ev.setUint16(10, entries.length, true);
  ev.setUint32(12, cdSize, true);
  ev.setUint32(16, cdOffset, true);

  const totalSize = cdOffset + cdSize + 22;
  const out = new Uint8Array(totalSize);
  let pos = 0;
  for (const p of [...localParts, ...cdParts, eocd]) {
    out.set(p, pos);
    pos += p.byteLength;
  }
  return out.buffer;
}

/**
 * Lightweight in-memory OPFS mock for testing `/local-widgets/<packId>/` reads & writes.
 */
function createMockOpfs() {
  interface MemDir {
    dirs: Map<string, MemDir>;
    files: Map<string, Blob>;
  }
  const root: MemDir = { dirs: new Map(), files: new Map() };

  function wrapDir(node: MemDir): FileSystemDirectoryHandle {
    return {
      kind: 'directory',
      name: 'mock',
      async getDirectoryHandle(name: string, opts?: { create?: boolean }) {
        let child = node.dirs.get(name);
        if (!child) {
          if (!opts?.create) throw new Error(`Missing dir ${name}`);
          child = { dirs: new Map(), files: new Map() };
          node.dirs.set(name, child);
        }
        return wrapDir(child);
      },
      async getFileHandle(name: string, opts?: { create?: boolean }) {
        if (!node.files.has(name) && !opts?.create) {
          throw new Error(`Missing file ${name}`);
        }
        return {
          kind: 'file',
          name,
          async createWritable() {
            let written: Blob = new Blob([]);
            return {
              async write(data: Blob) {
                written = data;
              },
              async close() {
                node.files.set(name, written);
              },
            };
          },
          async getFile() {
            const f = node.files.get(name);
            if (!f) throw new Error(`Missing file ${name}`);
            return f;
          },
        } as unknown as FileSystemFileHandle;
      },
      async removeEntry(name: string) {
        node.dirs.delete(name);
        node.files.delete(name);
      },
    } as unknown as FileSystemDirectoryHandle;
  }

  return { root, handle: wrapDir(root) };
}

/**
 * Lightweight in-memory IndexedDB mock for verifying IDB fallback when OPFS is absent.
 */
function createMockIndexedDb() {
  const stores = new Map<string, Map<string, unknown>>();
  const ensureStore = (name: string) => {
    let s = stores.get(name);
    if (!s) {
      s = new Map();
      stores.set(name, s);
    }
    return s;
  };

  const fakeIdb = {
    open() {
      const req: Record<string, unknown> = {};
      const db = {
        objectStoreNames: {
          contains: (name: string) => stores.has(name),
        },
        createObjectStore: (name: string) => {
          ensureStore(name);
        },
        transaction: (storeName: string) => {
          const map = ensureStore(storeName);
          const tx: Record<string, unknown> = {
            objectStore: () => ({
              put: (val: unknown, key?: string) => {
                const k = key ?? String((val as { packId?: string }).packId ?? '');
                map.set(k, val);
                queueMicrotask(() => (tx.oncomplete as (() => void) | undefined)?.());
              },
              get: (key: string) => {
                const getReq: Record<string, unknown> = { result: map.get(key) };
                queueMicrotask(() =>
                  (getReq.onsuccess as (() => void) | undefined)?.(),
                );
                return getReq;
              },
              getAll: () => {
                const getAllReq: Record<string, unknown> = {
                  result: Array.from(map.values()),
                };
                queueMicrotask(() =>
                  (getAllReq.onsuccess as (() => void) | undefined)?.(),
                );
                return getAllReq;
              },
              delete: (key: string) => {
                map.delete(key);
                queueMicrotask(() => (tx.oncomplete as (() => void) | undefined)?.());
              },
            }),
          };
          return tx;
        },
        close: () => {},
      };
      req.result = db;
      queueMicrotask(() => {
        (req.onupgradeneeded as (() => void) | undefined)?.();
        (req.onsuccess as (() => void) | undefined)?.();
      });
      return req;
    },
  };

  return { stores, fakeIdb };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('Local Widget Pack Importer & L3 Storage (V040-P3-01)', () => {
  it('blocks path traversal, absolute paths, drive prefixes, and encoded dots', () => {
    expect(sanitizeWidgetPackPath('../secret.js')).toBeNull();
    expect(sanitizeWidgetPackPath('assets/../../etc/passwd')).toBeNull();
    expect(sanitizeWidgetPackPath('/etc/hosts')).toBeNull();
    expect(sanitizeWidgetPackPath('C:\\Windows\\win.ini')).toBeNull();
    expect(sanitizeWidgetPackPath('sub/%2e%2e/escape.js')).toBeNull();
    expect(sanitizeWidgetPackPath('index.html\0.png')).toBeNull();
    expect(sanitizeWidgetPackPath('assets\\styles\\main.css')).toBe(
      'assets/styles/main.css',
    );
    expect(sanitizeWidgetPackPath('index.html')).toBe('index.html');
  });

  it('enforces strict file extension allowlist', () => {
    expect(isAllowedWidgetExtension('index.html')).toBe(true);
    expect(isAllowedWidgetExtension('assets/app.js')).toBe(true);
    expect(isAllowedWidgetExtension('assets/font.woff2')).toBe(true);
    expect(isAllowedWidgetExtension('evil.exe')).toBe(false);
    expect(isAllowedWidgetExtension('script.sh')).toBe(false);
    expect(isAllowedWidgetExtension('scene.pkg')).toBe(false);
    expect(isAllowedWidgetExtension('README')).toBe(false);
  });

  it('rejects path traversal, disallowed extensions, oversize packs, and invalid manifests', async () => {
    const traversalRes = await importLocalWidgetFiles([
      makeInputFile(
        'manifest.json',
        JSON.stringify(makeValidManifest()),
        'application/json',
      ),
      makeInputFile('../escape.js', 'alert(1)', 'application/javascript'),
    ]);
    expect(traversalRes.ok).toBe(false);
    expect(traversalRes.error).toMatch(/path traversal/i);

    const badExtRes = await importLocalWidgetFiles([
      makeInputFile(
        'manifest.json',
        JSON.stringify(makeValidManifest()),
        'application/json',
      ),
      makeInputFile('index.html', '<h1>Hi</h1>', 'text/html'),
      makeInputFile('payload.exe', new Uint8Array([0x4d, 0x5a])),
    ]);
    expect(badExtRes.ok).toBe(false);
    expect(badExtRes.error).toMatch(/disallowed file extension/i);

    const oversizeFile = makeInputFile('index.html', '<h1>Big</h1>', 'text/html');
    oversizeFile.size = MAX_WIDGET_PACK_BYTES + 1;
    const oversizeRes = await importLocalWidgetFiles([
      makeInputFile(
        'manifest.json',
        JSON.stringify(makeValidManifest()),
        'application/json',
      ),
      oversizeFile,
    ]);
    expect(oversizeRes.ok).toBe(false);
    expect(oversizeRes.error).toMatch(/10 MB/i);

    const missingManifest = await importLocalWidgetFiles([
      makeInputFile('index.html', '<h1>No manifest</h1>', 'text/html'),
    ]);
    expect(missingManifest.ok).toBe(false);
    expect(missingManifest.error).toMatch(/manifest\.json/i);

    const protoPolluted = await importLocalWidgetFiles([
      makeInputFile(
        'manifest.json',
        '{"__proto__":{"polluted":true},"schemaVersion":2}',
        'application/json',
      ),
      makeInputFile('index.html', '<h1>Hi</h1>', 'text/html'),
    ]);
    expect(protoPolluted.ok).toBe(false);
    expect(protoPolluted.error).toMatch(/prototype/i);

    const missingEntry = await importLocalWidgetFiles([
      makeInputFile(
        'manifest.json',
        JSON.stringify(makeValidManifest()),
        'application/json',
      ),
    ]);
    expect(missingEntry.ok).toBe(false);
    expect(missingEntry.error).toMatch(/entryFile/i);

    const invalidSchema = await importLocalWidgetFiles([
      makeInputFile(
        'manifest.json',
        JSON.stringify(makeValidManifest({ schemaVersion: 1 })),
        'application/json',
      ),
      makeInputFile('index.html', '<h1>Hi</h1>', 'text/html'),
    ]);
    expect(invalidSchema.ok).toBe(false);
    expect(invalidSchema.error).toMatch(/manifest\.json/i);
  });

  it('stores and loads local widget packs in OPFS /local-widgets/<packId>/', async () => {
    const opfs = createMockOpfs();
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { getDirectory: async () => opfs.handle },
    });

    const res = await importLocalWidgetFiles([
      makeInputFile(
        'manifest.json',
        JSON.stringify(makeValidManifest()),
        'application/json',
      ),
      makeInputFile('index.html', '<h1>OPFS Widget</h1>', 'text/html'),
      makeInputFile('assets/app.js', 'console.log("ok")', 'application/javascript'),
    ]);

    expect(res.ok).toBe(true);
    expect(res.meta?.storageBackend).toBe('opfs');
    expect(res.meta?.opfsPath).toBe(`local-widgets/${res.meta?.packId}`);

    const packId = res.meta?.packId ?? '';
    const loaded = await loadLocalWidgetPackFiles(packId);
    expect(loaded).not.toBeNull();
    expect(loaded?.map((f) => f.path).sort()).toEqual([
      'assets/app.js',
      'index.html',
      'manifest.json',
    ]);
    const htmlFile = loaded?.find((f) => f.path === 'index.html');
    expect(new TextDecoder().decode(htmlFile?.data)).toBe('<h1>OPFS Widget</h1>');

    await deleteLocalWidgetPack(packId);
    expect(await loadLocalWidgetPackFiles(packId)).toBeNull();
  });

  it('falls back seamlessly to IndexedDB when OPFS is unavailable', async () => {
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: undefined,
    });
    const { fakeIdb } = createMockIndexedDb();
    vi.stubGlobal('indexedDB', fakeIdb);

    const res = await importLocalWidgetFiles([
      makeInputFile(
        'manifest.json',
        JSON.stringify(makeValidManifest()),
        'application/json',
      ),
      makeInputFile('index.html', '<h1>IDB Fallback</h1>', 'text/html'),
    ]);

    expect(res.ok).toBe(true);
    expect(res.meta?.storageBackend).toBe('idb');
    const packId = res.meta?.packId ?? '';
    const loaded = await loadLocalWidgetPackFiles(packId);
    expect(loaded).toHaveLength(2);
    const htmlFile = loaded?.find((f) => f.path === 'index.html');
    expect(new TextDecoder().decode(htmlFile?.data)).toBe('<h1>IDB Fallback</h1>');
  });

  it('extracts and imports standard .zip archives (STORE + DEFLATE) and supports reloadLocalWidgetPack', async () => {
    const opfs = createMockOpfs();
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { getDirectory: async () => opfs.handle },
    });

    const enc = new TextEncoder();
    const zipBuf = buildZipArchive([
      {
        name: 'my-widget/manifest.json',
        data: enc.encode(JSON.stringify(makeValidManifest())),
        compress: false,
      },
      {
        name: 'my-widget/index.html',
        data: enc.encode('<h1>V1 Compressed</h1>'),
        compress: true,
      },
    ]);

    const extracted = await extractZipArchive(zipBuf);
    expect(extracted.ok).toBe(true);
    if (extracted.ok) {
      expect(extracted.files.map((f) => f.relativePath).sort()).toEqual([
        'index.html',
        'manifest.json',
      ]);
    }

    const zipBlob = new Blob([zipBuf], { type: 'application/zip' });
    const imported = await importZipWidgetFile(zipBlob);
    expect(imported.ok).toBe(true);
    const packId = imported.meta?.packId ?? '';

    const events: string[] = [];
    const listener = (e: Event) => {
      events.push((e as CustomEvent<{ packId: string }>).detail.packId);
    };
    window.addEventListener(LOCAL_WIDGET_PACK_UPDATED_EVENT, listener);

    // Reload with v2 archive preserving packId
    const zipV2 = buildZipArchive([
      {
        name: 'manifest.json',
        data: enc.encode(JSON.stringify(makeValidManifest({ version: '1.1.0' }))),
        compress: true,
      },
      {
        name: 'index.html',
        data: enc.encode('<h1>V2 Reloaded</h1>'),
        compress: true,
      },
    ]);
    const reloaded = await reloadLocalWidgetPack(packId, new Blob([zipV2]));
    window.removeEventListener(LOCAL_WIDGET_PACK_UPDATED_EVENT, listener);

    expect(reloaded.ok).toBe(true);
    expect(reloaded.meta?.packId).toBe(packId);
    expect(reloaded.manifest?.version).toBe('1.1.0');
    expect(events).toEqual([packId]);

    const loaded = await loadLocalWidgetPackFiles(packId);
    const htmlFile = loaded?.find((f) => f.path === 'index.html');
    expect(new TextDecoder().decode(htmlFile?.data)).toBe('<h1>V2 Reloaded</h1>');
  });

  it('imports single-file .js / .mjs widgets with static metadata headers and validates permissions', async () => {
    const opfs = createMockOpfs();
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { getDirectory: async () => opfs.handle },
    });

    const jsSource = `// ==OhMyTabWidget==
// @id          quick-clock
// @name        Quick Clock
// @name:zh     极速时钟
// @size        2x2
// @sizes       2x1, 2x2, 4x2
// @surface     frameless
// @theme       custom
// @storage     true
// @domain      api.github.com
// ==/OhMyTabWidget==

const el = document.getElementById('app');
el.textContent = 'Hello JS Widget';
`;
    const jsFile = new File([jsSource], 'quick-clock.js', {
      type: 'application/javascript',
    });
    const res = await importLocalWidgetFile(jsFile);
    expect(res.ok).toBe(true);
    expect(res.manifest?.id).toBe('quick-clock');
    expect(res.manifest?.name).toEqual({ en: 'Quick Clock', zh: '极速时钟' });
    expect(res.manifest?.surfaceStyle).toBe('frameless');
    expect(res.manifest?.themeMode).toBe('custom');
    expect(res.manifest?.permissions).toEqual({
      storage: true,
      domains: ['api.github.com'],
    });

    const packId = res.meta?.packId ?? '';
    const loaded = await loadLocalWidgetPackFiles(packId);
    expect(loaded?.map((f) => f.path).sort()).toEqual([
      'index.html',
      'manifest.json',
      'widget.js',
    ]);
    const wrapperHtml = new TextDecoder().decode(
      loaded?.find((f) => f.path === 'index.html')?.data,
    );
    expect(wrapperHtml).toContain('window.omt');
    expect(wrapperHtml).toContain('if (ev.source !== window.parent) return;');
    expect(wrapperHtml).toContain("emit('resize', m.payload ?? m);");
    expect(wrapperHtml).toContain('[OhMyTab Widget] Listener error');
    expect(wrapperHtml).toContain('./widget.js');

    // Rejects unsafe wildcard/localhost domains declared in JS header
    const badJs = `// ==OhMyTabWidget==
// @id     bad-net
// @domain *
// ==/OhMyTabWidget==
console.log('nope');`;
    const badRes = await importJsWidgetFile(
      new File([badJs], 'bad-net.js', { type: 'application/javascript' }),
    );
    expect(badRes.ok).toBe(false);
    expect(badRes.error).toMatch(/domains/i);
  });

  it('rejects Zip Slip traversal paths directly inside extractZipArchive (RT-SEC-07)', async () => {
    const enc = new TextEncoder();
    for (const maliciousPath of [
      '../../evil.js',
      '/etc/passwd',
      'C:\\Windows\\evil.js',
      '%2e%2e/escape.js',
    ]) {
      const zipBuf = buildZipArchive([
        { name: maliciousPath, data: enc.encode('alert(1)') },
      ]);
      const extracted = await extractZipArchive(zipBuf);
      expect(extracted.ok, `Expected ${maliciousPath} to be rejected`).toBe(false);
      if (!extracted.ok) {
        expect(extracted.error).toMatch(/Unsafe or invalid path/i);
      }
    }
  });
});
