import * as v from 'valibot';
import {
  type LocalWallpaperMeta,
  type PackPropertySpec,
  saveLibraryWallpaper,
  saveLocalPackBundle,
} from '@/storage/wallpaper-db';

export type DynamicPackKind = 'video' | 'web' | 'scene' | 'application';

export interface PackInputFile {
  relativePath: string;
  file: Blob;
  name: string;
  type: string;
  size: number;
}

export interface PackImportResult {
  ok: boolean;
  meta?: LocalWallpaperMeta;
  packType?: DynamicPackKind;
  notice?: string;
  error?: string;
}

const MAX_PACK_FILES = 250;
const MAX_PACK_TOTAL_BYTES = 150 * 1024 * 1024; // 150 MB guard against accidental root selection
const FORBIDDEN_BINARY_EXTS = /\.(pkg|exe|dll|bat|cmd|msi|sh|ps1)$/i;
const IMAGE_PREVIEW_EXTS = /\.(gif|jpe?g|png|webp)$/i;

const RawPropertySchema = v.object({
  type: v.optional(v.string()),
  text: v.optional(v.string()),
  value: v.optional(v.union([v.string(), v.number(), v.boolean()])),
  min: v.optional(v.number()),
  max: v.optional(v.number()),
  step: v.optional(v.number()),
});

const ProjectJsonSchema = v.object({
  title: v.optional(v.pipe(v.string(), v.maxLength(160))),
  type: v.optional(v.pipe(v.string(), v.maxLength(32))),
  file: v.optional(v.pipe(v.string(), v.maxLength(256))),
  preview: v.optional(v.pipe(v.string(), v.maxLength(256))),
  general: v.optional(
    v.object({
      properties: v.optional(v.record(v.string(), RawPropertySchema)),
    }),
  ),
});

/**
 * Normalizes a relative path inside an imported folder and blocks path traversal (`../`)
 * or absolute root paths. Returns null if unsafe.
 */
export function sanitizePackRelativePath(rawPath: string): string | null {
  const normalized = rawPath.replaceAll('\\', '/').trim();
  if (!normalized || normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized)) {
    return null;
  }
  const segments = normalized.split('/').filter((s) => s.length > 0);
  if (segments.length === 0) return null;
  for (const seg of segments) {
    if (seg === '.' || seg === '..' || seg.includes('\0')) {
      return null;
    }
  }
  return segments.join('/');
}

/**
 * Strips the common top-level folder prefix produced by `<input webkitdirectory>`
 * (e.g. `my-pack/project.json` -> `project.json`).
 */
export function normalizeDirectoryFiles(files: FileList | File[]): PackInputFile[] {
  const list = Array.from(files);
  const rawPaths = list.map((f) => {
    const withRel = f as File & { webkitRelativePath?: string };
    return (withRel.webkitRelativePath || f.name).replaceAll('\\', '/');
  });

  const firstSegments = new Set(
    rawPaths.map((p) => (p.includes('/') ? p.split('/')[0] : '')),
  );
  const stripRoot =
    firstSegments.size === 1 && !firstSegments.has('') && list.length > 0;

  return list.map((file, idx) => {
    const raw = rawPaths[idx] ?? file.name;
    const relativePath = stripRoot ? raw.slice(raw.indexOf('/') + 1) : raw;
    return {
      relativePath,
      file,
      name: file.name,
      type: file.type,
      size: file.size,
    };
  });
}

function guessMimeType(path: string, fallbackType: string): string {
  if (fallbackType) return fallbackType;
  const lower = path.toLowerCase();
  if (lower.endsWith('.html') || lower.endsWith('.htm')) return 'text/html';
  if (lower.endsWith('.js') || lower.endsWith('.mjs')) return 'application/javascript';
  if (lower.endsWith('.css')) return 'text/css';
  if (lower.endsWith('.json')) return 'application/json';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.mp4')) return 'video/mp4';
  if (lower.endsWith('.webm')) return 'video/webm';
  if (lower.endsWith('.ogg')) return 'video/ogg';
  return 'application/octet-stream';
}

