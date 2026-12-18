import {
  Alarm,
  Bell,
  BookmarkSimple,
  CalendarBlank,
  ChartLineUp,
  CheckSquare,
  Clock,
  Cloud,
  CloudRain,
  Code,
  Compass,
  Cpu,
  Cube,
  CurrencyDollar,
  Database,
  Fire,
  Flame,
  Folder,
  Gear,
  GithubLogo,
  Globe,
  HardDrives,
  Heart,
  House,
  type Icon,
  Lightning,
  Link,
  ListChecks,
  MagnifyingGlass,
  Moon,
  MusicNotes,
  Newspaper,
  NotePencil,
  Pulse,
  Rss,
  Sparkle,
  SquaresFour,
  Star,
  Sun,
  Terminal,
  Timer,
  TrendUp,
  Wind,
} from '@phosphor-icons/react';
import type { ResolvedColorMode } from '@/themes/types';

export type IconUriScheme = 'ph' | 'si' | 'sh' | 'di';

export const DEFAULT_ICON_CDN_BASE_URL = 'https://cdn.jsdelivr.net';
export const DEFAULT_FALLBACK_PH_ICON = 'SquaresFour';

const SUPPORTED_SCHEMES = new Set<IconUriScheme>(['ph', 'si', 'sh', 'di']);
const SLUG_RE = /^[a-z0-9][a-z0-9._-]{0,63}$/i;
const BARE_PHOSPHOR_RE = /^[A-Za-z][A-Za-z0-9_-]{0,63}$/;

export interface ParsedIconUri {
  scheme: IconUriScheme;
  /** Lowercase normalized slug (e.g. `github-logo`, `sonarr`, `bilibili`). */
  slug: string;
  /** Canonical PascalCase Phosphor component name when `scheme === 'ph'`. */
  iconName?: string;
  raw: string;
}

export interface ResolveIconUriOptions {
  /** Active resolved color mode, used by `sh:` (selfh.st) to pick `-light` / `-dark`. */
  mode?: ResolvedColorMode;
  /** Optional custom HTTPS CDN mirror prefix replacing `https://cdn.jsdelivr.net`. */
  iconCdnBaseUrl?: string;
  /** Default Phosphor icon name when falling back. Defaults to `SquaresFour`. */
  fallbackIconName?: string;
  /** Optional explicit label used to derive the monogram fallback badge. */
  fallbackLabel?: string;
  /** Optional pre-resolved cached URL (e.g., from L3 IndexedDB blob cache). */
  cachedUrl?: string | null;
}

export interface ResolvedPhosphorIcon {
  kind: 'phosphor';
  scheme: 'ph';
  slug: string;
  iconName: string;
  component: Icon | null;
  fallbackLabel: string;
}

export interface ResolvedRemoteIcon {
  kind: 'remote-svg';
  scheme: 'si' | 'sh' | 'di';
  slug: string;
  url: string;
  fallbackUrl?: string;
  /** `monochrome`: tint via --omt-text/--omt-primary; `adaptive`: theme-specific asset; `original`: full-color icon. */
  tintMode: 'monochrome' | 'adaptive' | 'original';
  fallbackLabel: string;
  fallbackIconName: string;
  fromCache: boolean;
}

export interface ResolvedFallbackIcon {
  kind: 'fallback';
  scheme: null;
  slug: string;
  fallbackLabel: string;
  fallbackIconName: string;
}

export type ResolvedIconUri =
  | ResolvedPhosphorIcon
  | ResolvedRemoteIcon
  | ResolvedFallbackIcon;

export type IconCacheResolver = (
  url: string,
  parsed: ParsedIconUri,
) => Promise<string | null>;

const builtinPhosphorRegistry: Record<string, Icon> = {
  Alarm,
  Bell,
  BookmarkSimple,
  CalendarBlank,
  ChartLineUp,
  CheckSquare,
  Clock,
  Cloud,
  CloudRain,
  Code,
  Compass,
  Cpu,
  Cube,
  CurrencyDollar,
  Database,
  Fire,
  Flame,
  Folder,
  Gear,
  GithubLogo,
  Globe,
  HardDrives,
  Heart,
  House,
  Lightning,
  Link,
  ListChecks,
  MagnifyingGlass,
  Moon,
  MusicNotes,
  Newspaper,
  NotePencil,
  Pulse,
  Rss,
  Sparkle,
  SquaresFour,
  Star,
  Sun,
  Terminal,
  Timer,
  TrendUp,
  Wind,
};

