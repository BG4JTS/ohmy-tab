import {
  LOCALE_REGISTRY,
  type LocalePreference,
  SUPPORTED_LOCALES,
} from '@/i18n/registry';
import type { NamespaceMessageKey, TranslateFn } from '@/i18n/types';
import type { DesktopItem, QuickLinkItem } from '@/schemas/dotfiles';
import { useSettingsStore } from '@/stores/use-settings-store';
import type { ColorMode, ThemeParadigm } from '@/themes/types';
import {
  type BrowserBookmarkEntry,
  fetchBrowserBookmarks,
  hasOptionalPermission,
} from '@/utils/browser-permissions';
import type { OmniSuggestionLink, PaletteCommand } from './omnibar-utils';

export interface BuildCommandsDeps {
  t: TranslateFn<NamespaceMessageKey<'core'>>;
  setParadigm?: (p: ThemeParadigm) => void;
  setColorMode?: (m: ColorMode) => void;
  toggleZenMode?: () => void;
  setLocale?: (l: LocalePreference) => void;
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
  const s = useSettingsStore.getState();
  const applyParadigm = setParadigm ?? s.setParadigm;
  const applyColorMode = setColorMode ?? s.setColorMode;
  const applyToggleZen = toggleZenMode ?? s.toggleZenMode;
  const applyLocale = setLocale ?? s.setLocale;
  return [
    {
      id: 'zen',
      keywords: 'zen bento default theme',
      label: t('omnibar.cmd.zen'),
      run: () => applyParadigm('zen-bento'),
    },
    {
      id: 'm3',
      keywords: 'm3 material you google theme',
      label: t('omnibar.cmd.m3'),
      run: () => applyParadigm('material-you-m3'),
    },
    {
      id: 'terminal',
      keywords: 'terminal mono hacker theme',
      label: t('omnibar.cmd.terminal'),
      run: () => applyParadigm('terminal-mono'),
    },
    {
      id: 'dark',
      keywords: 'dark mode night',
      label: t('omnibar.cmd.dark'),
      run: () => applyColorMode('dark'),
    },
    {
      id: 'light',
      keywords: 'light mode day',
      label: t('omnibar.cmd.light'),
      run: () => applyColorMode('light'),
    },
    {
      id: 'focus',
      keywords: 'focus zen mode hide',
      label: t('omnibar.cmd.focus'),
      run: () => applyToggleZen(),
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
      id: 'help',
      keywords: 'help center faq privacy guide 帮助 文档 隐私',
      label: t('omnibar.cmd.help'),
      run: () =>
        window.dispatchEvent(
          new CustomEvent('omt:open-help', { detail: { tab: 'quickstart' } }),
        ),
    },
    {
      id: 'tour',
      keywords: 'tour onboarding guide walkthrough 导览 引导',
      label: t('omnibar.cmd.tour'),
      run: () => window.dispatchEvent(new CustomEvent('omt:start-tour')),
    },
    {
      id: 'feedback',
      keywords: 'feedback bug issue diagnostics 反馈 诊断 问题',
      label: t('omnibar.cmd.feedback'),
      run: () =>
        window.dispatchEvent(
          new CustomEvent('omt:open-help', { detail: { tab: 'feedback' } }),
        ),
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
        run: () => applyLocale(code),
      };
    }),
  ];
}

function normalizeUrlKey(raw: string): string {
  try {
    const parsed = new URL(raw);
    return `${parsed.origin}${parsed.pathname.replace(/\/+$/, '')}`.toLowerCase();
  } catch {
    return raw.trim().toLowerCase();
  }
}

let cachedBookmarks: BrowserBookmarkEntry[] | null = null;
let bookmarksCheckedAt = 0;
const BOOKMARK_CACHE_TTL_MS = 60_000;

export async function loadGrantedBookmarks(): Promise<readonly BrowserBookmarkEntry[]> {
  const now = Date.now();
  if (cachedBookmarks && now - bookmarksCheckedAt < BOOKMARK_CACHE_TTL_MS) {
    return cachedBookmarks;
  }
  const granted = await hasOptionalPermission('bookmarks');
  bookmarksCheckedAt = now;
  if (!granted) {
    cachedBookmarks = [];
    return [];
  }
  cachedBookmarks = await fetchBrowserBookmarks();
  return cachedBookmarks;
}

export function matchOmniSuggestionLinks(
  needleRaw: string,
  quickLinks: readonly QuickLinkItem[],
  desktopItems: readonly DesktopItem[],
  limit = 6,
  bookmarks: readonly BrowserBookmarkEntry[] = [],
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

  for (const bm of bookmarks) {
    if (
      bm.title.toLowerCase().includes(needle) ||
      bm.url.toLowerCase().includes(needle)
    ) {
      const key = normalizeUrlKey(bm.url);
      if (!seenUrls.has(key)) {
        seenUrls.add(key);
        matches.push({
          id: `bm:${bm.id}`,
          title: bm.title,
          url: bm.url,
          source: 'bookmark',
        });
      }
    }
    if (matches.length >= limit) return matches;
  }

  return matches;
}
