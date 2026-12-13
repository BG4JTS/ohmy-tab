import {
  formatMessage,
  type LocalePreference,
  type ResolvedLocale,
  resolveLocale,
} from './core';
import { MESSAGES_EN, type MessageKey } from './messages-en';
import { MESSAGES_ZH } from './messages-zh';

export type { LocalePreference, MessageKey, ResolvedLocale };
export { MESSAGES_EN, MESSAGES_ZH, resolveLocale };

export function translate(
  locale: ResolvedLocale,
  key: MessageKey,
  params?: Record<string, string | number>,
): string {
  const dict = locale === 'zh-CN' ? MESSAGES_ZH : MESSAGES_EN;
  const template = dict[key] ?? MESSAGES_EN[key] ?? key;
  return formatMessage(template, params);
}