const phosphorRegistry = new Map<string, Icon>(Object.entries(builtinPhosphorRegistry));

let activeCacheResolver: IconCacheResolver | null = null;

function toPascalCase(input: string): string {
  // Already PascalCase / camelCase without separators
  if (!input.includes('-') && !input.includes('_') && !input.includes('.')) {
    return input.charAt(0).toUpperCase() + input.slice(1);
  }
  return input
    .split(/[-_.]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join('');
}

function toKebabSlug(input: string): string {
  return input
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[_.]+/g, '-')
    .toLowerCase();
}

function normalizeRemoteSlug(rawSlug: string): string | null {
  const stripped = rawSlug.trim().replace(/\.(?:svg|png|webp)$/i, '');
  if (!stripped || stripped.includes('..') || !SLUG_RE.test(stripped)) {
    return null;
  }
  return stripped.toLowerCase();
}

function normalizeCdnBaseUrl(rawBase?: string): string {
  if (!rawBase) return DEFAULT_ICON_CDN_BASE_URL;
  const trimmed = rawBase.trim().replace(/\/+$/, '');
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' || parsed.username || parsed.password) {
      return DEFAULT_ICON_CDN_BASE_URL;
    }
    return parsed.toString().replace(/\/+$/, '');
  } catch {
    return DEFAULT_ICON_CDN_BASE_URL;
  }
}

function buildFallbackLabel(slug: string, explicitLabel?: string): string {
  const source = (explicitLabel ?? slug).replace(/[^A-Za-z0-9\u4e00-\u9fff]+/g, '');
  if (!source) return '?';
  return source.slice(0, 2).toUpperCase();
}

/**
 * Registers additional local Phosphor icon components for `ph:` resolution.
 */
export function registerLocalPhosphorIcons(icons: Record<string, Icon>): void {
  for (const [name, comp] of Object.entries(icons)) {
    phosphorRegistry.set(toPascalCase(name), comp);
  }
}

/**
 * Looks up a registered local Phosphor icon component by PascalCase or kebab-case name.
 */
export function getLocalPhosphorIcon(name: string): Icon | null {
  const canonical = toPascalCase(name.trim());
  return phosphorRegistry.get(canonical) ?? null;
}

/**
 * Registers an async L3 cache resolver (e.g., IndexedDB) for remote icon URIs (`si:`/`sh:`/`di:`).
 * Track A plugs its L3 cache here without changing `parseIconUri` / `resolveIconUri` signatures.
 */
export function registerIconCacheResolver(
  resolver: IconCacheResolver | null,
): () => void {
  activeCacheResolver = resolver;
  return () => {
    if (activeCacheResolver === resolver) {
      activeCacheResolver = null;
    }
  };
}

/**
 * Parses an OhMyTab icon URI (`ph:`, `si:`, `sh:`, `di:`, or bare Phosphor icon name).
 * Returns `null` for empty, malformed, unsupported-scheme, or unsafe inputs.
 */
export function parseIconUri(rawUri: string): ParsedIconUri | null {
  const trimmed = rawUri.trim();
  if (!trimmed || trimmed.length > 96) return null;

  const colonIdx = trimmed.indexOf(':');
  if (colonIdx === -1) {
    if (!BARE_PHOSPHOR_RE.test(trimmed)) return null;
    const iconName = toPascalCase(trimmed);
    return {
      scheme: 'ph',
      slug: toKebabSlug(iconName),
      iconName,
      raw: trimmed,
    };
  }

  const rawScheme = trimmed.slice(0, colonIdx).toLowerCase();
  const rest = trimmed.slice(colonIdx + 1).trim();
  if (!SUPPORTED_SCHEMES.has(rawScheme as IconUriScheme) || !rest) {
    return null;
  }

  const scheme = rawScheme as IconUriScheme;
  if (scheme === 'ph') {
    if (!BARE_PHOSPHOR_RE.test(rest)) return null;
    const iconName = toPascalCase(rest);
    return {
      scheme: 'ph',
      slug: toKebabSlug(iconName),
      iconName,
      raw: trimmed,
    };
  }

  const slug = normalizeRemoteSlug(rest);
  if (!slug) return null;
  return {
    scheme,
    slug,
    raw: trimmed,
  };
}

