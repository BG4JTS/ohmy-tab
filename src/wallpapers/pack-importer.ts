import {
  type LocalWallpaperMeta,
  type PackPropertySpec,
  saveLibraryWallpaper,
  saveLocalPackBundle,
} from '@/storage/wallpaper-db';
import { scanPackAudioSupport } from './pack-audio-bridge';
import { evaluatePackCondition, rgbFloatToHex } from './pack-sandbox-runtime';
import type { PkgDiagnosticSummary, PkgIndex } from './pkg/pkg-unpacker';

export { evaluatePackCondition };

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
  pkgDiagnostics?: PkgDiagnosticSummary;
  notice?: string;
  error?: string;
}

const MAX_PACK_FILES = 250;
const MAX_PACK_TOTAL_BYTES = 512 * 1024 * 1024; // 512 MB cap for OPFS-backed packs & 4K videos
const FORBIDDEN_BINARY_EXTS = /\.(exe|dll|bat|cmd|msi|sh|ps1)$/i;
const IMAGE_PREVIEW_EXTS = /\.(gif|jpe?g|png|webp)$/i;
const PLAYABLE_VIDEO_EXTS = /\.(mp4|m4v|webm|ogv)$/i;

interface RawPropertyOption {
  label?: string;
  value?: string | number | boolean;
}

interface RawPackProperty {
  type?: string;
  text?: string;
  value?: string | number | boolean;
  min?: number;
  max?: number;
  step?: number;
  precision?: number;
  order?: number;
  condition?: string;
  options?: RawPropertyOption[];
}

interface ParsedProjectJson {
  title?: string;
  type?: string;
  file?: string;
  preview?: string;
  general?: {
    supportsaudioprocessing?: boolean;
    properties?: Record<string, RawPackProperty>;
  };
}

function parseProjectJson(raw: unknown): ParsedProjectJson | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  const str = (key: string, max: number) =>
    typeof obj[key] === 'string' ? (obj[key] as string).slice(0, max) : undefined;
  const gen =
    obj.general && typeof obj.general === 'object' && !Array.isArray(obj.general)
      ? (obj.general as Record<string, unknown>)
      : undefined;
  const props =
    gen?.properties &&
    typeof gen.properties === 'object' &&
    !Array.isArray(gen.properties)
      ? (gen.properties as Record<string, RawPackProperty>)
      : undefined;
  return {
    title: str('title', 160),
    type: str('type', 32),
    file: str('file', 256),
    preview: str('preview', 256),
    general: gen
      ? {
          supportsaudioprocessing: Boolean(gen.supportsaudioprocessing),
          properties: props,
        }
      : undefined,
  };
}

/**
 * Normalizes a relative path inside an imported folder and blocks path traversal (`../`)
 * or absolute root paths. Returns null if unsafe.
 */
export function sanitizePackRelativePath(rawPath: string): string | null {
  let normalized = rawPath.replaceAll('\\', '/').trim();
  if (!normalized || normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized)) {
    return null;
  }
  while (normalized.startsWith('./')) {
    normalized = normalized.slice(2);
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
  mp4: 'video/mp4',
  m4v: 'video/mp4',
  webm: 'video/webm',
  ogv: 'video/ogg',
  ogg: 'video/ogg',
};

