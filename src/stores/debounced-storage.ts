import type { StateStorage } from 'zustand/middleware';
import {
  getChromeGlobal,
  type RuntimeStorageArea,
  type RuntimeStorageChange,
  type RuntimeStorageOnChanged,
} from '@/utils/runtime-globals';

export type ExtensionStorageArea = RuntimeStorageArea;

export function getExtensionLocalStorage(): ExtensionStorageArea | null {
  return getChromeGlobal()?.storage?.local ?? null;
}

function getExtensionStorageOnChanged(): RuntimeStorageOnChanged | null {
  return getChromeGlobal()?.storage?.onChanged ?? null;
}

export interface DebouncedStorageController {
  storage: StateStorage;
  flush: () => Promise<void>;
  getLastWritten: (key: string) => string | null;
  dispose: () => void;
}

export function isQuotaExceededError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const record = err as { name?: unknown; code?: unknown; message?: unknown };
  if (
    record.name === 'QuotaExceededError' ||
    record.name === 'NS_ERROR_DOM_QUOTA_REACHED'
  ) {
    return true;
  }
  if (record.code === 22 || record.code === 1014) {
    return true;
  }
  return typeof record.message === 'string' && /quota/i.test(record.message);
}

function notifyQuotaExceeded(key: string, err: unknown): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent('omt:storage-quota-exceeded', {
      detail: { key, error: err instanceof Error ? err.message : String(err) },
    }),
  );
}

export function createDebouncedStorage(debounceMs = 300): DebouncedStorageController {
  const pendingWrites = new Map<string, string>();
  const lastWritten = new Map<string, string>();
  const writeChains = new Map<string, Promise<void>>();
  let timer: ReturnType<typeof setTimeout> | null = null;

  const commitOne = (name: string, value: string): Promise<void> => {
    const prevChain = writeChains.get(name) ?? Promise.resolve();
    const nextChain = prevChain.then(async () => {
      const prevWritten = lastWritten.get(name);
      // Record before awaiting so self-emitted storage.onChanged events are ignored.
      lastWritten.set(name, value);
      const extStorage = getExtensionLocalStorage();
      if (extStorage) {
        try {
          await extStorage.set({ [name]: value });
        } catch (err) {
          if (prevWritten === undefined) lastWritten.delete(name);
          else lastWritten.set(name, prevWritten);
          if (isQuotaExceededError(err)) {
            notifyQuotaExceeded(name, err);
          }
          console.warn(
            `[OhMyTab] Failed to persist "${name}" to extension storage:`,
            err,
          );
        }
        return;
      }
      if (typeof localStorage !== 'undefined') {
        try {
          localStorage.setItem(name, value);
        } catch (err) {
          if (prevWritten === undefined) lastWritten.delete(name);
          else lastWritten.set(name, prevWritten);
          if (isQuotaExceededError(err)) {
            notifyQuotaExceeded(name, err);
          }
          console.warn(`[OhMyTab] Failed to persist "${name}" to localStorage:`, err);
        }
      }
    });
    writeChains.set(name, nextChain);
    void nextChain.finally(() => {
      if (writeChains.get(name) === nextChain) {
        writeChains.delete(name);
      }
    });
    return nextChain;
  };

  const flush = async (): Promise<void> => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    if (pendingWrites.size === 0) return;

    const entries = Array.from(pendingWrites.entries());
    pendingWrites.clear();
    await Promise.all(entries.map(([k, v]) => commitOne(k, v)));
  };

  const onPageHide = () => {
    void flush();
  };

  const onVisibilityChange = () => {
    if (typeof document !== 'undefined' && document.hidden) {
      void flush();
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('pagehide', onPageHide);
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', onVisibilityChange);
  }

  const storage: StateStorage = {
    getItem: async (name: string): Promise<string | null> => {
      if (pendingWrites.has(name)) {
        return pendingWrites.get(name) ?? null;
      }
      const extStorage = getExtensionLocalStorage();
      if (extStorage) {
        const record = await extStorage.get(name);
        const val = record[name];
        return typeof val === 'string' ? val : null;
      }
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem(name);
      }
      return null;
    },
    setItem: (name: string, value: string): void => {
      pendingWrites.set(name, value);
      if (timer !== null) {
        clearTimeout(timer);
      }
      timer = setTimeout(() => {
        timer = null;
        void flush();
      }, debounceMs);
    },
    removeItem: async (name: string): Promise<void> => {
      pendingWrites.delete(name);
      lastWritten.delete(name);
      const extStorage = getExtensionLocalStorage();
      if (extStorage) {
        await extStorage.remove(name);
        return;
      }
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(name);
      }
    },
  };

  const dispose = () => {
    if (timer !== null) {
      clearTimeout(timer);
      timer = null;
    }
    if (typeof window !== 'undefined') {
      window.removeEventListener('pagehide', onPageHide);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', onVisibilityChange);
    }
  };

  return {
    storage,
    flush,
    getLastWritten: (key: string) => lastWritten.get(key) ?? null,
    dispose,
  };
}

export function subscribeCrossTabStorage(
  storageKey: string,
  getLastWritten: (key: string) => string | null,
  onExternalValue: (rawValue: string) => void,
): () => void {
  const cleanups: Array<() => void> = [];

  const extOnChanged = getExtensionStorageOnChanged();
  if (extOnChanged) {
    const onExtChange = (
      changes: Record<string, RuntimeStorageChange>,
      areaName: string,
    ) => {
      if (areaName !== 'local') return;
      const change = changes[storageKey];
      if (!change || typeof change.newValue !== 'string') return;
      if (change.newValue === getLastWritten(storageKey)) return;
      onExternalValue(change.newValue);
    };
    extOnChanged.addListener(onExtChange);
    cleanups.push(() => extOnChanged.removeListener(onExtChange));
  }

  if (typeof window !== 'undefined') {
    const onWindowStorage = (event: StorageEvent) => {
      if (event.key !== storageKey || typeof event.newValue !== 'string') return;
      if (event.newValue === getLastWritten(storageKey)) return;
      onExternalValue(event.newValue);
    };
    window.addEventListener('storage', onWindowStorage);
    cleanups.push(() => window.removeEventListener('storage', onWindowStorage));
  }

  return () => {
    for (const cleanup of cleanups) {
      cleanup();
    }
  };
}