/**
 * Synchronously resolves an icon URI into a local Phosphor component, a remote
 * CDN SVG descriptor (with fallback URL & tint strategy), or a safe fallback badge.
 */
export function resolveIconUri(
  rawUri: string,
  options: ResolveIconUriOptions = {},
): ResolvedIconUri {
  const fallbackIconName = toPascalCase(
    options.fallbackIconName?.trim() || DEFAULT_FALLBACK_PH_ICON,
  );
  const parsed = parseIconUri(rawUri);

  if (!parsed) {
    return {
      kind: 'fallback',
      scheme: null,
      slug: '',
      fallbackLabel: buildFallbackLabel('', options.fallbackLabel),
      fallbackIconName,
    };
  }

  const fallbackLabel = buildFallbackLabel(parsed.slug, options.fallbackLabel);

  if (parsed.scheme === 'ph') {
    const iconName = parsed.iconName ?? toPascalCase(parsed.slug);
    return {
      kind: 'phosphor',
      scheme: 'ph',
      slug: parsed.slug,
      iconName,
      component: phosphorRegistry.get(iconName) ?? null,
      fallbackLabel,
    };
  }

  const cdnBase = normalizeCdnBaseUrl(options.iconCdnBaseUrl);
  const mode: ResolvedColorMode = options.mode ?? 'light';
  let remoteUrl: string;
  let fallbackUrl: string | undefined;
  let tintMode: ResolvedRemoteIcon['tintMode'];

  if (parsed.scheme === 'si') {
    remoteUrl = `${cdnBase}/npm/simple-icons@latest/icons/${parsed.slug}.svg`;
    tintMode = 'monochrome';
  } else if (parsed.scheme === 'sh') {
    // In dark UI mode, prefer `-light` foreground icon; in light UI mode, prefer `-dark`.
    const variant = mode === 'dark' ? 'light' : 'dark';
    remoteUrl = `${cdnBase}/gh/selfhst/icons@main/svg/${parsed.slug}-${variant}.svg`;
    fallbackUrl = `${cdnBase}/gh/selfhst/icons@main/svg/${parsed.slug}.svg`;
    tintMode = 'adaptive';
  } else {
    remoteUrl = `${cdnBase}/gh/homarr-labs/dashboard-icons@main/svg/${parsed.slug}.svg`;
    fallbackUrl = `${cdnBase}/gh/homarr-labs/dashboard-icons@main/png/${parsed.slug}.png`;
    tintMode = 'original';
  }

  if (options.cachedUrl) {
    return {
      kind: 'remote-svg',
      scheme: parsed.scheme,
      slug: parsed.slug,
      url: options.cachedUrl,
      fallbackUrl: remoteUrl,
      tintMode,
      fallbackLabel,
      fallbackIconName,
      fromCache: true,
    };
  }

  return {
    kind: 'remote-svg',
    scheme: parsed.scheme,
    slug: parsed.slug,
    url: remoteUrl,
    fallbackUrl,
    tintMode,
    fallbackLabel,
    fallbackIconName,
    fromCache: false,
  };
}

/**
 * Async wrapper around `resolveIconUri` that consults the registered L3 cache
 * resolver (when installed by Track A) for remote icon URIs.
 */