export function checkVideoCodecSupport(
  mimeType: string,
  fileName: string,
): {
  supported: boolean;
  reason?: string;
} {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.mkv') || lower.endsWith('.avi') || lower.endsWith('.mov')) {
    return {
      supported: false,
      reason: `Container "${lower.slice(lower.lastIndexOf('.'))}" is not natively playable in Chromium. Convert to H.264/VP9 MP4 or WebM.`,
    };
  }
  const effectiveMime = guessMimeType(fileName, mimeType);
  if (typeof document !== 'undefined') {
    const video = document.createElement('video');
    if (typeof video.canPlayType === 'function') {
      const verdict = video.canPlayType(effectiveMime);
      if (
        verdict === '' &&
        effectiveMime !== 'video/mp4' &&
        effectiveMime !== 'video/webm'
      ) {
        return {
          supported: false,
          reason: `Video format "${effectiveMime}" is not supported by this browser.`,
        };
      }
    }
  }
  return { supported: true };
}

function normalizePackProperties(
  rawProps?: Record<string, v.InferOutput<typeof RawPropertySchema>>,
): PackPropertySpec[] {
  if (!rawProps) return [];
  const forbidden = new Set(['__proto__', 'constructor', 'prototype']);
  const specs: PackPropertySpec[] = [];

  for (const [key, prop] of Object.entries(rawProps)) {
    if (!key || forbidden.has(key) || specs.length >= 24) continue;
    const rawType = (prop.type ?? '').toLowerCase();
    const label = (prop.text || key).slice(0, 64);

    if (rawType === 'color') {
      specs.push({
        key,
        type: 'color',
        label,
        value: typeof prop.value === 'string' ? prop.value : '0.2 0.5 0.8',
      });
    } else if (rawType === 'slider') {
      specs.push({
        key,
        type: 'slider',
        label,
        value: typeof prop.value === 'number' ? prop.value : 50,
        min: prop.min ?? 0,
        max: prop.max ?? 100,
        step: prop.step ?? 1,
      });
    } else if (rawType === 'bool') {
      specs.push({
        key,
        type: 'bool',
        label,
        value: Boolean(prop.value),
      });
    } else if (typeof prop.value === 'string') {
      specs.push({
        key,
        type: 'text',
        label,
        value: prop.value.slice(0, 128),
      });
    }
  }

  return specs;
}

function normalizePackType(rawType?: string): DynamicPackKind {
  const lower = (rawType ?? '').trim().toLowerCase();
  if (lower === 'video') return 'video';
  if (lower === 'web') return 'web';
  if (lower === 'application') return 'application';
  return 'scene';
}

/**
 * Parses and imports a local plaintext dynamic wallpaper folder (`project.json` format).
 * Strictly local-only; NEVER reads, unpacks, or reverse-engineers `.pkg` or `.exe` files.
 */
