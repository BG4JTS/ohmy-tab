export const WIDGET_KV_PREFIX = 'widget-kv:';
const WIDGET_KV_INDEX_PREFIX = 'widget-kv-index:';

export const WIDGET_STORAGE_MAX_TOTAL_BYTES = 512 * 1024; // 512 KB per instance
export const WIDGET_STORAGE_MAX_KEY_BYTES = 64 * 1024; // 64 KB per key
export const WIDGET_STORAGE_MAX_KEYS = 100;
const MAX_KEY_NAME_LENGTH = 128;

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonValue[] | { [key: string]: JsonValue };

export interface WidgetStorageBackend {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string) => Promise<void>;
  remove: (keys: string[]) => Promise<void>;
}

export interface WidgetStorageUsage {
  totalBytes: number;
  keyCount: number;
  maxTotalBytes: number;
  maxKeys: number;
}

export class WidgetStorageError extends Error {
  readonly code:
    | 'INVALID_INSTANCE'
    | 'INVALID_KEY'
    | 'INVALID_VALUE'
    | 'KEY_TOO_LARGE'
    | 'QUOTA_EXCEEDED'
    | 'MAX_KEYS_EXCEEDED';

  constructor(code: WidgetStorageError['code'], message: string) {
    super(message);
    this.name = 'WidgetStorageError';
    this.code = code;
  }
}

interface ChromeLocalStorage {
  get: (keys: string | string[]) => Promise<Record<string, unknown>>;
  set: (items: Record<string, unknown>) => Promise<void>;
  remove: (keys: string | string[]) => Promise<void>;
}

function getChromeLocalStorage(): ChromeLocalStorage | null {
  const g = globalThis as unknown as {
    chrome?: { storage?: { local?: ChromeLocalStorage } };
  };
  return g.chrome?.storage?.local ?? null;
}

export function createDefaultStorageBackend(): WidgetStorageBackend {
  return {
    async get(key: string): Promise<string | null> {
      const ext = getChromeLocalStorage();
      if (ext) {
        const record = await ext.get(key);
        const raw = record[key];
        return typeof raw === 'string' ? raw : null;
      }
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem(key);
      }
      return null;
    },
    async set(key: string, value: string): Promise<void> {
      const ext = getChromeLocalStorage();
      if (ext) {
        await ext.set({ [key]: value });
        return;
      }
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(key, value);
      }
    },
    async remove(keys: string[]): Promise<void> {
      if (keys.length === 0) return;
      const ext = getChromeLocalStorage();
      if (ext) {
        await ext.remove(keys);
        return;
      }
      if (typeof localStorage !== 'undefined') {
        for (const k of keys) {
          localStorage.removeItem(k);
        }
      }
    },
  };
}

function assertValidInstanceId(instanceId: string): void {
  if (
    typeof instanceId !== 'string' ||
    instanceId.length === 0 ||
    instanceId.length > 128 ||
    instanceId.includes(':') ||
    FORBIDDEN_KEYS.has(instanceId)
  ) {
    throw new WidgetStorageError('INVALID_INSTANCE', 'Invalid widget instanceId.');
  }
}

function assertValidKey(key: string): void {
  if (
    typeof key !== 'string' ||
    key.length === 0 ||
    key.length > MAX_KEY_NAME_LENGTH ||
    FORBIDDEN_KEYS.has(key)
  ) {
    throw new WidgetStorageError(
      'INVALID_KEY',
      `Key must be a non-empty string up to ${MAX_KEY_NAME_LENGTH} characters.`,
    );
  }
}

function byteLengthUtf8(str: string): number {
  return new TextEncoder().encode(str).byteLength;
}

function serializeJsonValue(value: unknown): string {
  if (value === undefined || typeof value === 'function' || typeof value === 'symbol') {
    throw new WidgetStorageError(
      'INVALID_VALUE',
      'Only JSON-serializable values are allowed.',
    );
  }
  try {
    const serialized = JSON.stringify(value);
    if (typeof serialized !== 'string') {
      throw new WidgetStorageError(
        'INVALID_VALUE',
        'Only JSON-serializable values are allowed.',
      );
    }
    return serialized;
  } catch (err) {
    if (err instanceof WidgetStorageError) throw err;
    throw new WidgetStorageError('INVALID_VALUE', 'Value is not JSON-serializable.');
  }
}

export function buildWidgetKvKey(instanceId: string, key: string): string {
  return `${WIDGET_KV_PREFIX}${instanceId}:${key}`;
}

function buildIndexKey(instanceId: string): string {
  return `${WIDGET_KV_INDEX_PREFIX}${instanceId}`;
}

