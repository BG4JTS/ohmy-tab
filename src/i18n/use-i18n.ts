import { useCallback } from 'react';
import { useSettingsStore } from '@/stores/use-settings-store';
import {
  type LocalePreference,
  type MessageKey,
  type ResolvedLocale,
  resolveLocale,
  translate,
} from './messages';

export function useI18n(): {
  locale: LocalePreference;
  resolvedLocale: ResolvedLocale;
  t: (key: MessageKey, params?: Record<string, string | number>) => string;
} {
  const locale = useSettingsStore((s) => s.locale);
  const resolvedLocale = resolveLocale(locale);
  const t = useCallback(
    (key: MessageKey, params?: Record<string, string | number>) =>
      translate(resolvedLocale, key, params),
    [resolvedLocale],
  );
  return { locale, resolvedLocale, t };
}