export async function resolveIconUriAsync(
  rawUri: string,
  options: ResolveIconUriOptions = {},
): Promise<ResolvedIconUri> {
  const syncResult = resolveIconUri(rawUri, options);
  if (
    syncResult.kind !== 'remote-svg' ||
    syncResult.fromCache ||
    !activeCacheResolver
  ) {
    return syncResult;
  }

  const parsed = parseIconUri(rawUri);
  if (!parsed) return syncResult;

  try {
    const cachedUrl = await activeCacheResolver(syncResult.url, parsed);
    if (cachedUrl) {
      return {
        ...syncResult,
        url: cachedUrl,
        fallbackUrl: syncResult.url,
        fromCache: true,
      };
    }
  } catch {
    // Fall back to direct CDN descriptor on cache errors
  }

  return syncResult;
}

/* ── L3 IndexedDB Icon Cache (`si:` / `sh:` / `di:`) ─────────────────────── */

const ICON_CACHE_DB = 'omt-icon-cache-v1';
const ICON_CACHE_STORE = 'icons';
const ICON_CACHE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const ICON_MAX_BYTES = 128 * 1024;

interface IconCacheRecord {
  url: string;
  blob: Blob;
  cachedAt: number;
}

const memoryBlobUrlCache = new Map<string, string>();
let iconDbPromise: Promise<IDBDatabase | null> | null = null;
let l3CacheInstalled = false;

function openIconCacheDb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  if (iconDbPromise) return iconDbPromise;

  iconDbPromise = new Promise((resolve) => {
    try {
      const req = indexedDB.open(ICON_CACHE_DB, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(ICON_CACHE_STORE)) {
          db.createObjectStore(ICON_CACHE_STORE, { keyPath: 'url' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return iconDbPromise;
}

async function readIconFromDb(url: string): Promise<Blob | null> {
  const db = await openIconCacheDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(ICON_CACHE_STORE, 'readonly');
      const req = tx.objectStore(ICON_CACHE_STORE).get(url);
      req.onsuccess = () => {
        const rec = req.result as IconCacheRecord | undefined;
        if (!rec || Date.now() - rec.cachedAt > ICON_CACHE_TTL_MS) {
          resolve(null);
          return;
        }
        resolve(rec.blob);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeIconToDb(url: string, blob: Blob): Promise<void> {
  const db = await openIconCacheDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(ICON_CACHE_STORE, 'readwrite');
      tx.objectStore(ICON_CACHE_STORE).put({
        url,
        blob,
        cachedAt: Date.now(),
      } satisfies IconCacheRecord);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * Installs the L3 IndexedDB + in-memory ObjectURL cache for remote icon URIs.
 * Safe to call multiple times; falls back gracefully in offline/non-IDB environments.
 */
export function installIconL3Cache(): () => void {
  if (l3CacheInstalled) {
    return () => {};
  }
  l3CacheInstalled = true;

  const unregister = registerIconCacheResolver(async (url) => {
    const existing = memoryBlobUrlCache.get(url);
    if (existing) return existing;

    const cachedBlob = await readIconFromDb(url);
    if (cachedBlob && typeof URL.createObjectURL === 'function') {
      const objUrl = URL.createObjectURL(cachedBlob);
      memoryBlobUrlCache.set(url, objUrl);
      return objUrl;
    }

    if (typeof fetch !== 'function') return null;
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:') return null;
      const res = await fetch(url, {
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
      });
      if (!res.ok) return null;
      const contentType = (res.headers.get('content-type') ?? '').toLowerCase();
      if (
        !contentType.includes('image/svg') &&
        !contentType.includes('image/png') &&
        !contentType.includes('image/webp')
      ) {
        return null;
      }
      const blob = await res.blob();
      if (blob.size === 0 || blob.size > ICON_MAX_BYTES) return null;
      await writeIconToDb(url, blob);
      if (typeof URL.createObjectURL === 'function') {
        const objUrl = URL.createObjectURL(blob);
        memoryBlobUrlCache.set(url, objUrl);
        return objUrl;
      }
    } catch {
      // Offline or blocked — caller falls back cleanly to monogram/Phosphor
    }
    return null;
  });

  return () => {
    l3CacheInstalled = false;
    unregister();
  };
}

export function clearIconMemoryCache(): void {
  for (const objUrl of memoryBlobUrlCache.values()) {
    if (typeof URL.revokeObjectURL === 'function') {
      URL.revokeObjectURL(objUrl);
    }
  }
  memoryBlobUrlCache.clear();
}
