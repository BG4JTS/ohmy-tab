import { formatMessage } from './core';
import { EN_CORE } from './locales/en-US/core';
import {
  DEFAULT_LOCALE,
  getLocaleFallbackChain,
  type ResolvedLocale,
} from './registry';
import type { I18nNamespace, MessageKey } from './types';

type NamespaceDict = Record<string, string>;
type NamespaceLoader = () => Promise<NamespaceDict>;

const NAMESPACE_LOADERS: Record<
  ResolvedLocale,
  Record<I18nNamespace, NamespaceLoader>
> = {
  'en-US': {
    core: () => Promise.resolve(EN_CORE),
    desktop: () => import('./locales/en-US/desktop').then((m) => m.EN_DESKTOP),
    studio: () => import('./locales/en-US/studio').then((m) => m.EN_STUDIO),
    'style-editor': () =>
      import('./locales/en-US/style-editor').then((m) => m.EN_STYLE_EDITOR),
    wallpaper: () => import('./locales/en-US/wallpaper').then((m) => m.EN_WALLPAPER),
    store: () => import('./locales/en-US/store').then((m) => m.EN_STORE),
    widgets: () => import('./locales/en-US/widgets').then((m) => m.EN_WIDGETS),
    debug: () => import('./locales/en-US/debug').then((m) => m.EN_DEBUG),
    help: () => import('./locales/en-US/help').then((m) => m.EN_HELP),
  },
  'zh-CN': {
    core: () => import('./locales/zh-CN/core').then((m) => m.ZH_CORE),
    desktop: () => import('./locales/zh-CN/desktop').then((m) => m.ZH_DESKTOP),
    studio: () => import('./locales/zh-CN/studio').then((m) => m.ZH_STUDIO),
    'style-editor': () =>
      import('./locales/zh-CN/style-editor').then((m) => m.ZH_STYLE_EDITOR),
    wallpaper: () => import('./locales/zh-CN/wallpaper').then((m) => m.ZH_WALLPAPER),
    store: () => import('./locales/zh-CN/store').then((m) => m.ZH_STORE),
    widgets: () => import('./locales/zh-CN/widgets').then((m) => m.ZH_WIDGETS),
    debug: () => import('./locales/zh-CN/debug').then((m) => m.ZH_DEBUG),
    help: () => import('./locales/zh-CN/help').then((m) => m.ZH_HELP),
  },
};

const loadedDicts: Record<ResolvedLocale, NamespaceDict> = {
  'en-US': { ...EN_CORE },
  'zh-CN': {},
};

const loadedNamespaces = new Set<string>(['en-US:core']);
const inflight = new Map<string, Promise<void>>();
const listeners = new Set<() => void>();
let snapshotVersion = 0;

function makeCacheKey(locale: ResolvedLocale, ns: I18nNamespace): string {
  return `${locale}:${ns}`;
}

function notify(): void {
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

export function isNamespaceLoaded(locale: ResolvedLocale, ns: I18nNamespace): boolean {
  return loadedNamespaces.has(makeCacheKey(locale, ns));
}

export function registerNamespaceDict(
  locale: ResolvedLocale,
  ns: I18nNamespace,
  dict: NamespaceDict,
): void {
  Object.assign(loadedDicts[locale], dict);
  loadedNamespaces.add(makeCacheKey(locale, ns));
  notify();
}

export function resetI18nRuntimeForTests(): void {
  loadedDicts['en-US'] = { ...EN_CORE };
  loadedDicts['zh-CN'] = {};
  loadedNamespaces.clear();
  loadedNamespaces.add('en-US:core');
  inflight.clear();
  notify();
}

function ensureSingleNamespace(
  locale: ResolvedLocale,
  ns: I18nNamespace,
): Promise<void> {
  const key = makeCacheKey(locale, ns);
  if (loadedNamespaces.has(key)) {
    return Promise.resolve();
  }

  const existing = inflight.get(key);
  if (existing) {
    return existing;
  }

  const loader = NAMESPACE_LOADERS[locale][ns];
  const task = loader()
    .then((dict) => {
      Object.assign(loadedDicts[locale], dict);
      loadedNamespaces.add(key);
      inflight.delete(key);
      notify();
    })
    .catch(() => {
      inflight.delete(key);
    });

  inflight.set(key, task);
  return task;
}

/**
 * Lazily load one or more namespaces for `locale` (plus its BCP-47 fallback chain)
 * with in-flight deduplication.
 */
export function ensureNamespacesLoaded(
  locale: ResolvedLocale,
  namespaces: readonly I18nNamespace[],
): Promise<void> {
  const chain = getLocaleFallbackChain(locale);
  const tasks: Promise<void>[] = [];

  for (const chainLocale of chain) {
    for (const ns of namespaces) {
      if (!loadedNamespaces.has(makeCacheKey(chainLocale, ns))) {
        tasks.push(ensureSingleNamespace(chainLocale, ns));
      }
    }
  }

  if (tasks.length === 0) {
    return Promise.resolve();
  }
  return Promise.all(tasks).then(() => undefined);
}

export function translateRuntime(
  locale: ResolvedLocale,
  key: MessageKey | (string & {}),
  params?: Record<string, string | number>,
): string {
  const chain = getLocaleFallbackChain(locale);
  let template: string | undefined;

  for (const candidate of chain) {
    const hit = loadedDicts[candidate][key];
    if (hit !== undefined) {
      template = hit;
      break;
    }
  }

  if (template === undefined) {
    template = loadedDicts[DEFAULT_LOCALE][key] ?? key;
  }

  return formatMessage(template, params, locale);
}