function guessMimeType(path: string, fallbackType: string): string {
  if (fallbackType && fallbackType !== 'application/octet-stream') return fallbackType;
  const ext = path.slice(path.lastIndexOf('.') + 1).toLowerCase();
  return MIME_BY_EXT[ext] ?? fallbackType ?? 'application/octet-stream';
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

/**
 * Strips HTML markup (e.g. `<h4>`, `<br>`, `<b>`) frequently used in pack `project.json` labels.
 */
export function stripPackLabelHtml(raw: string): string {
  return raw
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]*>/g, '')
    .replaceAll('&nbsp;', ' ')
    .replaceAll('&amp;', '&')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizePackProperties(
  rawProps?: Record<string, RawPackProperty>,
): PackPropertySpec[] {
  if (!rawProps) return [];
  const forbidden = new Set(['__proto__', 'constructor', 'prototype']);
  const entries: Array<{ spec: PackPropertySpec; idx: number }> = [];
  let idx = 0;

  for (const [key, prop] of Object.entries(rawProps)) {
    if (
      !key ||
      !prop ||
      typeof prop !== 'object' ||
      forbidden.has(key) ||
      entries.length >= 48
    ) {
      continue;
    }
    const rawType = (prop.type ?? '').toLowerCase();
    const cleaned = stripPackLabelHtml(prop.text || '');
    const label = (cleaned || key).slice(0, 80);
    const order = typeof prop.order === 'number' ? prop.order : undefined;
    const condition = prop.condition?.trim().slice(0, 160) || undefined;
    const baseMeta = {
      ...(order !== undefined ? { order } : {}),
      ...(condition ? { condition } : {}),
    };

    if (rawType === 'color') {
      entries.push({
        idx: idx++,
        spec: {
          key,
          type: 'color',
          label,
          value: typeof prop.value === 'string' ? prop.value : '0.2 0.5 0.8',
          ...baseMeta,
        },
      });
    } else if (rawType === 'slider') {
      const numericVal =
        typeof prop.value === 'number'
          ? prop.value
          : typeof prop.value === 'string' && !Number.isNaN(Number(prop.value))
            ? Number(prop.value)
            : (prop.min ?? 0);
      const precision = typeof prop.precision === 'number' ? prop.precision : undefined;
      const defaultStep =
        precision !== undefined && precision > 0 ? 10 ** -Math.min(precision, 3) : 1;
      entries.push({
        idx: idx++,
        spec: {
          key,
          type: 'slider',
          label,
          value: numericVal,
          min: prop.min ?? 0,
          max: prop.max ?? 100,
          step: prop.step ?? defaultStep,
          ...(precision !== undefined ? { precision } : {}),
          ...baseMeta,
        },
      });
    } else if (rawType === 'bool') {
      entries.push({
        idx: idx++,
        spec: {
          key,
          type: 'bool',
          label,
          value: Boolean(prop.value),
          ...baseMeta,
        },
      });
    } else if (
      rawType === 'combo' &&
      Array.isArray(prop.options) &&
      prop.options.length > 0
    ) {
      const options = prop.options
        .slice(0, 32)
        .filter((opt) => opt.value !== undefined)
        .map((opt) => {
          const val =
            typeof opt.value === 'boolean' ? String(opt.value) : (opt.value ?? '');
          const optLabel = stripPackLabelHtml(opt.label || String(val)) || String(val);
          return {
            label: optLabel.slice(0, 64),
            value: val,
          };
        });
      if (options.length > 0) {
        const defaultVal =
          typeof prop.value === 'string' || typeof prop.value === 'number'
            ? prop.value
            : (options[0]?.value ?? '');
        entries.push({
          idx: idx++,
          spec: {
            key,
            type: 'combo',
            label,
            value: defaultVal,
            options,
            ...baseMeta,
          },
        });
      }
    } else if (rawType === 'text' && prop.value === undefined) {
      if (cleaned) {
        entries.push({
          idx: idx++,
          spec: {
            key,
            type: 'section',
            label,
            value: '',
            ...baseMeta,
          },
        });
      }
    } else if (
      rawType === 'textinput' ||
      rawType === 'file' ||
      rawType === 'directory' ||
      typeof prop.value === 'string'
    ) {
      entries.push({
        idx: idx++,
        spec: {
          key,
          type: 'text',
          label,
          value: typeof prop.value === 'string' ? prop.value.slice(0, 256) : '',
          ...baseMeta,
        },
      });
    }
  }

  entries.sort((a, b) => {
    const ao = a.spec.order ?? Number.MAX_SAFE_INTEGER;
    const bo = b.spec.order ?? Number.MAX_SAFE_INTEGER;
    return ao !== bo ? ao - bo : a.idx - b.idx;
  });

  return entries.map((e) => e.spec);
}

function normalizePackType(rawType?: string): DynamicPackKind {
  const lower = (rawType ?? '').trim().toLowerCase();
  if (lower === 'video') return 'video';
  if (lower === 'web') return 'web';
  if (lower === 'application') return 'application';
  return 'scene';
}

