import { useCallback, useMemo, useState } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import { DEFAULT_OMNIBAR_CONFIG } from '@/schemas/dotfiles-defaults';
import { useDebugStore } from '@/stores/use-debug-store';
import { useSettingsStore } from '@/stores/use-settings-store';
import { requestOptionalOriginPermission } from '@/utils/browser-permissions';
import { evaluateSafeMath } from '@/utils/safe-math';
import { OmniBarSuggestionsPopover } from './OmniBarDropdown';
import {
  clearSearchHistory,
  readSearchHistory,
  recordSearchHistory,
  removeSearchHistoryItem,
  type SearchHistoryEntry,
} from './omnibar-history';
import { buildPaletteCommands, matchOmniSuggestionLinks } from './omnibar-palette';
import {
  buildOmniDropdownEntries,
  computeGhostSuffix,
  computeOmniDropdownVisibility,
  dispatchOmniKeyDown,
  dispatchOmniSubmit,
  filterMatchedCommands,
  filterMatchedHistory,
  type OmniBarRuntimeHandle,
  type OmniBarRuntimeProps,
  useOmniAsyncSources,
} from './omnibar-runtime-helpers';
import { looksLikeInlineMath, resolveDirectUrl } from './omnibar-suggest';
import {
  buildSearchTargetUrl,
  type OmniDropdownEntry,
  type PaletteCommand,
} from './omnibar-utils';

export type { OmniBarRuntimeHandle, OmniBarRuntimeProps };

