import {
  CORE_MESSAGES_EN,
  CORE_MESSAGES_ZH,
  formatMessage,
  type ResolvedLocale,
} from './core';
import type { MessageKey } from './messages-en';

const loadedDicts: Record<ResolvedLocale, Record<string, string>> = {
  'en-US': { ...CORE_MESSAGES_EN },
  'zh-CN': { ...CORE_MESSAGES_ZH },
};

const fullyLoaded = new Set<ResolvedLocale>();
const inflight = new Map<ResolvedLocale, Promise<void>>();
const listeners = new Set<() => void>();
let snapshotVersion = 0;

function notify() {
  snapshotVersion += 1;
  for (const listener of listeners) {
    listener();
  }
}

export function subscribeLocaleStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function getLocaleStoreVersion(): number {
  return snapshotVersion;
}

export function ensureLocaleLoaded(locale: ResolvedLocale): Promise<void> {
  if (fullyLoaded.has(locale)) {
    return Promise.resolve();
  }
  const existing = inflight.get(locale);
  if (existing) {
    return existing;
  }

  const task = (
    locale === 'zh-CN'
      ? import('./messages-zh').then((mod) => {
          loadedDicts['zh-CN'] = mod.MESSAGES_ZH;
        })
      : import('./messages-en').then((mod) => {
          loadedDicts['en-US'] = mod.MESSAGES_EN;
        })
  )
    .then(() => {
      fullyLoaded.add(locale);
      inflight.delete(locale);
      notify();
    })
    .catch(() => {
      inflight.delete(locale);
    });

  inflight.set(locale, task);
  return task;
}

export function translateRuntime(
  locale: ResolvedLocale,
  key: MessageKey,
  params?: Record<string, string | number>,
): string {
  const dict = loadedDicts[locale];
  const fallback = loadedDicts['en-US'];
  const template = dict[key] ?? fallback[key] ?? key;
  return formatMessage(template, params);
}