async function readIndex(
  backend: WidgetStorageBackend,
  instanceId: string,
): Promise<Record<string, number>> {
  const raw = await backend.get(buildIndexKey(instanceId));
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {};
    }
    const clean: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (
        !FORBIDDEN_KEYS.has(k) &&
        typeof v === 'number' &&
        Number.isFinite(v) &&
        v >= 0
      ) {
        clean[k] = v;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

async function writeIndex(
  backend: WidgetStorageBackend,
  instanceId: string,
  index: Record<string, number>,
): Promise<void> {
  const keys = Object.keys(index);
  if (keys.length === 0) {
    await backend.remove([buildIndexKey(instanceId)]);
    return;
  }
  await backend.set(buildIndexKey(instanceId), JSON.stringify(index));
}

export interface WidgetStorageService {
  get: (instanceId: string, key: string) => Promise<JsonValue | null>;
  set: (instanceId: string, key: string, value: unknown) => Promise<void>;
  remove: (instanceId: string, key: string) => Promise<void>;
  clear: (instanceId: string) => Promise<void>;
  listKeys: (instanceId: string) => Promise<string[]>;
  getUsage: (instanceId: string) => Promise<WidgetStorageUsage>;
}

export function createWidgetStorageService(
  backend: WidgetStorageBackend = createDefaultStorageBackend(),
): WidgetStorageService {
  return {
    async get(instanceId: string, key: string): Promise<JsonValue | null> {
      assertValidInstanceId(instanceId);
      assertValidKey(key);
      const raw = await backend.get(buildWidgetKvKey(instanceId, key));
      if (raw === null) return null;
      try {
        return JSON.parse(raw) as JsonValue;
      } catch {
        return null;
      }
    },

    async set(instanceId: string, key: string, value: unknown): Promise<void> {
      assertValidInstanceId(instanceId);
      assertValidKey(key);

      const serialized = serializeJsonValue(value);
      const entryBytes = byteLengthUtf8(serialized);
      if (entryBytes > WIDGET_STORAGE_MAX_KEY_BYTES) {
        throw new WidgetStorageError(
          'KEY_TOO_LARGE',
          `Value exceeds per-key limit of ${WIDGET_STORAGE_MAX_KEY_BYTES} bytes.`,
        );
      }

      const index = await readIndex(backend, instanceId);
      const isNewKey = !Object.hasOwn(index, key);
      const existingKeyCount = Object.keys(index).length;
      if (isNewKey && existingKeyCount >= WIDGET_STORAGE_MAX_KEYS) {
        throw new WidgetStorageError(
          'MAX_KEYS_EXCEEDED',
          `Instance exceeded maximum of ${WIDGET_STORAGE_MAX_KEYS} keys.`,
        );
      }

      const currentTotal = Object.values(index).reduce((sum, n) => sum + n, 0);
      const previousBytes = index[key] ?? 0;
      const nextTotal = currentTotal - previousBytes + entryBytes;
      if (nextTotal > WIDGET_STORAGE_MAX_TOTAL_BYTES) {
        throw new WidgetStorageError(
          'QUOTA_EXCEEDED',
          `Instance storage quota of ${WIDGET_STORAGE_MAX_TOTAL_BYTES} bytes exceeded.`,
        );
      }

      await backend.set(buildWidgetKvKey(instanceId, key), serialized);
      index[key] = entryBytes;
      await writeIndex(backend, instanceId, index);
    },

    async remove(instanceId: string, key: string): Promise<void> {
      assertValidInstanceId(instanceId);
      assertValidKey(key);
      const index = await readIndex(backend, instanceId);
      await backend.remove([buildWidgetKvKey(instanceId, key)]);
      if (Object.hasOwn(index, key)) {
        delete index[key];
        await writeIndex(backend, instanceId, index);
      }
    },

    async clear(instanceId: string): Promise<void> {
      assertValidInstanceId(instanceId);
      const index = await readIndex(backend, instanceId);
      const keysToRemove = Object.keys(index).map((k) =>
        buildWidgetKvKey(instanceId, k),
      );
      keysToRemove.push(buildIndexKey(instanceId));
      await backend.remove(keysToRemove);
    },

    async listKeys(instanceId: string): Promise<string[]> {
      assertValidInstanceId(instanceId);
      const index = await readIndex(backend, instanceId);
      return Object.keys(index);
    },

    async getUsage(instanceId: string): Promise<WidgetStorageUsage> {
      assertValidInstanceId(instanceId);
      const index = await readIndex(backend, instanceId);
      const keys = Object.keys(index);
      const totalBytes = Object.values(index).reduce((sum, n) => sum + n, 0);
      return {
        totalBytes,
        keyCount: keys.length,
        maxTotalBytes: WIDGET_STORAGE_MAX_TOTAL_BYTES,
        maxKeys: WIDGET_STORAGE_MAX_KEYS,
      };
    },
  };
}

export const defaultWidgetStorage = createWidgetStorageService();

export function clearWidgetInstanceStorage(instanceId: string): Promise<void> {
  return defaultWidgetStorage.clear(instanceId);
}
