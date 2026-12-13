import * as v from 'valibot';
import {
  hasPrototypePollutionKey,
  isSafeRelativeEntryFile,
  type SandboxedWidgetManifest,
  SandboxedWidgetManifestSchema,
} from '@/marketplace/registry-schema';
import {
  buildJsWidgetWrapperHtml,
  buildManifestFromJsSource,
} from './js-widget-parser';
import {
  deleteLocalWidgetPack,
  getLocalWidgetPackMeta,
  isWidgetOpfsAvailable,
  LOCAL_WIDGET_PACK_UPDATED_EVENT,
  type LocalWidgetPackMeta,
  listLocalWidgetPacks,
  loadLocalWidgetPackFiles,
  notifyLocalWidgetPackUpdated,
  type StoredWidgetPackFile,
  saveLocalWidgetPack,
} from './widget-pack-storage';
import { extractZipArchiveEntries, stripCommonRootPrefix } from './zip-extractor';

export {
  deleteLocalWidgetPack,
  getLocalWidgetPackMeta,
  isWidgetOpfsAvailable,
  LOCAL_WIDGET_PACK_UPDATED_EVENT,
  type LocalWidgetPackMeta,
  listLocalWidgetPacks,
  loadLocalWidgetPackFiles,
  type StoredWidgetPackFile,
};

export const MAX_WIDGET_PACK_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_WIDGET_PACK_FILES = 150;

const MIME_BY_EXT: Record<string, string> = {
  html: 'text/html',
  htm: 'text/html',
  js: 'application/javascript',
  mjs: 'application/javascript',
  css: 'text/css',
  json: 'application/json',
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  woff: 'font/woff',
  woff2: 'font/woff2',
  ttf: 'font/ttf',
  otf: 'font/otf',
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
  wasm: 'application/wasm',
  txt: 'text/plain',
  md: 'text/markdown',
};

export const ALLOWED_WIDGET_EXTENSIONS = new Set(Object.keys(MIME_BY_EXT));

export interface WidgetPackInputFile {
  relativePath: string;
  file: Blob;
  name: string;
  type: string;
  size: number;
}

export interface WidgetPackImportResult {
  ok: boolean;
  meta?: LocalWidgetPackMeta<SandboxedWidgetManifest>;
  manifest?: SandboxedWidgetManifest;
  error?: string;
}

function getFileExtension(path: string): string {
  const base = path.split('/').pop() ?? '';
  const dot = base.lastIndexOf('.');
  if (dot <= 0) return '';
  return base.slice(dot + 1).toLowerCase();
}

export function isAllowedWidgetExtension(path: string): boolean {
  const ext = getFileExtension(path);
  return ext.length > 0 && ALLOWED_WIDGET_EXTENSIONS.has(ext);
}

function guessMimeType(path: string, fallbackType: string): string {
  if (fallbackType) return fallbackType;
  const ext = getFileExtension(path);
  return MIME_BY_EXT[ext] ?? 'application/octet-stream';
}

/**
 * Normalizes a relative path inside a widget pack and blocks path traversal (`../`),
 * absolute paths, Windows drive prefixes, NUL bytes, or encoded traversal segments.
 */
export function sanitizeWidgetPackPath(rawPath: string): string | null {
  const normalized = rawPath.replaceAll('\\', '/').trim();
  if (
    !normalized ||
    normalized.startsWith('/') ||
    /^[a-zA-Z]:/.test(normalized) ||
    normalized.includes('\0')
  ) {
    return null;
  }
  const segments = normalized.split('/').filter((s) => s.length > 0);
  if (segments.length === 0) return null;
  for (const seg of segments) {
    if (seg === '.' || seg === '..') return null;
    try {
      const decoded = decodeURIComponent(seg);
      if (
        decoded === '.' ||
        decoded === '..' ||
        decoded.includes('/') ||
        decoded.includes('\\')
      ) {
        return null;
      }
    } catch {
      return null;
    }
  }
  return segments.join('/');
}

export function normalizeWidgetDirectoryFiles(
  files: FileList | File[],
): WidgetPackInputFile[] {
  const list = Array.from(files);
  const mapped: WidgetPackInputFile[] = list.map((file) => {
    const withRel = file as File & { webkitRelativePath?: string };
    const relativePath = (withRel.webkitRelativePath || file.name).replaceAll(
      '\\',
      '/',
    );
    return {
      relativePath,
      file,
      name: file.name,
      type: file.type,
      size: file.size,
    };
  });
  return stripCommonRootPrefix(mapped);
}