async function extractPkgThumbAndColor(
  pkgBlob: Blob,
  index: PkgIndex,
): Promise<{ thumbBlob?: Blob; dominantColor?: string }> {
  const texEntries = index.entries.filter((e) => e.path.toLowerCase().endsWith('.tex'));
  if (texEntries.length === 0) return {};
  // Prefer the largest texture (usually the main background layer)
  texEntries.sort((a, b) => b.size - a.size);
  const primary = texEntries[0];
  if (!primary) return {};

  try {
    const { decodeTexBinary, decodeTexToRgba } = await import('./pkg/tex-decoder');
    const sliceStart = index.dataStart + primary.offset;
    const rawBuf = await pkgBlob
      .slice(sliceStart, sliceStart + primary.size)
      .arrayBuffer();
    const decoded = decodeTexBinary(rawBuf);

    let thumbBlob: Blob | undefined;
    if (decoded.kind === 'embedded' && !decoded.isVideo) {
      thumbBlob = new Blob([decoded.data.slice()], { type: decoded.mimeType });
    } else if (typeof document !== 'undefined') {
      const rgbaData = decodeTexToRgba(decoded);
      if (rgbaData && rgbaData.width > 0 && rgbaData.height > 0) {
        const maxDim = 480;
        const scale = Math.min(1, maxDim / Math.max(rgbaData.width, rgbaData.height));
        const srcCanvas = document.createElement('canvas');
        srcCanvas.width = rgbaData.width;
        srcCanvas.height = rgbaData.height;
        const srcCtx = srcCanvas.getContext('2d');
        if (srcCtx) {
          const imgData = srcCtx.createImageData(rgbaData.width, rgbaData.height);
          imgData.data.set(rgbaData.rgba);
          srcCtx.putImageData(imgData, 0, 0);

          const outCanvas = document.createElement('canvas');
          outCanvas.width = Math.max(1, Math.round(rgbaData.width * scale));
          outCanvas.height = Math.max(1, Math.round(rgbaData.height * scale));
          const outCtx = outCanvas.getContext('2d');
          if (outCtx) {
            outCtx.drawImage(srcCanvas, 0, 0, outCanvas.width, outCanvas.height);
            thumbBlob = await new Promise<Blob | undefined>((resolve) => {
              outCanvas.toBlob((b) => resolve(b ?? undefined), 'image/png');
            });
          }
        }
      }
    }

    let dominantColor: string | undefined;
    if (thumbBlob && typeof document !== 'undefined') {
      try {
        const { extractSeedColorFromBlob } = await import(
          '@/themes/wallpaper-quantizer'
        );
        const extracted = await extractSeedColorFromBlob(thumbBlob, 800);
        if (extracted) dominantColor = extracted;
      } catch {
        // Non-fatal in headless environments
      }
    }
    return { thumbBlob, dominantColor };
  } catch {
    return {};
  }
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
        error: 'Folder exceeds 300 MB safety limit.',
      };
    }
    safeFiles.set(safePath.toLowerCase(), { ...entry, relativePath: safePath });
  }

  // Standalone single .pkg file import (without project.json)
  const standalonePkg =
    !safeFiles.has('project.json') && safeFiles.size === 1
      ? Array.from(safeFiles.values()).find((f) =>
          f.relativePath.toLowerCase().endsWith('.pkg'),
        )
      : undefined;

  if (standalonePkg) {
    try {
      const { streamUnpackPkgBlobToOpfs } = await import('./pkg/pkg-unpacker');
      const packId = `pkg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const unpacked = await streamUnpackPkgBlobToOpfs(packId, standalonePkg.file);
      const diag = unpacked.index.diagnostics;
      const { thumbBlob, dominantColor: extractedColor } =
        await extractPkgThumbAndColor(standalonePkg.file, unpacked.index);
      const title = standalonePkg.name.replace(/\.pkg$/i, '') || 'Scene PKG';
      const mdlNotice = diag.has3dModels
        ? ` (${diag.mdlFiles.length} 3D .mdl asset(s) detected; 2D layer fallback active)`
        : '';
      const notice = `Unpacked ${diag.version} (${diag.entryCount} entries, ${diag.texCount} textures${diag.hasParticles ? ', particles' : ''}${diag.hasAudio ? ', audio' : ''})${mdlNotice}.`;
      const meta = await saveLibraryWallpaper({
        title,
        blob: standalonePkg.file,
        thumbBlob,
        dominantColor: extractedColor,
        mediaKind: 'pack-scene',
        packType: 'scene',
        entryFile: standalonePkg.relativePath,
        supportsAudioProcessing: diag.hasAudio,
        pkgOpfsId: packId,
        pkgDiagnostics: diag,
        notice,
      });
      if (!meta) {
        return { ok: false, packType: 'scene', error: 'Failed to store .pkg scene.' };
      }
      return {
        ok: true,
        meta,
        packType: 'scene',
        pkgDiagnostics: diag,
        notice,
      };
    } catch (err) {
      return {
        ok: false,
        packType: 'scene',
        error: err instanceof Error ? err.message : 'Invalid .pkg archive.',
      };
    }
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
    const text = (await projectEntry.file.text()).replace(/^\uFEFF/, '');
    projectRaw = JSON.parse(text);
  } catch {
    return { ok: false, error: 'Invalid JSON syntax in project.json.' };
  }

  const project = parseProjectJson(projectRaw);
  if (!project) {
    return {
      ok: false,
      error: 'Invalid project.json schema: expected JSON object.',
    };
  }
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

  // Derive representative M3 seed color from pack color property or plaintext preview
  let dominantColor: string | undefined;
  const firstColorProp = properties.find((p) => p.type === 'color');
  if (firstColorProp && typeof firstColorProp.value === 'string') {
    dominantColor = rgbFloatToHex(firstColorProp.value);
  }
  if (!dominantColor && previewFile && typeof document !== 'undefined') {
    try {
      const { extractSeedColorFromBlob } = await import('@/themes/wallpaper-quantizer');
      const extracted = await extractSeedColorFromBlob(previewFile.file, 800);
      if (extracted) dominantColor = extracted;
    } catch {
      // Non-fatal in headless/jsdom environments
    }
  }

  // Branch 1: Video pack
  if (packType === 'video') {
    const targetPath = project.file ? sanitizePackRelativePath(project.file) : null;
    if (project.file && !targetPath) {
      return {
        ok: false,
        error: 'Video pack project.json has invalid or unsafe file path.',
      };
    }
    const targetBasename = targetPath?.split('/').pop()?.toLowerCase();
    const videoFile =
      (targetPath ? safeFiles.get(targetPath.toLowerCase()) : undefined) ??
      (targetBasename
        ? Array.from(safeFiles.values()).find(
            (f) => f.name.toLowerCase() === targetBasename,
          )
        : undefined) ??
      Array.from(safeFiles.values())
        .filter((f) => PLAYABLE_VIDEO_EXTS.test(f.relativePath))
        .sort((a, b) => b.size - a.size)[0];

    if (!videoFile) {
      return {
        ok: false,
        error: targetPath
          ? `Declared video file "${targetPath}" not found.`
          : 'No playable MP4/WebM video file found in this video pack.',
      };
    }
    const codec = checkVideoCodecSupport(videoFile.type, videoFile.name);
    if (!codec.supported) {
      return { ok: false, error: codec.reason };
    }

    const resolvedMime = guessMimeType(videoFile.relativePath, videoFile.type);
    const typedBlob = new Blob([videoFile.file], {
      type: resolvedMime.startsWith('video/') ? resolvedMime : 'video/mp4',
    });
    if (!dominantColor && typeof document !== 'undefined') {
      try {
        const { extractSeedColorFromVideoBlob } = await import(
          '@/themes/wallpaper-quantizer'
        );
        const extracted = await extractSeedColorFromVideoBlob(typedBlob, 2500);
        if (extracted) dominantColor = extracted;
      } catch {
        // Non-fatal
      }
    }
    const meta = await saveLibraryWallpaper({
      title,
      blob: typedBlob,
      thumbBlob: previewFile?.file,
      mediaKind: 'video',
      dominantColor,
      packType: 'video',
      entryFile: videoFile.relativePath,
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

    const supportsAudio = await scanPackAudioSupport(
      Boolean(project.general?.supportsaudioprocessing),
      Array.from(safeFiles.values()),
    );

    const packId = `pack-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const meta = await saveLocalPackBundle(
      packId,
      {
        title,
        mimeType: 'text/html',
        mediaKind: 'pack-web',
        sizeBytes: bundleSize,
        dominantColor,
        packType: 'web',
        entryFile: entryPath,
        packProperties: properties,
        supportsAudioProcessing: supportsAudio,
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

  // Branch 3: Scene pack with .pkg archive -> lazy-unpack via pkg-unpacker
  const pkgEntry =
    packType === 'scene'
      ? ((project.file
          ? safeFiles.get((sanitizePackRelativePath(project.file) ?? '').toLowerCase())
          : undefined) ??
        Array.from(safeFiles.values()).find((f) =>
          f.relativePath.toLowerCase().endsWith('.pkg'),
        ))
      : undefined;

  if (packType === 'scene' && pkgEntry) {
    try {
      const { streamUnpackPkgBlobToOpfs } = await import('./pkg/pkg-unpacker');
      const packId = `pkg-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
      const unpacked = await streamUnpackPkgBlobToOpfs(packId, pkgEntry.file);
      const diag = unpacked.index.diagnostics;
      let resolvedThumb = previewFile?.file;
      let resolvedColor = dominantColor;
      if (!resolvedThumb || !resolvedColor) {
        const extracted = await extractPkgThumbAndColor(pkgEntry.file, unpacked.index);
        if (!resolvedThumb) resolvedThumb = extracted.thumbBlob;
        if (!resolvedColor) resolvedColor = extracted.dominantColor;
      }
      const mdlNotice = diag.has3dModels
        ? ` (${diag.mdlFiles.length} 3D .mdl asset(s) detected; 2D fallback active)`
        : '';
      const notice = `Unpacked ${diag.version} scene (${diag.entryCount} entries, ${diag.texCount} textures${diag.hasParticles ? ', particles' : ''}${diag.hasAudio ? ', audio' : ''})${mdlNotice}.`;
      const meta = await saveLibraryWallpaper({
        title,
        blob: pkgEntry.file,
        thumbBlob: resolvedThumb,
        mediaKind: 'pack-scene',
        dominantColor: resolvedColor,
        packType: 'scene',
        entryFile: pkgEntry.relativePath,
        packProperties: properties,
        supportsAudioProcessing:
          Boolean(project.general?.supportsaudioprocessing) || diag.hasAudio,
        pkgOpfsId: packId,
        pkgDiagnostics: diag,
        notice,
      });
      if (!meta) {
        return {
          ok: false,
          packType: 'scene',
          error: 'Failed to store .pkg scene pack.',
        };
      }
      return {
        ok: true,
        meta,
        packType: 'scene',
        pkgDiagnostics: diag,
        notice,
      };
    } catch (err) {
      return {
        ok: false,
        packType: 'scene',
        error: err instanceof Error ? err.message : 'Failed to unpack scene .pkg file.',
      };
    }
  }

  // Branch 4: Application / executable packs -> strictly NEVER execute .exe/.dll; preview only
  if (!previewFile || !IMAGE_PREVIEW_EXTS.test(previewFile.relativePath)) {
    return {
      ok: false,
      packType,
      error: `Native executable "${packType}" (.exe/.dll) packs are blocked for security. No plaintext preview.jpg/preview.gif was found.`,
    };
  }

  const previewBlob = new Blob([previewFile.file], {
    type: guessMimeType(previewFile.relativePath, previewFile.type),
  });
  const notice =
    'Native executables (.exe/.dll) are strictly blocked. Imported plaintext preview image only.';
  const meta = await saveLibraryWallpaper({
    title,
    blob: previewBlob,
    thumbBlob: previewBlob,
    mediaKind: 'pack-scene',
    dominantColor,
    packType,
    notice,
  });

  if (!meta) {
    return { ok: false, packType, error: 'Failed to save plaintext preview image.' };
  }

  return { ok: true, meta, packType, notice };
}
