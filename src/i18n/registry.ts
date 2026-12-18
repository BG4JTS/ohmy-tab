export interface LocaleMeta {
  readonly code: ResolvedLocale;
  readonly label: string;
  readonly nativeLabel: string;
  readonly fallbackChain: readonly ResolvedLocale[];
  readonly commandId: string;
  readonly commandKeywords: string;
}

export const LOCALE_REGISTRY = {
  'en-US': {
    code: 'en-US',
    label: 'English',
    nativeLabel: 'English',
    fallbackChain: ['en-US'] as const,
    commandId: 'en',
    commandKeywords: 'en english language',
  },
  'zh-CN': {
    code: 'zh-CN',
    label: 'Simplified Chinese',
    nativeLabel: '简体中文',
    fallbackChain: ['zh-CN', 'en-US'] as const,
    commandId: 'zh',
    commandKeywords: 'zh chinese 中文 语言',
  },
} as const;

export type ResolvedLocale = keyof typeof LOCALE_REGISTRY;
export type LocalePreference = 'auto' | ResolvedLocale;

export const DEFAULT_LOCALE: ResolvedLocale = 'en-US';

export const SUPPORTED_LOCALES = ['en-US', 'zh-CN'] as const satisfies readonly [
  ResolvedLocale,
  ...ResolvedLocale[],
];

export const LOCALE_PREFERENCES = [
  'auto',
  ...SUPPORTED_LOCALES,
] as const satisfies readonly [LocalePreference, ...LocalePreference[]];

export function isSupportedLocale(value: string): value is ResolvedLocale {
  return Object.hasOwn(LOCALE_REGISTRY, value);
}

/**
 * Resolve any BCP-47 language tag (e.g. `zh-TW`, `zh-Hans-CN`, `en-GB`)
 * to the closest supported locale in `LOCALE_REGISTRY`.
 */
export function matchBcp47Locale(tag: string | null | undefined): ResolvedLocale {
  if (!tag) return DEFAULT_LOCALE;
  const normalized = tag.trim().toLowerCase().replaceAll('_', '-');
  if (!normalized) return DEFAULT_LOCALE;

  for (const supported of SUPPORTED_LOCALES) {
    if (supported.toLowerCase() === normalized) {
      return supported;
    }
  }

  const primarySubtag = normalized.split('-')[0];
  if (primarySubtag) {
    for (const supported of SUPPORTED_LOCALES) {
      if (supported.toLowerCase().split('-')[0] === primarySubtag) {
        return supported;
      }
    }
  }

  return DEFAULT_LOCALE;
}

export function getLocaleFallbackChain(
  locale: ResolvedLocale,
): readonly ResolvedLocale[] {
  return LOCALE_REGISTRY[locale].fallbackChain;
}