export async function extractZipArchive(
  buffer: ArrayBuffer,
): Promise<{ ok: true; files: WidgetPackInputFile[] } | { ok: false; error: string }> {
  return extractZipArchiveEntries(buffer, {
    maxBytes: MAX_WIDGET_PACK_BYTES,
    maxFiles: MAX_WIDGET_PACK_FILES,
    guessMimeType,
  });
}

function makePackId(widgetId: string): string {
  const slug = widgetId.replace(/[^a-z0-9-]/g, '').slice(0, 28) || 'widget';
  return `lwp-${slug}-${Date.now().toString(36).slice(-5)}`;
}

async function readBlobAsText(blob: Blob): Promise<string> {
  if (typeof blob.text === 'function') {
    return blob.text();
  }
  const buf = await blob.arrayBuffer();
  return new TextDecoder('utf-8').decode(buf);
}

export async function importLocalWidgetFiles(
  inputFiles: WidgetPackInputFile[],
  options: { existingPackId?: string } = {},
): Promise<WidgetPackImportResult> {
  if (inputFiles.length === 0) {
    return { ok: false, error: 'No files selected.' };
  }
  if (inputFiles.length > MAX_WIDGET_PACK_FILES) {
    return {
      ok: false,
      error: `Widget pack exceeds maximum file count (${inputFiles.length} > ${MAX_WIDGET_PACK_FILES}).`,
    };
  }

  let totalBytes = 0;
  const safeFiles = new Map<string, WidgetPackInputFile>();

  for (const entry of inputFiles) {
    const safePath = sanitizeWidgetPackPath(entry.relativePath);
    if (!safePath) {
      return {
        ok: false,
        error: `Blocked unsafe path traversal entry: "${entry.relativePath}".`,
      };
    }
    if (!isAllowedWidgetExtension(safePath)) {
      return {
        ok: false,
        error: `Disallowed file extension in widget pack: "${safePath}".`,
      };
    }
    totalBytes += entry.size;
    if (totalBytes > MAX_WIDGET_PACK_BYTES) {
      return {
        ok: false,
        error: 'Widget pack exceeds 10 MB total size limit.',
      };
    }
    safeFiles.set(safePath.toLowerCase(), { ...entry, relativePath: safePath });
  }

  const manifestEntry = safeFiles.get('manifest.json');
  if (!manifestEntry) {
    return {
      ok: false,
      error: 'Missing manifest.json at widget pack root.',
    };
  }

  let rawManifest: unknown;
  try {
    rawManifest = JSON.parse(await readBlobAsText(manifestEntry.file));
  } catch {
    return { ok: false, error: 'Invalid JSON syntax in manifest.json.' };
  }

  if (hasPrototypePollutionKey(rawManifest)) {
    return { ok: false, error: 'Forbidden prototype key detected in manifest.json.' };
  }

  if (!rawManifest || typeof rawManifest !== 'object' || Array.isArray(rawManifest)) {
    return { ok: false, error: 'manifest.json must be a JSON object.' };
  }

  const rawObj = rawManifest as Record<string, unknown>;
  const rawSource =
    rawObj.source && typeof rawObj.source === 'object' && !Array.isArray(rawObj.source)
      ? (rawObj.source as Record<string, unknown>)
      : {};
  const candidateEntry =
    typeof rawSource.entryFile === 'string' && rawSource.entryFile.trim()
      ? rawSource.entryFile.trim()
      : 'index.html';

  if (!isSafeRelativeEntryFile(candidateEntry)) {
    return {
      ok: false,
      error: `Invalid entryFile "${candidateEntry}": must be a safe relative HTML path.`,
    };
  }

  const normalizedEntry = sanitizeWidgetPackPath(candidateEntry);
  if (!normalizedEntry || !safeFiles.has(normalizedEntry.toLowerCase())) {
    return {
      ok: false,
      error: `Declared entryFile "${candidateEntry}" not found in widget pack.`,
    };
  }

  const rawId = typeof rawObj.id === 'string' ? rawObj.id : 'widget';
  const packId = options.existingPackId ?? makePackId(rawId);

  const candidateManifest = {
    ...rawObj,
    source: {
      kind: 'local-pack' as const,
      packId,
      entryFile: normalizedEntry,
    },
  };

  const validated = v.safeParse(SandboxedWidgetManifestSchema, candidateManifest);
  if (!validated.success) {
    const first = validated.issues[0];
    const path = first.path?.map((p) => String(p.key)).join('.');
    return {
      ok: false,
      error: path
        ? `manifest.json (${path}): ${first.message}`
        : `manifest.json: ${first.message}`,
    };
  }

  const bundleFiles = Array.from(safeFiles.values()).map((f) => ({
    path: f.relativePath,
    blob: f.file,
    mimeType: guessMimeType(f.relativePath, f.type),
  }));

  const existingMeta = options.existingPackId
    ? await getLocalWidgetPackMeta<SandboxedWidgetManifest>(options.existingPackId)
    : null;

  const saved = await saveLocalWidgetPack(
    packId,
    validated.output,
    normalizedEntry,
    bundleFiles,
    existingMeta?.importedAt,
  );
  if (!saved) {
    return {
      ok: false,
      error: 'Failed to persist local widget pack to OPFS/IndexedDB.',
    };
  }

  notifyLocalWidgetPackUpdated(packId);
  return { ok: true, meta: saved, manifest: validated.output };
}

