import { ArrowRight, MagnifyingGlass } from '@phosphor-icons/react';
import { type FormEvent, useEffect, useRef, useState } from 'react';
import { isSafeHttpUrl, SEARCH_ENGINES, type SearchEngineId } from '@/schemas/dotfiles';
import { useSettingsStore } from '@/stores/use-settings-store';

export function buildSearchTargetUrl(query: string, engineId: SearchEngineId): string {
  const trimmed = query.trim();
  if (isSafeHttpUrl(trimmed)) {
    return trimmed;
  }
  const engine =
    SEARCH_ENGINES.find((item) => item.id === engineId) ?? SEARCH_ENGINES[0];
  return engine.searchUrlTemplate.replace('{query}', encodeURIComponent(trimmed));
}

export function OmniBarWidget() {
  const defaultEngine = useSettingsStore((s) => s.defaultEngine);
  const setDefaultEngine = useSettingsStore((s) => s.setDefaultEngine);

  const [overrideEngine, setOverrideEngine] = useState<SearchEngineId | null>(null);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const activeEngineId = overrideEngine ?? defaultEngine;
  const activeEngine =
    SEARCH_ENGINES.find((item) => item.id === activeEngineId) ?? SEARCH_ENGINES[0];

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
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

  const handleInputChange = (nextValue: string) => {
    const prefixMatch = nextValue.match(/^([a-z]{1,4})\s(.*)$/i);
    if (prefixMatch) {
      const candidatePrefix = prefixMatch[1]?.toLowerCase();
      const remainder = prefixMatch[2] ?? '';
      const matchedEngine = SEARCH_ENGINES.find(
        (item) => item.prefix === candidatePrefix,
      );
      if (matchedEngine) {
        setOverrideEngine(matchedEngine.id);
        setQuery(remainder);
        return;
      }
    }
    setQuery(nextValue);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!query.trim()) {
      return;
    }
    const targetUrl = buildSearchTargetUrl(query, activeEngine.id);
    window.location.assign(targetUrl);
  };

  const cycleEngine = (nextId: SearchEngineId) => {
    setOverrideEngine(null);
    setDefaultEngine(nextId);
    inputRef.current?.focus();
  };

  return (
    <div className="flex flex-col gap-3">
      <form
        onSubmit={handleSubmit}
        aria-label="Web search"
        className="omt-omnibar flex items-center gap-3 px-4 py-3"
      >
        <MagnifyingGlass
          size={20}
          weight="regular"
          aria-hidden="true"
          style={{ color: 'var(--omt-primary)' }}
          className="shrink-0"
        />

        <span
          className="shrink-0 px-2.5 py-1 text-xs font-semibold"
          style={{
            backgroundColor: 'var(--omt-primary-container)',
            color: 'var(--omt-on-primary-container)',
            borderRadius: 'var(--omt-radius-pill)',
          }}
        >
          {activeEngine.label}
        </span>

        <label htmlFor="omt-omnibar-input" className="sr-only">
          Search query or URL
        </label>
        <input
          ref={inputRef}
          id="omt-omnibar-input"
          type="text"
          value={query}
          onChange={(e) => handleInputChange(e.target.value)}
          placeholder={activeEngine.placeholder}
          autoComplete="off"
          spellCheck={false}
          className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:opacity-60"
          style={{ color: 'var(--omt-on-surface)' }}
        />

        <kbd
          className="hidden shrink-0 px-2 py-0.5 text-xs font-medium sm:inline-block"
          style={{
            backgroundColor: 'var(--omt-secondary-container)',
            color: 'var(--omt-on-secondary-container)',
            borderRadius: 'var(--omt-radius-control)',
          }}
        >
          Ctrl+K
        </kbd>

        <button
          type="submit"
          aria-label="Execute search"
          className="omt-m3-morph flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center transition-transform active:scale-95"
          style={{
            backgroundColor: 'var(--omt-primary)',
            color: 'var(--omt-on-primary)',
            borderRadius: 'var(--omt-radius-pill)',
          }}
        >
          <ArrowRight size={18} weight="bold" aria-hidden="true" />
        </button>
      </form>

      <fieldset
        className="m-0 flex flex-wrap items-center gap-1.5 border-0 p-0"
        aria-label="Search engines"
      >
        {SEARCH_ENGINES.map((engine) => {
          const isSelected = engine.id === activeEngine.id;
          return (
            <button
              key={engine.id}
              type="button"
              onClick={() => cycleEngine(engine.id)}
              aria-pressed={isSelected}
              className="omt-m3-morph cursor-pointer px-3 py-1 text-xs font-medium transition-colors"
              style={{
                backgroundColor: isSelected
                  ? 'var(--omt-primary-container)'
                  : 'var(--omt-secondary-container)',
                color: isSelected
                  ? 'var(--omt-on-primary-container)'
                  : 'var(--omt-on-secondary-container)',
                borderRadius: 'var(--omt-radius-pill)',
              }}
            >
              {engine.label} <span className="opacity-65">({engine.prefix})</span>
            </button>
          );
        })}
      </fieldset>
    </div>
  );
}
