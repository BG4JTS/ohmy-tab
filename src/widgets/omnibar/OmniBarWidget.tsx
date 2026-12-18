import {
  ArrowRight,
  Calculator,
  CaretDown,
  Command,
  MagnifyingGlass,
} from '@phosphor-icons/react';
import {
  type FormEvent,
  type KeyboardEvent,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useI18n } from '@/i18n/use-i18n';
import {
  DEFAULT_SEARCH_ENGINES,
  isSafeHttpUrl,
  type SearchEngineId,
} from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Button } from '@/ui/Button';
import { IconButton } from '@/ui/IconButton';
import { evaluateSafeMath } from '@/utils/safe-math';
import {
  buildPaletteCommands,
  buildSearchTargetUrl,
  matchOmniSuggestionLinks,
  type PaletteCommand,
} from './omnibar-utils';

const LazyOmniBarEnginePopover = lazy(() =>
  import('./OmniBarDropdown').then((m) => ({ default: m.OmniBarEnginePopover })),
);
const LazyOmniBarSuggestionsPopover = lazy(() =>
  import('./OmniBarDropdown').then((m) => ({ default: m.OmniBarSuggestionsPopover })),
);

export { buildSearchTargetUrl };

export interface OmniBarWidgetProps {
  onOpenStudio?: () => void;
  onOpenShortcuts?: () => void;
  onOpenStore?: () => void;
  onToggleDebug?: () => void;
}

