import { ArrowRight, CaretDown, MagnifyingGlass, X } from '@phosphor-icons/react';
import {
  type FormEvent,
  type KeyboardEvent,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import {
  matchShortcutEvent,
  resolveShortcutBinding,
} from '@/commands/shortcut-matcher';
import { useI18n } from '@/i18n/use-i18n';
import {
  DEFAULT_SEARCH_ENGINES,
  type SearchEngineId,
} from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Button } from '@/ui/Button';
import { IconButton } from '@/ui/IconButton';
import type { OmniBarRuntimeHandle } from './OmniBarRuntime';
import { buildSearchTargetUrl } from './omnibar-utils';

const LazyOmniBarEnginePopover = lazy(() =>
  import('./OmniBarDropdown').then((m) => ({ default: m.OmniBarEnginePopover })),
);
const LazyOmniBarModeIcon = lazy(() =>
  import('./OmniBarDropdown').then((m) => ({ default: m.OmniBarModeIcon })),
);
const LazyOmniBarRuntime = lazy(() =>
  import('./OmniBarRuntime').then((m) => ({ default: m.OmniBarRuntime })),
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
  const listboxId = useId();
  const defaultEngine = useSettingsStore((s) => s.defaultEngine);
  const searchEngines = useSettingsStore((s) => s.searchEngines);
  const setDefaultEngine = useSettingsStore((s) => s.setDefaultEngine);

  const [overrideEngine, setOverrideEngine] = useState<SearchEngineId | null>(null);
  const [query, setQuery] = useState('');
  const [engineMenuOpen, setEngineMenuOpen] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [isComposing, setIsComposing] = useState(false);
  const [runtimeActivated, setRuntimeActivated] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const engineTriggerRef = useRef<HTMLButtonElement>(null);
  const runtimeHandleRef = useRef<OmniBarRuntimeHandle | null>(null);

  const engines = searchEngines.length > 0 ? searchEngines : DEFAULT_SEARCH_ENGINES;
  const activeEngineId = overrideEngine ?? defaultEngine;
  const activeEngine = engines.find((item) => item.id === activeEngineId) ?? engines[0];
  const trimmed = query.trim();
  const isMathMode = trimmed.startsWith('=');
  const isCommandMode = trimmed.startsWith('>');

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.isContentEditable;

      const overrides = useSettingsStore.getState().shortcuts;
      if (
        matchShortcutEvent(event, resolveShortcutBinding('search.focus', overrides))
      ) {
        event.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      } else if (
        !isEditable &&
        matchShortcutEvent(event, resolveShortcutBinding('search.slash', overrides))
      ) {
        event.preventDefault();
        inputRef.current?.focus();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleInputChange = useCallback(
    (nextValue: string) => {
      setRuntimeActivated(true);
      runtimeHandleRef.current?.onInputChanged();
      const prefixMatch = nextValue.match(/^([a-z0-9]{1,8})\s(.*)$/i);
      if (prefixMatch && !nextValue.startsWith('=') && !nextValue.startsWith('>')) {
        const candidatePrefix = prefixMatch[1]?.toLowerCase();
        const matchedEngine = engines.find(
          (item) => item.prefix.toLowerCase() === candidatePrefix,
        );
        if (matchedEngine) {
          setOverrideEngine(matchedEngine.id);
          setQuery(prefixMatch[2] ?? '');
          return;
        }
      }
      setQuery(nextValue);
    },
    [engines],
  );

  const handleKeyDown = useCallback(
    (event: KeyboardEvent<HTMLInputElement>) => {
      if (runtimeHandleRef.current) {
        runtimeHandleRef.current.handleKeyDown(event);
        return;
      }
      if (event.nativeEvent.isComposing || isComposing || event.keyCode === 229) return;
      if (event.key === 'Escape') {
        setQuery('');
        setOverrideEngine(null);
        setEngineMenuOpen(false);
      }
    },
    [isComposing],
  );

  const handleSubmit = useCallback(
    (event: FormEvent<HTMLFormElement>) => {
      if (runtimeHandleRef.current) {
        runtimeHandleRef.current.handleSubmit(event);
        return;
      }
      event.preventDefault();
      if (!trimmed) return;
      window.location.assign(
        buildSearchTargetUrl(query, activeEngine?.id ?? 'google', engines),
      );
    },
    [trimmed, query, activeEngine?.id, engines],
  );

  const handleClearInput = useCallback(() => {
    setQuery('');
    inputRef.current?.focus();
  }, []);

  const selectEngine = useCallback(
    (nextId: SearchEngineId) => {
      setOverrideEngine(null);
      setDefaultEngine(nextId);
      setEngineMenuOpen(false);
      inputRef.current?.focus();
    },
    [setDefaultEngine],
  );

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
        className="omt-omnibar flex items-center gap-2 px-3 py-2.5 shadow-lg"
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
            style={
              overrideEngine && !isMathMode && !isCommandMode
                ? { borderColor: 'var(--omt-primary)' }
                : undefined
            }
          >
            {isMathMode || isCommandMode ? (
              <Suspense
                fallback={
                  <MagnifyingGlass size={15} weight="bold" aria-hidden="true" />
                }
              >
                <LazyOmniBarModeIcon mode={isMathMode ? 'math' : 'command'} />
              </Suspense>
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

        <div className="relative flex min-w-0 flex-1 items-center overflow-hidden">
          <input
            ref={inputRef}
            id={inputId}
            data-omt-part="omnibar-input"
            type="text"
            aria-autocomplete="both"
            value={query}
            onChange={(e) => handleInputChange(e.target.value)}
            onFocus={() => {
              setRuntimeActivated(true);
              setIsFocused(true);
              runtimeHandleRef.current?.onFocusChanged(true);
            }}
            onBlur={() => {
              setIsFocused(false);
              runtimeHandleRef.current?.onFocusChanged(false);
            }}
            onCompositionStart={() => setIsComposing(true)}
            onCompositionEnd={() => setIsComposing(false)}
            onKeyDown={handleKeyDown}
            placeholder={t('omnibar.placeholder', {
              engine: activeEngine?.label ?? 'Google',
            })}
            autoComplete="off"
            spellCheck={false}
            className="relative min-w-0 flex-1 bg-transparent px-1 text-[15px] outline-none placeholder:opacity-55"
            style={{ color: 'var(--omt-on-surface)' }}
          />
        </div>

        {query.length > 0 ? (
          <IconButton
            type="button"
            variant="ghost"
            size="sm"
            pill
            aria-label={t('omnibar.clearInput')}
            onClick={handleClearInput}
          >
            <X size={14} weight="bold" aria-hidden="true" />
          </IconButton>
        ) : null}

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

      {runtimeActivated ? (
        <Suspense fallback={null}>
          <LazyOmniBarRuntime
            handleRef={runtimeHandleRef}
            formRef={formRef}
            inputRef={inputRef}
            listboxId={listboxId}
            query={query}
            setQuery={setQuery}
            engines={engines}
            activeEngineId={activeEngine?.id ?? 'google'}
            overrideEngine={overrideEngine}
            setOverrideEngine={setOverrideEngine}
            engineMenuOpen={engineMenuOpen}
            setEngineMenuOpen={setEngineMenuOpen}
            isFocused={isFocused}
            isComposing={isComposing}
            onOpenStudio={onOpenStudio}
            onOpenShortcuts={onOpenShortcuts}
            onOpenStore={onOpenStore}
            onToggleDebug={onToggleDebug}
          />
        </Suspense>
      ) : null}
    </div>
  );
}
