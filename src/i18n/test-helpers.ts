import { EN_CORE } from './locales/en-US/core';
import { EN_DEBUG } from './locales/en-US/debug';
import { EN_DESKTOP } from './locales/en-US/desktop';
import { EN_HELP } from './locales/en-US/help';
import { EN_STORE } from './locales/en-US/store';
import { EN_STUDIO } from './locales/en-US/studio';
import { EN_STYLE_EDITOR } from './locales/en-US/style-editor';
import { EN_WALLPAPER } from './locales/en-US/wallpaper';
import { EN_WIDGETS } from './locales/en-US/widgets';
import { ZH_CORE } from './locales/zh-CN/core';
import { ZH_DEBUG } from './locales/zh-CN/debug';
import { ZH_DESKTOP } from './locales/zh-CN/desktop';
import { ZH_HELP } from './locales/zh-CN/help';
import { ZH_STORE } from './locales/zh-CN/store';
import { ZH_STUDIO } from './locales/zh-CN/studio';
import { ZH_STYLE_EDITOR } from './locales/zh-CN/style-editor';
import { ZH_WALLPAPER } from './locales/zh-CN/wallpaper';
import { ZH_WIDGETS } from './locales/zh-CN/widgets';
import type { ResolvedLocale } from './registry';
import {
  ensureNamespacesLoaded,
  registerNamespaceDict,
  resetI18nRuntimeForTests,
  translateRuntime,
} from './runtime';
import { I18N_NAMESPACES, type I18nNamespace, type MessageKey } from './types';

export const ALL_TEST_MESSAGES: Record<
  ResolvedLocale,
  Record<I18nNamespace, Record<string, string>>
> = {
  'en-US': {
    core: EN_CORE,
    desktop: EN_DESKTOP,
    studio: EN_STUDIO,
    'style-editor': EN_STYLE_EDITOR,
    wallpaper: EN_WALLPAPER,
    store: EN_STORE,
    widgets: EN_WIDGETS,
    debug: EN_DEBUG,
    help: EN_HELP,
  },
  'zh-CN': {
    core: ZH_CORE,
    desktop: ZH_DESKTOP,
    studio: ZH_STUDIO,
    'style-editor': ZH_STYLE_EDITOR,
    wallpaper: ZH_WALLPAPER,
    store: ZH_STORE,
    widgets: ZH_WIDGETS,
    debug: ZH_DEBUG,
    help: ZH_HELP,
  },
};

/**
 * Synchronously preload all (or specific) namespaces for Vitest tests.
 * Never import this file from production source code.
 */
export function preloadI18nSync(
  locales: readonly ResolvedLocale[] = ['en-US', 'zh-CN'],
  namespaces: readonly I18nNamespace[] = I18N_NAMESPACES,
): void {
  for (const locale of locales) {
    for (const ns of namespaces) {
      registerNamespaceDict(locale, ns, ALL_TEST_MESSAGES[locale][ns]);
    }
  }
}

export async function preloadI18nAsync(
  locale: ResolvedLocale,
  namespaces: readonly I18nNamespace[] = I18N_NAMESPACES,
): Promise<void> {
  await ensureNamespacesLoaded(locale, namespaces);
}

export function translateForTest(
  locale: ResolvedLocale,
  key: MessageKey,
  params?: Record<string, string | number>,
): string {
  preloadI18nSync([locale, 'en-US']);
  return translateRuntime(locale, key, params);
}

export { resetI18nRuntimeForTests };
