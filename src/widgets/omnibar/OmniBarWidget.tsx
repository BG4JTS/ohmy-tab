import {
  ArrowRight,
  ArrowUpRight,
  Calculator,
  CaretDown,
  Check,
  Command,
  MagnifyingGlass,
} from '@phosphor-icons/react';
import {
  type FormEvent,
  type KeyboardEvent,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useI18n } from '@/i18n/use-i18n';
import {
  DEFAULT_SEARCH_ENGINES,
  isSafeHttpUrl,
  type SearchEngineId,
  type SearchEnginePreset,
} from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import { evaluateSafeMath } from '@/utils/safe-math';

export interface OmniBarWidgetProps {
  onOpenStudio?: () => void;
  onOpenShortcuts?: () => void;
  onOpenStore?: () => void;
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

interface PaletteCommand {
  id: string;
  keywords: string;
  label: string;
  run: () => void;
}

export function OmniBarWidget({
  onOpenStudio,
  onOpenShortcuts,
  onOpenStore,
}: OmniBarWidgetProps) {
  const { t } = useI18n();
  const defaultEngine = useSettingsStore((s) => s.defaultEngine);
  const searchEngines = useSettingsStore((s) => s.searchEngines);
  const quickLinks = useSettingsStore((s) => s.quickLinks);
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
  const inputRef = useRef<HTMLInputElement>(null);
  const engineMenuRef = useRef<HTMLDivElement>(null);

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

  useEffect(() => {
    if (!engineMenuOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (
        engineMenuRef.current &&
        !engineMenuRef.current.contains(event.target as Node)
      ) {
        setEngineMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onPointerDown);
    return () => window.removeEventListener('mousedown', onPointerDown);
  }, [engineMenuOpen]);

  const trimmed = query.trim();
  const isMathMode = trimmed.startsWith('=');
  const isCommandMode = trimmed.startsWith('>');

  const mathResult = useMemo(() => {
    if (!isMathMode) return null;
    return evaluateSafeMath(trimmed.slice(1));
  }, [isMathMode, trimmed]);

  const commands = useMemo<PaletteCommand[]>(
    () => [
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
        id: 'zh',
        keywords: 'zh chinese 中文 语言',
        label: t('omnibar.cmd.langZh'),
        run: () => setLocale('zh-CN'),
      },
      {
        id: 'en',
        keywords: 'en english language',
        label: t('omnibar.cmd.langEn'),
        run: () => setLocale('en-US'),
      },
    ],
    [
      t,
      setParadigm,
      setColorMode,
      toggleZenMode,
      onOpenStudio,
      onOpenShortcuts,
      onOpenStore,
      setLocale,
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
    const needle = trimmed.toLowerCase();
    return quickLinks
      .filter(
        (link) =>
          link.title.toLowerCase().includes(needle) ||
          link.url.toLowerCase().includes(needle),
      )
      .slice(0, 5);
  }, [trimmed, isMathMode, isCommandMode, quickLinks]);

  const handleInputChange = (nextValue: string) => {
    setCopiedMath(false);
    setSelectedIndex(-1);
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

  const copyMathToClipboard = async (value: string) => {
    try {
      await navigator.clipboard?.writeText(value);
      setCopiedMath(true);
    } catch {
      // Ignore clipboard permission errors in restricted contexts
    }
  };

  const executeCommand = (cmd: PaletteCommand) => {
    cmd.run();
    setQuery('');
    setSelectedIndex(-1);
  };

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

  const selectEngine = (nextId: SearchEngineId) => {
    setOverrideEngine(null);
    setDefaultEngine(nextId);
    setEngineMenuOpen(false);
    inputRef.current?.focus();
  };

  const showDropdown =
    (isMathMode && mathResult !== null) ||
    (isCommandMode && matchedCommands.length > 0) ||
    matchedLinks.length > 0;

  return (
    <div className="relative mx-auto flex w-full max-w-2xl flex-col gap-2">
      <form
        onSubmit={handleSubmit}
        aria-label={t('omnibar.formLabel')}
        className="omt-omnibar flex items-center gap-2.5 px-3 py-2.5 shadow-lg"
      >
        <div ref={engineMenuRef} className="relative shrink-0">
          <button
            type="button"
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
            className="omt-m3-morph inline-flex cursor-pointer items-center gap-1.5 px-3 py-1.5 text-xs font-semibold transition-colors"
            style={{
              backgroundColor: 'var(--omt-primary-container)',
              color: 'var(--omt-on-primary-container)',
              borderRadius: 'var(--omt-radius-pill)',
            }}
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
          </button>

          {engineMenuOpen ? (
            <div
              role="menu"
              aria-label={t('omnibar.enginesLabel')}
              className="omt-card absolute left-0 z-30 mt-2 flex min-w-44 flex-col gap-0.5 p-1.5 shadow-xl"
              style={{ backgroundColor: 'var(--omt-surface-highest)' }}
            >
              {engines.map((engine) => {
                const isSelected = engine.id === activeEngine?.id;
                return (
                  <button
                    key={engine.id}
                    type="button"
                    role="menuitemradio"
                    aria-checked={isSelected}
                    onClick={() => selectEngine(engine.id)}
                    className="omt-interactive flex w-full cursor-pointer items-center justify-between gap-3 px-2.5 py-2 text-left text-xs font-medium"
                    style={{
                      borderRadius: 'var(--omt-radius-control)',
                      backgroundColor: isSelected
                        ? 'var(--omt-primary-container)'
                        : undefined,
                      color: isSelected
                        ? 'var(--omt-on-primary-container)'
                        : 'var(--omt-on-surface)',
                    }}
                  >
                    <span className="flex items-center gap-2">
                      <span>{engine.label}</span>
                      <span className="opacity-55">{engine.prefix}</span>
                    </span>
                    {isSelected ? (
                      <Check size={13} weight="bold" aria-hidden="true" />
                    ) : null}
                  </button>
                );
              })}
            </div>
          ) : null}
        </div>

        <label htmlFor="omt-omnibar-input" className="sr-only">
          {t('omnibar.inputLabel')}
        </label>
        <input
          ref={inputRef}
          id="omt-omnibar-input"
          type="text"
          value={query}
          onChange={(e) => handleInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={t('omnibar.placeholder', {
            engine: activeEngine?.label ?? 'Google',
          })}
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent px-1 text-[15px] outline-none placeholder:opacity-55"
          style={{ color: 'var(--omt-on-surface)' }}
        />

        <button
          type="submit"
          aria-label={t('omnibar.execute')}
          className="omt-m3-morph flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center transition-transform active:scale-95"
          style={{
            backgroundColor: trimmed
              ? 'var(--omt-primary)'
              : 'var(--omt-secondary-container)',
            color: trimmed
              ? 'var(--omt-on-primary)'
              : 'var(--omt-on-secondary-container)',
            borderRadius: 'var(--omt-radius-pill)',
          }}
        >
          <ArrowRight size={17} weight="bold" aria-hidden="true" />
        </button>
      </form>

      {showDropdown ? (
        <div
          className="omt-card absolute top-full right-0 left-0 z-30 mt-1 flex flex-col gap-1 p-2 shadow-2xl"
          style={{ backgroundColor: 'var(--omt-surface-highest)' }}
        >
          {isMathMode && mathResult !== null ? (
            <button
              type="button"
              onClick={() => void copyMathToClipboard(mathResult)}
              className="omt-interactive flex w-full cursor-pointer items-center justify-between px-3 py-2.5 text-left"
              style={{ borderRadius: 'var(--omt-radius-control)' }}
            >
              <span className="tabular-nums text-lg font-semibold">= {mathResult}</span>
              <span
                className="text-xs font-medium"
                style={{ color: 'var(--omt-primary)' }}
              >
                {copiedMath ? t('omnibar.copied') : t('omnibar.calcCopyHint')}
              </span>
            </button>
          ) : null}

          {isCommandMode
            ? matchedCommands.map((cmd, idx) => (
                <button
                  key={cmd.id}
                  type="button"
                  onClick={() => executeCommand(cmd)}
                  className="omt-interactive flex w-full cursor-pointer items-center justify-between px-3 py-2 text-left text-sm"
                  style={{
                    borderRadius: 'var(--omt-radius-control)',
                    backgroundColor:
                      idx === selectedIndex
                        ? 'var(--omt-primary-container)'
                        : undefined,
                    color:
                      idx === selectedIndex
                        ? 'var(--omt-on-primary-container)'
                        : 'var(--omt-on-surface)',
                  }}
                >
                  <span className="font-medium">{cmd.label}</span>
                  <span className="text-xs opacity-65">&gt; {cmd.id}</span>
                </button>
              ))
            : null}

          {!isMathMode && !isCommandMode && matchedLinks.length > 0 ? (
            <>
              <span
                className="px-3 pt-1 text-[11px] font-semibold uppercase tracking-wider"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              >
                {t('omnibar.quickLinksLabel')}
              </span>
              {matchedLinks.map((link, idx) => (
                <a
                  key={link.id}
                  href={link.url}
                  className="omt-interactive flex items-center justify-between px-3 py-2 text-sm no-underline"
                  style={{
                    borderRadius: 'var(--omt-radius-control)',
                    backgroundColor:
                      idx === selectedIndex
                        ? 'var(--omt-primary-container)'
                        : undefined,
                    color:
                      idx === selectedIndex
                        ? 'var(--omt-on-primary-container)'
                        : 'var(--omt-on-surface)',
                  }}
                >
                  <span className="truncate font-medium">{link.title}</span>
                  <span className="flex items-center gap-1 text-xs opacity-65">
                    {link.url}
                    <ArrowUpRight size={13} aria-hidden="true" />
                  </span>
                </a>
              ))}
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