export function OmniBarRuntime({
  handleRef,
  formRef,
  inputRef,
  listboxId,
  query,
  setQuery,
  engines,
  activeEngineId,
  overrideEngine,
  setOverrideEngine,
  engineMenuOpen,
  setEngineMenuOpen,
  isFocused,
  isComposing,
  onOpenStudio,
  onOpenShortcuts,
  onOpenStore,
  onToggleDebug,
}: OmniBarRuntimeProps) {
  const { t } = useI18n();
  const debugEnabled = useDebugStore((s) => s.enabled);
  const omnibarConfig = useSettingsStore((s) => s.omnibar ?? DEFAULT_OMNIBAR_CONFIG);
  const quickLinks = useSettingsStore((s) => s.quickLinks);
  const desktopItems = useSettingsStore((s) => s.layout.desktopItems);
  const updateOmniBar = useSettingsStore((s) => s.updateOmniBar);

  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [copiedMath, setCopiedMath] = useState(false);
  const [dropdownDismissed, setDropdownDismissed] = useState(false);
  const [history, setHistory] = useState<SearchHistoryEntry[]>(() =>
    readSearchHistory(),
  );

  const trimmed = query.trim();
  const isMathMode = trimmed.startsWith('=');
  const isCommandMode = trimmed.startsWith('>');

  const directUrl = useMemo(
    () => (!isMathMode && !isCommandMode ? resolveDirectUrl(trimmed) : null),
    [isMathMode, isCommandMode, trimmed],
  );
  const isAutoMath = useMemo(
    () => !isMathMode && !isCommandMode && !directUrl && looksLikeInlineMath(trimmed),
    [isMathMode, isCommandMode, directUrl, trimmed],
  );
  const mathResult = useMemo(() => {
    if (isMathMode) return evaluateSafeMath(trimmed.slice(1));
    if (isAutoMath) return evaluateSafeMath(trimmed);
    return null;
  }, [isMathMode, isAutoMath, trimmed]);

  const {
    onlineSuggestions,
    isFetchingSuggestions,
    lastDiagnostic,
    retrySuggestions,
    bookmarks,
  } = useOmniAsyncSources({
    trimmed,
    isMathMode,
    isCommandMode,
    directUrl,
    isComposing,
    suggestionsEnabled: omnibarConfig.suggestionsEnabled,
    suggestProvider: omnibarConfig.suggestProvider,
    activeEngineId,
  });

  const matchedCommands = useMemo(
    () =>
      isCommandMode
        ? filterMatchedCommands(
            buildPaletteCommands({
              t,
              onOpenStore,
              onOpenStudio,
              onOpenShortcuts,
              onToggleDebug,
            }),
            trimmed,
          )
        : [],
    [
      isCommandMode,
      trimmed,
      t,
      onOpenStore,
      onOpenStudio,
      onOpenShortcuts,
      onToggleDebug,
    ],
  );

  const matchedLinks = useMemo(
    () =>
      !trimmed || isMathMode || isCommandMode || directUrl !== null
        ? []
        : matchOmniSuggestionLinks(trimmed, quickLinks, desktopItems, 5, bookmarks),
    [
      trimmed,
      isMathMode,
      isCommandMode,
      directUrl,
      quickLinks,
      desktopItems,
      bookmarks,
    ],
  );

  const matchedHistory = useMemo(
    () =>
      filterMatchedHistory(
        history,
        trimmed,
        omnibarConfig.historyEnabled,
        isMathMode,
        isCommandMode,
        isFocused,
      ),
    [
      history,
      trimmed,
      omnibarConfig.historyEnabled,
      isMathMode,
      isCommandMode,
      isFocused,
    ],
  );

  const entries = useMemo(
    () =>
      buildOmniDropdownEntries({
        isMathMode,
        isCommandMode,
        directUrl,
        trimmed,
        matchedLinks,
        matchedHistory,
        onlineSuggestions,
      }),
    [
      isMathMode,
      isCommandMode,
      directUrl,
      trimmed,
      matchedLinks,
      matchedHistory,
      onlineSuggestions,
    ],
  );

  const ghostSuffix = useMemo(
    () =>
      computeGhostSuffix({
        isFocused,
        isComposing,
        query,
        isMathMode,
        isCommandMode,
        selectedIndex,
        matchedHistory,
        onlineSuggestions,
      }),
    [
      isFocused,
      isComposing,
      query,
      isMathMode,
      isCommandMode,
      selectedIndex,
      matchedHistory,
      onlineSuggestions,
    ],
  );

  const navigateTo = useCallback(
    (url: string, invertNewTab = false) => {
      const openNew = invertNewTab
        ? !omnibarConfig.openInNewTab
        : omnibarConfig.openInNewTab;
      if (openNew) window.open(url, '_blank', 'noopener,noreferrer');
      else window.location.assign(url);
    },
    [omnibarConfig.openInNewTab],
  );

  const executeSearch = useCallback(
    (rawQuery: string, invertNewTab = false) => {
      const target = rawQuery.trim();
      if (!target) return;
      const resolved = resolveDirectUrl(target);
      if (resolved) return navigateTo(resolved, invertNewTab);
      if (omnibarConfig.historyEnabled) {
        setHistory(recordSearchHistory(target, activeEngineId));
      }
      navigateTo(buildSearchTargetUrl(target, activeEngineId, engines), invertNewTab);
    },
    [activeEngineId, engines, navigateTo, omnibarConfig.historyEnabled],
  );

  const copyMathToClipboard = useCallback((value: string) => {
    void navigator.clipboard?.writeText(value).then(
      () => setCopiedMath(true),
      () => {},
    );
  }, []);

  const executeCommand = useCallback(
    (cmd: PaletteCommand) => {
      cmd.run();
      setQuery('');
      setSelectedIndex(-1);
    },
    [setQuery],
  );

  const fillQueryFromSuggestion = useCallback(
    (nextText: string) => {
      setQuery(nextText);
      setSelectedIndex(-1);
      setDropdownDismissed(false);
      inputRef.current?.focus();
    },
    [inputRef, setQuery],
  );

  const handleSelectEntry = useCallback(
    (entry: OmniDropdownEntry, invertNewTab = false) => {
      if (entry.kind === 'url') navigateTo(entry.url, invertNewTab);
      else if (entry.kind === 'link') navigateTo(entry.link.url, invertNewTab);
      else executeSearch(entry.query, invertNewTab);
    },
    [executeSearch, navigateTo],
  );

  const showDropdown = computeOmniDropdownVisibility({
    dropdownDismissed,
    isMathMode,
    isAutoMath,
    isCommandMode,
    mathResult,
    matchedCommandsLen: matchedCommands.length,
    entriesLen: entries.length,
    isFetchingSuggestions,
    trimmed,
    directUrl,
    debugEnabled,
    lastDiagnostic,
  });

  const handlerCtx = {
    isComposing,
    isCommandMode,
    isMathMode,
    query,
    trimmed,
    overrideEngine,
    engines,
    matchedCommands,
    entries,
    selectedIndex,
    ghostSuffix,
    engineMenuOpen,
    showDropdown,
    mathResult,
    inputRef,
    setOverrideEngine,
    setQuery,
    setDropdownDismissed,
    setSelectedIndex,
    setEngineMenuOpen,
    fillQueryFromSuggestion,
    handleSelectEntry,
    executeSearch,
    copyMathToClipboard,
    executeCommand,
  };

  handleRef.current = {
    onInputChanged: () => {
      setCopiedMath(false);
      setSelectedIndex(-1);
      setDropdownDismissed(false);
    },
    onFocusChanged: (focused) => {
      if (focused) {
        setDropdownDismissed(false);
        setHistory(readSearchHistory());
      }
    },
    handleKeyDown: (e) => dispatchOmniKeyDown(e, handlerCtx),
    handleSubmit: (e) => dispatchOmniSubmit(e, handlerCtx),
  };

  if (!showDropdown) return null;

  return (
    <OmniBarSuggestionsPopover
      open={showDropdown}
      listboxId={listboxId}
      onClose={() => setDropdownDismissed(true)}
      anchorRef={formRef}
      query={query}
      isMathMode={isMathMode}
      isAutoMath={isAutoMath}
      isCommandMode={isCommandMode}
      mathResult={mathResult}
      copiedMath={copiedMath}
      onCopyMath={copyMathToClipboard}
      matchedCommands={matchedCommands}
      onExecuteCommand={executeCommand}
      entries={entries}
      selectedIndex={selectedIndex}
      isFetchingSuggestions={isFetchingSuggestions}
      debugDiagnostic={debugEnabled ? lastDiagnostic : null}
      permissionOrigin={
        lastDiagnostic?.needsPermission ? lastDiagnostic.originPattern : undefined
      }
      onRequestPermission={(origin) => {
        void requestOptionalOriginPermission(origin).then((granted) => {
          if (granted) retrySuggestions();
        });
      }}
      suggestionsEnabled={omnibarConfig.suggestionsEnabled}
      onSelectEntry={handleSelectEntry}
      onFillQuery={fillQueryFromSuggestion}
      onRemoveHistory={(item) => {
        setHistory(removeSearchHistoryItem(item));
        setSelectedIndex(-1);
      }}
      onClearHistory={() => {
        setHistory(clearSearchHistory());
        setSelectedIndex(-1);
      }}
      onToggleSuggestions={() =>
        updateOmniBar({ suggestionsEnabled: !omnibarConfig.suggestionsEnabled })
      }
    />
  );
}