export function OmniBarWidget({
  onOpenStudio,
  onOpenShortcuts,
  onOpenStore,
  onToggleDebug,
}: OmniBarWidgetProps) {
  const { t } = useI18n();
  const inputId = useId();
  const defaultEngine = useSettingsStore((s) => s.defaultEngine);
  const searchEngines = useSettingsStore((s) => s.searchEngines);
  const quickLinks = useSettingsStore((s) => s.quickLinks);
  const desktopItems = useSettingsStore((s) => s.layout.desktopItems);
  const setDefaultEngine = useSettingsStore((s) => s.setDefaultEngine);
  const setParadigm = useSettingsStore((s) => s.setParadigm);
  const setColorMode = useSettingsStore((s) => s.setColorMode);
  const toggleZenMode = useSettingsStore((s) => s.toggleZenMode);
  const setLocale = useSettingsStore((s) => s.setLocale);

  const [overrideEngine, setOverrideEngine] = useState<SearchEngineId | null>(null);
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [copiedMath, setCopiedMath] = useState(false);
  const [engineMenuOpen, setEngineMenuOpen] = useState(false);
  const [dropdownDismissed, setDropdownDismissed] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const engineTriggerRef = useRef<HTMLButtonElement>(null);

  const engines = searchEngines.length > 0 ? searchEngines : DEFAULT_SEARCH_ENGINES;
  const activeEngineId = overrideEngine ?? defaultEngine;
  const activeEngine = engines.find((item) => item.id === activeEngineId) ?? engines[0];

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      } else if (!isEditable && event.key === '/') {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const trimmed = query.trim();
  const isMathMode = trimmed.startsWith('=');
  const isCommandMode = trimmed.startsWith('>');

  const mathResult = useMemo(() => {
    if (!isMathMode) return null;
    return evaluateSafeMath(trimmed.slice(1));
  }, [isMathMode, trimmed]);

  const commands = useMemo(
    () =>
      buildPaletteCommands({
        t,
        setParadigm,
        setColorMode,
        toggleZenMode,
        setLocale,
        onOpenStore,
        onOpenStudio,
        onOpenShortcuts,
        onToggleDebug,
      }),
    [
      t,
      setParadigm,
      setColorMode,
      toggleZenMode,
      setLocale,
      onOpenStore,
      onOpenStudio,
      onOpenShortcuts,
      onToggleDebug,
    ],
  );

  const matchedCommands = useMemo(() => {
    if (!isCommandMode) return [];
    const filter = trimmed.slice(1).trim().toLowerCase();
    if (!filter) return commands;
    return commands.filter(
      (cmd) =>
        cmd.keywords.includes(filter) || cmd.label.toLowerCase().includes(filter),
    );
  }, [isCommandMode, trimmed, commands]);

  const matchedLinks = useMemo(() => {
    if (!trimmed || isMathMode || isCommandMode || isSafeHttpUrl(trimmed)) return [];
    return matchOmniSuggestionLinks(trimmed, quickLinks, desktopItems);
  }, [trimmed, isMathMode, isCommandMode, quickLinks, desktopItems]);

  const handleInputChange = (nextValue: string) => {
    setCopiedMath(false);
    setSelectedIndex(-1);
    setDropdownDismissed(false);
    const prefixMatch = nextValue.match(/^([a-z0-9]{1,8})\s(.*)$/i);
    if (prefixMatch && !nextValue.startsWith('=') && !nextValue.startsWith('>')) {
      const candidatePrefix = prefixMatch[1]?.toLowerCase();
      const remainder = prefixMatch[2] ?? '';
      const matchedEngine = engines.find(
        (item) => item.prefix.toLowerCase() === candidatePrefix,
      );
      if (matchedEngine) {
        setOverrideEngine(matchedEngine.id);
        setQuery(remainder);
        return;
      }
    }
    setQuery(nextValue);
  };

  const copyMathToClipboard = useCallback(async (value: string) => {
    try {
      await navigator.clipboard?.writeText(value);
      setCopiedMath(true);
    } catch {
      // Ignore clipboard permission errors in restricted contexts
    }
  }, []);

  const executeCommand = useCallback((cmd: PaletteCommand) => {
    cmd.run();
    setQuery('');
    setSelectedIndex(-1);
  }, []);

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    const listLength = isCommandMode ? matchedCommands.length : matchedLinks.length;
    if (event.key === 'ArrowDown' && listLength > 0) {
      event.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % listLength);
    } else if (event.key === 'ArrowUp' && listLength > 0) {
      event.preventDefault();
      setSelectedIndex((prev) => (prev <= 0 ? listLength - 1 : prev - 1));
    } else if (event.key === 'Escape') {
      setQuery('');
      setSelectedIndex(-1);
      setEngineMenuOpen(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!trimmed) return;

    if (isMathMode && mathResult !== null) {
      void copyMathToClipboard(mathResult);
      return;
    }

    if (isCommandMode) {
      const chosen = matchedCommands[Math.max(selectedIndex, 0)];
      if (chosen) {
        executeCommand(chosen);
      }
      return;
    }

    if (selectedIndex >= 0 && matchedLinks[selectedIndex]) {
      window.location.assign(matchedLinks[selectedIndex].url);
      return;
    }

    const targetUrl = buildSearchTargetUrl(
      query,
      activeEngine?.id ?? 'google',
      engines,
    );
    window.location.assign(targetUrl);
  };

  const selectEngine = useCallback(
    (nextId: SearchEngineId) => {
      setOverrideEngine(null);
      setDefaultEngine(nextId);
      setEngineMenuOpen(false);
      inputRef.current?.focus();
    },
    [setDefaultEngine],
  );

  const showDropdown =
    !dropdownDismissed &&
    ((isMathMode && mathResult !== null) ||
      (isCommandMode && matchedCommands.length > 0) ||
      matchedLinks.length > 0);

  return (
    <div
      data-omt-part="omnibar-wrap"
      className="omt-z-omnibar relative mx-auto flex w-full max-w-2xl flex-col gap-2"
    >
      <form
        ref={formRef}
        data-omt-part="omnibar"
        onSubmit={handleSubmit}
        aria-label={t('omnibar.formLabel')}
        className="omt-omnibar flex items-center gap-2.5 px-3 py-2.5 shadow-lg"
      >
        <div className="relative shrink-0">
          <Button
            ref={engineTriggerRef}
            data-omt-part="omnibar-engine"
            variant="tonal"
            size="sm"
            pill
            onClick={() => {
              if (!isMathMode && !isCommandMode) {
                setEngineMenuOpen((prev) => !prev);
              }
            }}
            aria-expanded={engineMenuOpen}
            aria-haspopup="menu"
            aria-label={t('omnibar.switchEngine', {
              engine: activeEngine?.label ?? 'Google',
            })}
            className="px-3 py-1.5 font-semibold"
          >
            {isMathMode ? (
              <Calculator size={15} weight="duotone" aria-hidden="true" />
            ) : isCommandMode ? (
              <Command size={15} weight="duotone" aria-hidden="true" />
            ) : (
              <MagnifyingGlass size={15} weight="bold" aria-hidden="true" />
            )}
            <span>
              {isMathMode
                ? t('omnibar.calcLabel')
                : isCommandMode
                  ? t('omnibar.commandsLabel')
                  : (activeEngine?.label ?? 'Google')}
            </span>
            {!isMathMode && !isCommandMode ? (
              <CaretDown
                size={11}
                weight="bold"
                aria-hidden="true"
                className="opacity-70"
              />
            ) : null}
          </Button>

          {engineMenuOpen ? (
            <Suspense fallback={null}>
              <LazyOmniBarEnginePopover
                open={engineMenuOpen}
                onClose={() => setEngineMenuOpen(false)}
                anchorRef={engineTriggerRef}
                engines={engines}
                activeEngineId={activeEngine?.id}
                onSelectEngine={selectEngine}
              />
            </Suspense>
          ) : null}
        </div>

        <label htmlFor={inputId} className="sr-only">
          {t('omnibar.inputLabel')}
        </label>
        <input
          ref={inputRef}
          id={inputId}
          data-omt-part="omnibar-input"
          type="text"
          value={query}
          onChange={(e) => handleInputChange(e.target.value)}
          onFocus={() => setDropdownDismissed(false)}
          onKeyDown={handleKeyDown}
          placeholder={t('omnibar.placeholder', {
            engine: activeEngine?.label ?? 'Google',
          })}
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent px-1 text-[15px] outline-none placeholder:opacity-55"
          style={{ color: 'var(--omt-on-surface)' }}
        />

        <IconButton
          type="submit"
          data-omt-part="omnibar-submit"
          aria-label={t('omnibar.execute')}
          variant={trimmed ? 'tonal' : 'ghost'}
          size="md"
          pill
          style={{
            backgroundColor: trimmed
              ? 'var(--omt-primary)'
              : 'var(--omt-secondary-container)',
            color: trimmed
              ? 'var(--omt-on-primary)'
              : 'var(--omt-on-secondary-container)',
          }}
        >
          <ArrowRight size={17} weight="bold" aria-hidden="true" />
        </IconButton>
      </form>

      {showDropdown ? (
        <Suspense fallback={null}>
          <LazyOmniBarSuggestionsPopover
            open={showDropdown}
            onClose={() => setDropdownDismissed(true)}
            anchorRef={formRef}
            isMathMode={isMathMode}
            isCommandMode={isCommandMode}
            mathResult={mathResult}
            copiedMath={copiedMath}
            onCopyMath={(val) => void copyMathToClipboard(val)}
            matchedCommands={matchedCommands}
            onExecuteCommand={executeCommand}
            matchedLinks={matchedLinks}
            selectedIndex={selectedIndex}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
