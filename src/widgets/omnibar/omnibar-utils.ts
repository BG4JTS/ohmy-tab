import {
  DEFAULT_SEARCH_ENGINES,
  isSafeHttpUrl,
  type SearchEngineId,
  type SearchEnginePreset,
} from '@/schemas/dotfiles-defaults';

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
  source: 'desktop-app' | 'quick-link' | 'bookmark';
}

export type OmniDropdownEntry =
  | { kind: 'url'; id: string; url: string; display: string }
  | { kind: 'link'; id: string; link: OmniSuggestionLink }
  | { kind: 'history'; id: string; query: string }
  | { kind: 'suggest'; id: string; query: string };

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
