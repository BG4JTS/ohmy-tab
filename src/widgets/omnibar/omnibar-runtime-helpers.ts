import {
  type FormEvent,
  type KeyboardEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react';
import type {
  OmniBarSuggestProvider,
  SearchEngineId,
  SearchEnginePreset,
} from '@/schemas/dotfiles-defaults';
import type { BrowserBookmarkEntry } from '@/utils/browser-permissions';
import type { SearchHistoryEntry } from './omnibar-history';
import { loadGrantedBookmarks } from './omnibar-palette';
import {
  clearSuggestionCache,
  fetchSearchSuggestions,
  getLastSuggestDiagnostic,
  type SuggestDiagnosticInfo,
} from './omnibar-suggest';
import type {
  OmniDropdownEntry,
  OmniSuggestionLink,
  PaletteCommand,
} from './omnibar-utils';

const SUGGEST_DEBOUNCE_MS = 80;

export function useOmniAsyncSources(params: {
  trimmed: string;
  isMathMode: boolean;
  isCommandMode: boolean;
  directUrl: string | null;
  isComposing: boolean;
  suggestionsEnabled: boolean;
  suggestProvider: OmniBarSuggestProvider;
  activeEngineId: SearchEngineId;
}) {
  const {
    trimmed,
    isMathMode,
    isCommandMode,
    directUrl,
    isComposing,
    suggestionsEnabled,
    suggestProvider,
    activeEngineId,
  } = params;

  const [onlineSuggestions, setOnlineSuggestions] = useState<string[]>([]);
  const [isFetchingSuggestions, setIsFetchingSuggestions] = useState(false);
  const [lastDiagnostic, setLastDiagnostic] = useState<SuggestDiagnosticInfo | null>(
    null,
  );
  const [retrySeq, setRetrySeq] = useState(0);
  const [bookmarks, setBookmarks] = useState<readonly BrowserBookmarkEntry[]>([]);
  const bookmarksLoadedRef = useRef(false);

  useEffect(() => {
    if (bookmarksLoadedRef.current) return;
    bookmarksLoadedRef.current = true;
    let alive = true;
    void loadGrantedBookmarks().then((list) => {
      if (alive && list.length > 0) setBookmarks(list);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (retrySeq < 0) return;
    if (
      !suggestionsEnabled ||
      !trimmed ||
      isMathMode ||
      isCommandMode ||
      directUrl !== null ||
      isComposing
    ) {
      setOnlineSuggestions([]);
      setIsFetchingSuggestions(false);
      return;
    }
    const controller = new AbortController();
    setIsFetchingSuggestions(true);
    const timer = setTimeout(() => {
      void fetchSearchSuggestions({
        query: trimmed,
        activeEngineId,
        providerPreference: suggestProvider,
        signal: controller.signal,
      })
        .then((items) => {
          if (!controller.signal.aborted) {
            setOnlineSuggestions(items);
            setLastDiagnostic(getLastSuggestDiagnostic());
            setIsFetchingSuggestions(false);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setOnlineSuggestions([]);
            setLastDiagnostic(getLastSuggestDiagnostic());
            setIsFetchingSuggestions(false);
          }
        });
    }, SUGGEST_DEBOUNCE_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [
    trimmed,
    isMathMode,
    isCommandMode,
    directUrl,
    isComposing,
    suggestionsEnabled,
    suggestProvider,
    activeEngineId,
    retrySeq,
  ]);

  const retrySuggestions = () => {
    clearSuggestionCache();
    setRetrySeq((n) => n + 1);
  };

  return {
    onlineSuggestions,
    isFetchingSuggestions,
    lastDiagnostic,
    retrySuggestions,
    bookmarks,
  };
}

export function filterMatchedHistory(
  history: readonly SearchHistoryEntry[],
  trimmed: string,
  enabled: boolean,
  isMathMode: boolean,
  isCommandMode: boolean,
  isFocused: boolean,
): readonly SearchHistoryEntry[] {
  if (!enabled || isMathMode || isCommandMode) return [];
  const needle = trimmed.toLowerCase();
  if (!needle) return isFocused ? history.slice(0, 6) : [];
  return history
    .filter((h) => {
      const lower = h.query.toLowerCase();
      return lower !== needle && lower.includes(needle);
    })
    .slice(0, 3);
}

export interface OmniBarRuntimeHandle {
  handleKeyDown: (event: KeyboardEvent<HTMLInputElement>) => void;
  handleSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onInputChanged: () => void;
  onFocusChanged: (focused: boolean) => void;
}

export interface OmniBarRuntimeProps {
  handleRef: RefObject<OmniBarRuntimeHandle | null>;
  formRef: RefObject<HTMLFormElement | null>;
  inputRef: RefObject<HTMLInputElement | null>;
  listboxId: string;
  query: string;
  setQuery: (next: string) => void;
  engines: readonly SearchEnginePreset[];
  activeEngineId: SearchEngineId;
  overrideEngine: SearchEngineId | null;
  setOverrideEngine: (next: SearchEngineId | null) => void;
  engineMenuOpen: boolean;
  setEngineMenuOpen: (open: boolean) => void;
  isFocused: boolean;
  isComposing: boolean;
  onOpenStudio?: () => void;
  onOpenShortcuts?: () => void;
  onOpenStore?: () => void;
  onToggleDebug?: () => void;
}

export function computeOmniDropdownVisibility(params: {
  dropdownDismissed: boolean;
  isMathMode: boolean;
  isAutoMath: boolean;
  isCommandMode: boolean;
  mathResult: string | null;
  matchedCommandsLen: number;
  entriesLen: number;
  isFetchingSuggestions: boolean;
  trimmed: string;
  directUrl: string | null;
  debugEnabled: boolean;
  lastDiagnostic: SuggestDiagnosticInfo | null;
}): boolean {
  const {
    dropdownDismissed,
    isMathMode,
    isAutoMath,
    isCommandMode,
    mathResult,
    matchedCommandsLen,
    entriesLen,
    isFetchingSuggestions,
    trimmed,
    directUrl,
    debugEnabled,
    lastDiagnostic,
  } = params;
  return Boolean(
    !dropdownDismissed &&
      ((isMathMode && mathResult !== null) ||
        (isAutoMath && mathResult !== null) ||
        (isCommandMode && matchedCommandsLen > 0) ||
        entriesLen > 0 ||
        (isFetchingSuggestions &&
          Boolean(trimmed) &&
          !isMathMode &&
          !isCommandMode &&
          !directUrl) ||
        ((debugEnabled || lastDiagnostic?.needsPermission) &&
          Boolean(trimmed) &&
          !isMathMode &&
          !isCommandMode &&
          lastDiagnostic !== null)),
  );
}

export function filterMatchedCommands(
  commands: readonly PaletteCommand[],
  trimmed: string,
): PaletteCommand[] {
  const filter = trimmed.slice(1).trim().toLowerCase();
  return filter
    ? commands.filter(
        (cmd) =>
          cmd.keywords.includes(filter) || cmd.label.toLowerCase().includes(filter),
      )
    : [...commands];
}

export function buildOmniDropdownEntries(params: {
  isMathMode: boolean;
  isCommandMode: boolean;
  directUrl: string | null;
  trimmed: string;
  matchedLinks: readonly OmniSuggestionLink[];
  matchedHistory: readonly SearchHistoryEntry[];
  onlineSuggestions: readonly string[];
}): OmniDropdownEntry[] {
  const {
    isMathMode,
    isCommandMode,
    directUrl,
    trimmed,
    matchedLinks,
    matchedHistory,
    onlineSuggestions,
  } = params;
  if (isMathMode || isCommandMode) return [];
  const list: OmniDropdownEntry[] = [];
  if (directUrl) {
    list.push({ kind: 'url', id: 'direct-url', url: directUrl, display: trimmed });
  }
  for (const link of matchedLinks) {
    list.push({ kind: 'link', id: link.id, link });
  }
  const seen = new Set<string>();
  for (const h of matchedHistory) {
    seen.add(h.query.toLowerCase());
    list.push({ kind: 'history', id: `hist:${h.query}`, query: h.query });
  }
  for (const suggestion of onlineSuggestions) {
    const lower = suggestion.toLowerCase();
    if (seen.has(lower)) continue;
    seen.add(lower);
    list.push({ kind: 'suggest', id: `sug:${suggestion}`, query: suggestion });
  }
  return list;
}

export function computeGhostSuffix(params: {
  isFocused: boolean;
  isComposing: boolean;
  query: string;
  isMathMode: boolean;
  isCommandMode: boolean;
  selectedIndex: number;
  matchedHistory: readonly SearchHistoryEntry[];
  onlineSuggestions: readonly string[];
}): string {
  const {
    isFocused,
    isComposing,
    query,
    isMathMode,
    isCommandMode,
    selectedIndex,
    matchedHistory,
    onlineSuggestions,
  } = params;
  if (
    !isFocused ||
    isComposing ||
    !query ||
    isMathMode ||
    isCommandMode ||
    selectedIndex >= 0
  ) {
    return '';
  }
  const lowerQuery = query.toLowerCase();
  const candidate =
    matchedHistory.find((h) => h.query.toLowerCase().startsWith(lowerQuery))?.query ??
    onlineSuggestions.find((s) => s.toLowerCase().startsWith(lowerQuery));
  if (!candidate || candidate.length <= query.length) return '';
  return candidate.slice(query.length);
}

export interface OmniKeyHandlerContext {
  isComposing: boolean;
  isCommandMode: boolean;
  isMathMode: boolean;
  query: string;
  trimmed: string;
  overrideEngine: SearchEngineId | null;
  engines: readonly SearchEnginePreset[];
  matchedCommands: readonly PaletteCommand[];
  entries: readonly OmniDropdownEntry[];
  selectedIndex: number;
  ghostSuffix: string;
  engineMenuOpen: boolean;
  showDropdown: boolean;
  mathResult: string | null;
  inputRef: RefObject<HTMLInputElement | null>;
  setOverrideEngine: (next: SearchEngineId | null) => void;
  setQuery: (next: string) => void;
  setDropdownDismissed: (dismissed: boolean) => void;
  setSelectedIndex: (updater: number | ((prev: number) => number)) => void;
  setEngineMenuOpen: (open: boolean) => void;
  fillQueryFromSuggestion: (nextText: string) => void;
  handleSelectEntry: (entry: OmniDropdownEntry, invertNewTab?: boolean) => void;
  executeSearch: (rawQuery: string, invertNewTab?: boolean) => void;
  copyMathToClipboard: (value: string) => void;
  executeCommand: (cmd: PaletteCommand) => void;
}

export function dispatchOmniKeyDown(
  event: KeyboardEvent<HTMLInputElement>,
  ctx: OmniKeyHandlerContext,
): void {
  if (event.nativeEvent.isComposing || ctx.isComposing || event.keyCode === 229) return;
  const listLength = ctx.isCommandMode
    ? ctx.matchedCommands.length
    : ctx.entries.length;

  if (event.key === 'Backspace' && ctx.query === '' && ctx.overrideEngine !== null) {
    event.preventDefault();
    ctx.setOverrideEngine(null);
  } else if (event.key === 'ArrowDown' && listLength > 0) {
    event.preventDefault();
    ctx.setDropdownDismissed(false);
    ctx.setSelectedIndex((prev) => (prev + 1) % listLength);
  } else if (event.key === 'ArrowUp' && listLength > 0) {
    event.preventDefault();
    ctx.setDropdownDismissed(false);
    ctx.setSelectedIndex((prev) => (prev <= 0 ? listLength - 1 : prev - 1));
  } else if (event.key === 'Tab' && !event.shiftKey) {
    if (ctx.trimmed && !ctx.isMathMode && !ctx.isCommandMode && ctx.selectedIndex < 0) {
      const matchedEngine = ctx.engines.find(
        (item) => item.prefix.toLowerCase() === ctx.trimmed.toLowerCase(),
      );
      if (matchedEngine) {
        event.preventDefault();
        ctx.setOverrideEngine(matchedEngine.id);
        ctx.setQuery('');
        return;
      }
    }
    const chosen =
      !ctx.isCommandMode && ctx.selectedIndex >= 0
        ? ctx.entries[ctx.selectedIndex]
        : undefined;
    if (chosen && (chosen.kind === 'history' || chosen.kind === 'suggest')) {
      event.preventDefault();
      ctx.fillQueryFromSuggestion(chosen.query);
    } else if (ctx.ghostSuffix) {
      event.preventDefault();
      ctx.fillQueryFromSuggestion(`${ctx.query}${ctx.ghostSuffix}`);
    }
  } else if (
    event.key === 'ArrowRight' &&
    ctx.ghostSuffix &&
    ctx.inputRef.current?.selectionStart === ctx.query.length &&
    ctx.inputRef.current?.selectionEnd === ctx.query.length
  ) {
    event.preventDefault();
    ctx.fillQueryFromSuggestion(`${ctx.query}${ctx.ghostSuffix}`);
  } else if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
    event.preventDefault();
    if (!ctx.isMathMode && !ctx.isCommandMode) {
      const chosen =
        ctx.selectedIndex >= 0 ? ctx.entries[ctx.selectedIndex] : undefined;
      if (chosen) ctx.handleSelectEntry(chosen, true);
      else ctx.executeSearch(ctx.query, true);
    }
  } else if (event.key === 'Escape') {
    event.stopPropagation();
    if (ctx.engineMenuOpen) ctx.setEngineMenuOpen(false);
    else if (ctx.showDropdown) {
      ctx.setDropdownDismissed(true);
      ctx.setSelectedIndex(-1);
    } else {
      ctx.setQuery('');
      ctx.setOverrideEngine(null);
      ctx.setSelectedIndex(-1);
    }
  }
}

export function dispatchOmniSubmit(
  event: FormEvent<HTMLFormElement>,
  ctx: OmniKeyHandlerContext,
): void {
  event.preventDefault();
  if (
    ctx.isComposing ||
    (event.nativeEvent as Event & { isComposing?: boolean }).isComposing
  ) {
    return;
  }
  if (!ctx.trimmed) return;
  if (ctx.isMathMode && ctx.mathResult !== null) {
    ctx.copyMathToClipboard(ctx.mathResult);
    return;
  }
  if (ctx.isCommandMode) {
    const chosen = ctx.matchedCommands[Math.max(ctx.selectedIndex, 0)];
    if (chosen) ctx.executeCommand(chosen);
    return;
  }
  const chosen = ctx.selectedIndex >= 0 ? ctx.entries[ctx.selectedIndex] : undefined;
  if (chosen) ctx.handleSelectEntry(chosen, false);
  else ctx.executeSearch(ctx.query, false);
}
