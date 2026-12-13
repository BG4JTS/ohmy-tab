import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { useSettingsStore } from '@/stores/use-settings-store';
import { type LocalePreference, type ResolvedLocale, resolveLocale } from './core';
import type { MessageKey } from './messages-en';
import {
  ensureLocaleLoaded,
  getLocaleStoreVersion,
  subscribeLocaleStore,
  translateRuntime,
} from './runtime';

export function useI18n(): {
  locale: LocalePreference;
  resolvedLocale: ResolvedLocale;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
} {
  const locale = useSettingsStore((s) => s.locale);
  const resolvedLocale = resolveLocale(locale);
  const version = useSyncExternalStore(
    subscribeLocaleStore,
    getLocaleStoreVersion,
    getLocaleStoreVersion,
  );

  useEffect(() => {
    void ensureLocaleLoaded(resolvedLocale);
  }, [resolvedLocale]);

  const t = useCallback(
    (key: MessageKey, params?: Record<string, string | number>) => {
      // Reference `version` so callbacks re-evaluate once the active locale chunk resolves
      void version;
      return translateRuntime(resolvedLocale, key, params);
    },
    [resolvedLocale, version],
  );

  return { locale, resolvedLocale, t };
}