export async function importLocalDynamicPack(
  inputFiles: PackInputFile[],
): Promise<PackImportResult> {
  if (inputFiles.length === 0) {
    return { ok: false, error: 'No files selected.' };
  }
  if (inputFiles.length > MAX_PACK_FILES) {
    return {
      ok: false,
      error: `Directory contains too many files (${inputFiles.length} > ${MAX_PACK_FILES}). Select a single wallpaper pack folder.`,
    };
  }

  let totalBytes = 0;
  const safeFiles = new Map<string, PackInputFile>();

  for (const entry of inputFiles) {
    const safePath = sanitizePackRelativePath(entry.relativePath);
    if (!safePath) {
      return {
        ok: false,
        error: `Blocked unsafe path traversal entry: "${entry.relativePath}".`,
      };
    }
    totalBytes += entry.size;
    if (totalBytes > MAX_PACK_TOTAL_BYTES) {
      return {
        ok: false,
        error: 'Folder exceeds 150 MB safety limit.',
      };
    }
    safeFiles.set(safePath.toLowerCase(), { ...entry, relativePath: safePath });
  }

  const projectEntry = safeFiles.get('project.json');
  if (!projectEntry) {
    return {
      ok: false,
      error: 'Missing plaintext project.json in the selected folder root.',
    };
  }

  let projectRaw: unknown;
  try {
    const text = await projectEntry.file.text();
    projectRaw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax in project.json.' };
  }

  const parsed = v.safeParse(ProjectJsonSchema, projectRaw);
  if (!parsed.success) {
    return {
      ok: false,
      error: `Invalid project.json schema: ${parsed.issues[0]?.message ?? 'unknown error'}`,
    };
  }

  const project = parsed.output;
  const packType = normalizePackType(project.type);
  const title = project.title?.trim() || 'Local Dynamic Pack';
  const properties = normalizePackProperties(project.general?.properties);

  const previewTarget = project.preview
    ? sanitizePackRelativePath(project.preview)
    : null;
  const previewFile =
    (previewTarget ? safeFiles.get(previewTarget.toLowerCase()) : undefined) ??
    Array.from(safeFiles.values()).find((f) =>
      /^preview\.(gif|jpe?g|png|webp)$/i.test(f.relativePath),
    );

  // Branch 1: Video pack
  if (packType === 'video') {
    const targetPath = project.file ? sanitizePackRelativePath(project.file) : null;
    if (!targetPath) {
      return {
        ok: false,
        error: 'Video pack project.json has invalid or unsafe file path.',
      };
    }
    const videoFile = safeFiles.get(targetPath.toLowerCase());
    if (!videoFile) {
      return { ok: false, error: `Declared video file "${targetPath}" not found.` };
    }
    const codec = checkVideoCodecSupport(videoFile.type, videoFile.name);
    if (!codec.supported) {
      return { ok: false, error: codec.reason };
    }

    const typedBlob = new Blob([videoFile.file], {
      type: guessMimeType(videoFile.relativePath, videoFile.type),
    });
    const meta = await saveLibraryWallpaper({
      title,
      blob: typedBlob,
      thumbBlob: previewFile?.file,
      mediaKind: 'video',
      packType: 'video',
      entryFile: targetPath,
    });
    if (!meta) {
      return { ok: false, error: 'Failed to store local video wallpaper.' };
    }
    return {
      ok: true,
      meta,
      packType: 'video',
      notice:
        'Imported as native local video wallpaper (auto-pauses in background tabs).',
    };
  }

  // Branch 2: Web pack -> isolated MV3 sandbox
  if (packType === 'web') {
    const entryPath = sanitizePackRelativePath(project.file || 'index.html');
    if (!entryPath || !/\.html?$/i.test(entryPath)) {
      return {
        ok: false,
        error:
          'Web pack must specify a safe relative HTML entry file (e.g. index.html).',
      };
    }
    if (!safeFiles.has(entryPath.toLowerCase())) {
      return { ok: false, error: `Web entry file "${entryPath}" not found in folder.` };
    }

    // Never store proprietary .pkg or executable binaries
    const bundleFiles: Array<{ path: string; blob: Blob; mimeType: string }> = [];
    let bundleSize = 0;
    for (const item of safeFiles.values()) {
      if (FORBIDDEN_BINARY_EXTS.test(item.relativePath)) continue;
      const mimeType = guessMimeType(item.relativePath, item.type);
      bundleFiles.push({ path: item.relativePath, blob: item.file, mimeType });
      bundleSize += item.size;
    }

    const packId = `pack-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const meta = await saveLocalPackBundle(
      packId,
      {
        title,
        mimeType: 'text/html',
        mediaKind: 'pack-web',
        sizeBytes: bundleSize,
        packType: 'web',
        entryFile: entryPath,
        packProperties: properties,
        notice:
          'Runs inside isolated MV3 null-origin sandbox with zero extension permissions.',
      },
      bundleFiles,
      previewFile?.file,
    );

    if (!meta) {
      return { ok: false, error: 'Failed to store local web wallpaper bundle.' };
    }
    return {
      ok: true,
      meta,
      packType: 'web',
      notice: 'Imported into isolated MV3 Web Sandbox.',
    };
  }

  // Branch 3 & 4: Scene / Application -> NEVER parse .pkg / .exe; plaintext preview image only
  if (!previewFile || !IMAGE_PREVIEW_EXTS.test(previewFile.relativePath)) {
    return {
      ok: false,
      packType,
      error: `Proprietary "${packType}" (.pkg / native executable) packs are not unpacked. No plaintext preview.jpg/preview.gif was found.`,
    };
  }

  const previewBlob = new Blob([previewFile.file], {
    type: guessMimeType(previewFile.relativePath, previewFile.type),
  });
  const notice =
    'Proprietary .pkg / executable scenes are intentionally not parsed. Imported plaintext preview image only.';
  const meta = await saveLibraryWallpaper({
    title,
    blob: previewBlob,
    thumbBlob: previewBlob,
    mediaKind: 'pack-scene',
    packType,
    notice,
  });

  if (!meta) {
    return { ok: false, packType, error: 'Failed to save plaintext preview image.' };
  }

  return { ok: true, meta, packType, notice };
}
