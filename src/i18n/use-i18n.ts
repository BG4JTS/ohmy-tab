import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { useSettingsStore } from '@/stores/use-settings-store';
import {
  formatDateTime,
  formatNumber,
  formatRelativeTime,
  type LocalePreference,
  type ResolvedLocale,
  resolveLocale,
} from './core';
import {
  ensureNamespacesLoaded,
  getLocaleStoreVersion,
  subscribeLocaleStore,
  translateRuntime,
} from './runtime';
import type {
  I18nNamespace,
  MessageParams,
  MessageTemplate,
  NamespaceMessageKey,
  TranslateFn,
} from './types';

export interface UseI18nResult<NS extends I18nNamespace = 'core'> {
  locale: LocalePreference;
  resolvedLocale: ResolvedLocale;
  t: TranslateFn<NamespaceMessageKey<'core' | NS>>;
  formatNumber: (value: number, options?: Intl.NumberFormatOptions) => string;
  formatRelativeTime: (
    value: number,
    unit: Intl.RelativeTimeFormatUnit,
    options?: Intl.RelativeTimeFormatOptions,
  ) => string;
  formatDateTime: (date: Date | number, options?: Intl.DateTimeFormatOptions) => string;
}

export function useI18n(): UseI18nResult<'core'>;
export function useI18n<NS extends I18nNamespace>(namespace: NS): UseI18nResult<NS>;
export function useI18n<const NS extends readonly I18nNamespace[]>(
  namespaces: NS,
): UseI18nResult<NS[number]>;
export function useI18n(
  namespaces?: I18nNamespace | readonly I18nNamespace[],
): UseI18nResult<I18nNamespace> {
  const locale = useSettingsStore((s) => s.locale);
  const resolvedLocale = resolveLocale(locale);
  const version = useSyncExternalStore(
    subscribeLocaleStore,
    getLocaleStoreVersion,
    getLocaleStoreVersion,
  );

  const nsKey = useMemo(() => {
    if (!namespaces) return 'core';
    if (typeof namespaces === 'string') {
      return namespaces === 'core' ? 'core' : `core,${namespaces}`;
    }
    const unique = new Set<I18nNamespace>(['core', ...namespaces]);
    return [...unique].sort().join(',');
  }, [namespaces]);

  const nsList = useMemo(() => nsKey.split(',') as I18nNamespace[], [nsKey]);

  useEffect(() => {
    void ensureNamespacesLoaded(resolvedLocale, nsList);
  }, [resolvedLocale, nsList]);

  const t = useCallback(
    <K extends NamespaceMessageKey<I18nNamespace>>(
      key: K,
      ...args: MessageParams<MessageTemplate<K>>
    ): string => {
      // Reference `version` so callbacks re-evaluate once namespace chunks resolve
      void version;
      const params = args[0] as Record<string, string | number> | undefined;
      return translateRuntime(resolvedLocale, key, params);
    },
    [resolvedLocale, version],
  );

  const fmtNumber = useCallback(
    (value: number, options?: Intl.NumberFormatOptions) =>
      formatNumber(value, resolvedLocale, options),
    [resolvedLocale],
  );

  const fmtRelativeTime = useCallback(
    (
      value: number,
      unit: Intl.RelativeTimeFormatUnit,
      options?: Intl.RelativeTimeFormatOptions,
    ) => formatRelativeTime(value, unit, resolvedLocale, options),
    [resolvedLocale],
  );

  const fmtDateTime = useCallback(
    (date: Date | number, options?: Intl.DateTimeFormatOptions) =>
      formatDateTime(date, resolvedLocale, options),
    [resolvedLocale],
  );

  return {
    locale,
    resolvedLocale,
    t,
    formatNumber: fmtNumber,
    formatRelativeTime: fmtRelativeTime,
    formatDateTime: fmtDateTime,
  };
}
