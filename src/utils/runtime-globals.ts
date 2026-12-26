/**
 * Typed accessors for browser/extension globals so call sites never need
 * `as unknown as` casts for `globalThis.chrome` or `window.webkitAudioContext`.
 */

export interface RuntimeStorageArea {
  get: (keys: string | string[]) => Promise<Record<string, unknown>>;
  set: (items: Record<string, unknown>) => Promise<void>;
  remove: (keys: string | string[]) => Promise<void>;
}

export interface RuntimeStorageChange {
  oldValue?: unknown;
  newValue?: unknown;
}

export interface RuntimeStorageOnChanged {
  addListener: (
    listener: (changes: Record<string, RuntimeStorageChange>, areaName: string) => void,
  ) => void;
  removeListener: (
    listener: (changes: Record<string, RuntimeStorageChange>, areaName: string) => void,
  ) => void;
}

export interface RuntimePermissionsApi {
  contains: (perms: { permissions?: string[]; origins?: string[] }) => Promise<boolean>;
  request: (perms: { permissions?: string[]; origins?: string[] }) => Promise<boolean>;
  remove?: (perms: { permissions?: string[]; origins?: string[] }) => Promise<boolean>;
  getAll?: () => Promise<{ permissions?: string[]; origins?: string[] }>;
}

export interface RuntimeBookmarkNode {
  id: string;
  title: string;
  url?: string;
  children?: RuntimeBookmarkNode[];
}

export interface RuntimeChromeApi {
  storage?: {
    local?: RuntimeStorageArea;
    onChanged?: RuntimeStorageOnChanged;
  };
  permissions?: RuntimePermissionsApi;
  bookmarks?: {
    getTree: () => Promise<RuntimeBookmarkNode[]>;
  };
  topSites?: {
    get: () => Promise<Array<{ title?: string; url?: string }>>;
  };
  runtime?: {
    getURL?: (path: string) => string;
    getManifest?: () => { version?: string };
  };
}

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext;
  }
}

export function getChromeGlobal(): RuntimeChromeApi | null {
  const candidate = Reflect.get(globalThis, 'chrome');
  if (typeof candidate !== 'object' || candidate === null) {
    return null;
  }
  return candidate as RuntimeChromeApi;
}

export function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return window.AudioContext ?? window.webkitAudioContext ?? null;
}

export function getExtensionVersion(): string {
  try {
    const manifestVersion = getChromeGlobal()?.runtime?.getManifest?.()?.version;
    if (typeof manifestVersion === 'string' && manifestVersion) {
      return manifestVersion;
    }
  } catch {
    // Fallback to build-time package version in non-extension contexts
  }
  return typeof __OMT_VERSION__ !== 'undefined' ? __OMT_VERSION__ : '1.0.0';
}
