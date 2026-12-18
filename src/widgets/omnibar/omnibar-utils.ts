import {
  LOCALE_REGISTRY,
  type LocalePreference,
  SUPPORTED_LOCALES,
} from '@/i18n/registry';
import type { NamespaceMessageKey, TranslateFn } from '@/i18n/types';
import type { DesktopItem, QuickLinkItem } from '@/schemas/dotfiles';
import {
  DEFAULT_SEARCH_ENGINES,
  isSafeHttpUrl,
  type SearchEngineId,
  type SearchEnginePreset,
} from '@/schemas/dotfiles-defaults';
import type { ColorMode, ThemeParadigm } from '@/themes/types';

export interface PaletteCommand {
  id: string;
  keywords: string;
  label: string;
  run: () => void;
}

export interface OmniSuggestionLink {
  id: string;
  title: string;
  url: string;
  source: 'desktop-app' | 'quick-link';
}

export interface BuildCommandsDeps {
  t: TranslateFn<NamespaceMessageKey<'core'>>;
  setParadigm: (p: ThemeParadigm) => void;
  setColorMode: (m: ColorMode) => void;
  toggleZenMode: () => void;
  setLocale: (l: LocalePreference) => void;
  onOpenStore?: () => void;
  onOpenStudio?: () => void;
  onOpenShortcuts?: () => void;
  onToggleDebug?: () => void;
}

export function buildPaletteCommands({
  t,
  setParadigm,
  setColorMode,
  toggleZenMode,
  setLocale,
  onOpenStore,
  onOpenStudio,
  onOpenShortcuts,
  onToggleDebug,
}: BuildCommandsDeps): PaletteCommand[] {
  return [
    {
      id: 'zen',
      keywords: 'zen bento default theme',
      label: t('omnibar.cmd.zen'),
      run: () => setParadigm('zen-bento'),
    },
    {
      id: 'm3',
      keywords: 'm3 material you google theme',
      label: t('omnibar.cmd.m3'),
      run: () => setParadigm('material-you-m3'),
    },
    {
      id: 'terminal',
      keywords: 'terminal mono hacker theme',
      label: t('omnibar.cmd.terminal'),
      run: () => setParadigm('terminal-mono'),
    },
    {
      id: 'dark',
      keywords: 'dark mode night',
      label: t('omnibar.cmd.dark'),
      run: () => setColorMode('dark'),
    },
    {
      id: 'light',
      keywords: 'light mode day',
      label: t('omnibar.cmd.light'),
      run: () => setColorMode('light'),
    },
    {
      id: 'focus',
      keywords: 'focus zen mode hide',
      label: t('omnibar.cmd.focus'),
      run: () => toggleZenMode(),
    },
    {
      id: 'store',
      keywords: 'store gallery widget add app 商店 组件 添加',
      label: t('desktop.galleryTitle'),
      run: () => onOpenStore?.(),
    },
    {
      id: 'studio',
      keywords: 'studio customize settings theme',
      label: t('omnibar.cmd.studio'),
      run: () => onOpenStudio?.(),
    },
    {
      id: 'shortcuts',
      keywords: 'shortcuts help keys',
      label: t('omnibar.cmd.shortcuts'),
      run: () => onOpenShortcuts?.(),
    },
    {
      id: 'debug',
      keywords: 'debug inspector dev diagnostics 调试 诊断 开发者',
      label: t('omnibar.cmd.debug'),
      run: () => onToggleDebug?.(),
    },
    ...SUPPORTED_LOCALES.map((code) => {
      const meta = LOCALE_REGISTRY[code];
      return {
        id: meta.commandId,
        keywords: meta.commandKeywords,
        label: t('omnibar.cmd.switchLang', { language: meta.nativeLabel }),
        run: () => setLocale(code),
      };
    }),
  ];
}

export function buildSearchTargetUrl(
  query: string,
  engineId: SearchEngineId,
  engines: readonly SearchEnginePreset[] = DEFAULT_SEARCH_ENGINES,
): string {
  const trimmed = query.trim();
  if (isSafeHttpUrl(trimmed)) {
    return trimmed;
  }
  const engine = engines.find((item) => item.id === engineId) ?? engines[0];
  return (
    engine?.searchUrlTemplate ?? 'https://www.google.com/search?q={query}'
  ).replace('{query}', encodeURIComponent(trimmed));
}

function normalizeUrlKey(raw: string): string {
  try {
    const parsed = new URL(raw);
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`.toLowerCase();
  } catch {
    return raw.trim().toLowerCase();
  }
}

/**
 * Unified single-source lookup across desktop `app` tiles (`layout.desktopItems`)
 * and `quickLinks` with URL deduplication (ISSUE-09).
 */
export function matchOmniSuggestionLinks(
  needleRaw: string,
  quickLinks: readonly QuickLinkItem[],
  desktopItems: readonly DesktopItem[],
  limit = 6,
): OmniSuggestionLink[] {
  const needle = needleRaw.trim().toLowerCase();
  if (!needle) return [];

  const seenUrls = new Set<string>();
  const matches: OmniSuggestionLink[] = [];

  for (const item of desktopItems) {
    if (item.kind !== 'app') continue;
    if (
      item.title.toLowerCase().includes(needle) ||
      item.url.toLowerCase().includes(needle)
    ) {
      const key = normalizeUrlKey(item.url);
      if (!seenUrls.has(key)) {
        seenUrls.add(key);
        matches.push({
          id: `app:${item.id}`,
          title: item.title,
          url: item.url,
          source: 'desktop-app',
        });
      }
    }
    if (matches.length >= limit) return matches;
  }

  for (const link of quickLinks) {
    if (
      link.title.toLowerCase().includes(needle) ||
      link.url.toLowerCase().includes(needle)
    ) {
      const key = normalizeUrlKey(link.url);
      if (!seenUrls.has(key)) {
        seenUrls.add(key);
        matches.push({
          id: `ql:${link.id}`,
          title: link.title,
          url: link.url,
          source: 'quick-link',
        });
      }
    }
    if (matches.length >= limit) return matches;
  }

  return matches;
}
