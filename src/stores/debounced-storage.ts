import type { StateStorage } from 'zustand/middleware';

export interface ExtensionStorageArea {
  get: (key: string) => Promise<Record<string, unknown>>;
  set: (items: Record<string, unknown>) => Promise<void>;
  remove: (key: string) => Promise<void>;
}

interface ExtensionStorageChange {
  oldValue?: unknown;
  newValue?: unknown;
}

interface ExtensionStorageOnChanged {
  addListener: (
    listener: (
      changes: Record<string, ExtensionStorageChange>,
      areaName: string,
    ) => void,
  ) => void;
  removeListener: (
    listener: (
      changes: Record<string, ExtensionStorageChange>,
      areaName: string,
    ) => void,
  ) => void;
}

interface ChromeStorageGlobal {
  chrome?: {
    storage?: {
      local?: ExtensionStorageArea;
      onChanged?: ExtensionStorageOnChanged;
    };
  };
}

export function getExtensionLocalStorage(): ExtensionStorageArea | null {
  const globalChrome = (globalThis as unknown as ChromeStorageGlobal).chrome;
  return globalChrome?.storage?.local ?? null;
}

export function getExtensionStorageOnChanged(): ExtensionStorageOnChanged | null {
  const globalChrome = (globalThis as unknown as ChromeStorageGlobal).chrome;
  return globalChrome?.storage?.onChanged ?? null;
}

export interface DebouncedStorageController {
  storage: StateStorage;
  flush: () => Promise<void>;
  getLastWritten: (key: string) => string | null;
  dispose: () => void;
}

export function createDebouncedStorage(debounceMs = 300): DebouncedStorageController {
  const pendingWrites = new Map<string, string>();
  const lastWritten = new Map<string, string>();
  let timer: ReturnType<typeof setTimeout> | null = null;

  const commitOne = async (name: string, value: string): Promise<void> => {
    const extStorage = getExtensionLocalStorage();
    if (extStorage) {
      try {
        await extStorage.set({ [name]: value });
        lastWritten.set(name, value);
      } catch (err) {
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
        lastWritten.set(name, value);
      } catch (err) {
        console.warn(`[OhMyTab] Failed to persist "${name}" to localStorage:`, err);
      }
    }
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
      changes: Record<string, ExtensionStorageChange>,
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