export async function importJsWidgetFile(
  file: Blob | File,
  options: { existingPackId?: string; fileName?: string } = {},
): Promise<WidgetPackImportResult> {
  if (file.size > MAX_WIDGET_PACK_BYTES) {
    return { ok: false, error: 'JavaScript widget exceeds 10 MB size limit.' };
  }
  const source = await readBlobAsText(file);
  const rawName =
    options.fileName ??
    ('name' in file && typeof file.name === 'string' && file.name
      ? file.name
      : 'widget.js');
  const isModule = /\.mjs$/i.test(rawName);
  const scriptFileName = isModule ? 'widget.mjs' : 'widget.js';
  const manifestObj = buildManifestFromJsSource(source, rawName);
  const manifestJson = JSON.stringify(manifestObj, null, 2);
  const html = buildJsWidgetWrapperHtml(scriptFileName, isModule);

  const enc = new TextEncoder();
  const makeEntry = (
    relativePath: string,
    text: string,
    mime: string,
  ): WidgetPackInputFile => {
    const bytes = enc.encode(text);
    const blob = new Blob([bytes.buffer as ArrayBuffer], { type: mime });
    return {
      relativePath,
      file: blob,
      name: relativePath,
      type: mime,
      size: bytes.byteLength,
    };
  };

  return importLocalWidgetFiles(
    [
      makeEntry('manifest.json', manifestJson, 'application/json'),
      makeEntry('index.html', html, 'text/html'),
      makeEntry(scriptFileName, source, 'application/javascript'),
    ],
    { existingPackId: options.existingPackId },
  );
}

export async function importZipWidgetFile(
  file: Blob | File,
  options: { existingPackId?: string } = {},
): Promise<WidgetPackImportResult> {
  if (file.size > MAX_WIDGET_PACK_BYTES) {
    return { ok: false, error: 'Archive exceeds 10 MB size limit.' };
  }
  const buffer = await file.arrayBuffer();
  const extracted = await extractZipArchive(buffer);
  if (!extracted.ok) {
    return { ok: false, error: extracted.error };
  }
  return importLocalWidgetFiles(extracted.files, options);
}

function isJavaScriptFile(file: Blob | File): boolean {
  const name = 'name' in file && typeof file.name === 'string' ? file.name : '';
  if (/\.(m?js)$/i.test(name)) return true;
  return /javascript/i.test(file.type);
}

export async function importLocalWidgetFile(
  file: Blob | File,
  options: { existingPackId?: string } = {},
): Promise<WidgetPackImportResult> {
  if (isJavaScriptFile(file)) {
    return importJsWidgetFile(file, options);
  }
  return importZipWidgetFile(file, options);
}

export async function reloadLocalWidgetPack(
  packId: string,
  source: FileList | File[] | Blob,
): Promise<WidgetPackImportResult> {
  if (source instanceof Blob) {
    return importLocalWidgetFile(source, { existingPackId: packId });
  }
  return importLocalWidgetFiles(normalizeWidgetDirectoryFiles(source), {
    existingPackId: packId,
  });
}
