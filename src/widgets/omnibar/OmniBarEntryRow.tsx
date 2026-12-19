import {
  ArrowUpLeft,
  ArrowUpRight,
  BookmarkSimple,
  ClockCounterClockwise,
  Globe,
  MagnifyingGlass,
  X,
} from '@phosphor-icons/react';
import { useI18n } from '@/i18n/use-i18n';
import { splitSuggestionHighlight } from './omnibar-suggest';
import type { OmniDropdownEntry } from './omnibar-utils';

export interface OmniBarEntryRowProps {
  entry: OmniDropdownEntry;
  optionId: string;
  active: boolean;
  isNewGroup: boolean;
  query: string;
  isFetchingSuggestions: boolean;
  activeRefCallback?: (el: HTMLElement | null) => void;
  onSelectEntry: (entry: OmniDropdownEntry, invertNewTab?: boolean) => void;
  onFillQuery: (nextText: string) => void;
  onRemoveHistory: (query: string) => void;
  onClearHistory: () => void;
}

export function OmniBarEntryRow({
  entry,
  optionId,
  active,
  isNewGroup,
  query,
  isFetchingSuggestions,
  activeRefCallback,
  onSelectEntry,
  onFillQuery,
  onRemoveHistory,
  onClearHistory,
}: OmniBarEntryRowProps) {
  const { t } = useI18n();

  return (
    <div className="flex flex-col gap-0.5">
      {isNewGroup && entry.kind === 'link' ? (
        <span
          className="px-3 pt-1.5 text-[11px] font-semibold uppercase tracking-wider"
          style={{ color: 'var(--omt-on-surface-variant)' }}
        >
          {t('omnibar.quickLinksLabel')}
        </span>
      ) : null}

      {isNewGroup && entry.kind === 'history' ? (
        <div className="flex items-center justify-between px-3 pt-1.5">
          <span
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {t('omnibar.historyLabel')}
          </span>
          {!query.trim() ? (
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={onClearHistory}
              className="omt-btn omt-btn-ghost px-1.5 py-0.5 text-[11px] opacity-75 hover:opacity-100"
            >
              {t('omnibar.clearHistory')}
            </button>
          ) : null}
        </div>
      ) : null}

      {isNewGroup && entry.kind === 'suggest' ? (
        <div className="flex items-center justify-between px-3 pt-1.5">
          <span
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {t('omnibar.suggestionsLabel')}
          </span>
          {isFetchingSuggestions ? (
            <span
              className="text-[11px] opacity-65"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {t('omnibar.searching')}
            </span>
          ) : null}
        </div>
      ) : null}

      {entry.kind === 'url' ? (
        <button
          id={optionId}
          ref={activeRefCallback}
          type="button"
          data-active={active ? 'true' : undefined}
          onMouseDown={(e) => e.preventDefault()}
          onClick={(e) => onSelectEntry(entry, e.ctrlKey || e.metaKey)}
          className={`omt-btn w-full justify-between px-3 py-2 text-left text-sm ${
            active ? 'omt-btn-tonal' : 'omt-btn-ghost'
          }`}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            <Globe size={15} weight="duotone" aria-hidden="true" />
            <span className="truncate font-medium">{entry.url}</span>
          </span>
          <span
            className="flex shrink-0 items-center gap-1 text-xs font-medium"
            style={{ color: 'var(--omt-primary)' }}
          >
            <span>{t('omnibar.visitUrl')}</span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </span>
        </button>
      ) : null}

      {entry.kind === 'link' ? (
        <a
          id={optionId}
          ref={activeRefCallback}
          href={entry.link.url}
          data-active={active ? 'true' : undefined}
          className={`omt-btn w-full justify-between px-3 py-2 text-sm no-underline ${
            active ? 'omt-btn-tonal' : 'omt-btn-ghost'
          }`}
        >
          <span className="flex min-w-0 items-center gap-2.5">
            {entry.link.source === 'bookmark' ? (
              <BookmarkSimple size={15} weight="duotone" aria-hidden="true" />
            ) : (
              <Globe size={15} weight="duotone" aria-hidden="true" />
            )}
            <span className="truncate font-medium">{entry.link.title}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5 text-xs opacity-65">
            {entry.link.source === 'bookmark' ? (
              <span>{t('omnibar.bookmarkBadge')}</span>
            ) : null}
            <span className="max-w-44 truncate">{entry.link.url}</span>
            <ArrowUpRight size={13} aria-hidden="true" />
          </span>
        </a>
      ) : null}

      {entry.kind === 'history' || entry.kind === 'suggest' ? (
        <div
          id={optionId}
          ref={activeRefCallback}
          data-active={active ? 'true' : undefined}
          className={`omt-btn w-full justify-between gap-1 px-2 py-1 text-sm ${
            active ? 'omt-btn-tonal' : 'omt-btn-ghost'
          }`}
        >
          <button
            type="button"
            aria-label={entry.query}
            onMouseDown={(e) => e.preventDefault()}
            onClick={(e) => onSelectEntry(entry, e.ctrlKey || e.metaKey)}
            className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 bg-transparent px-1 py-1 text-left"
            style={{ color: 'inherit' }}
          >
            {entry.kind === 'history' ? (
              <ClockCounterClockwise
                size={15}
                aria-hidden="true"
                className="shrink-0 opacity-65"
              />
            ) : (
              <MagnifyingGlass
                size={15}
                aria-hidden="true"
                className="shrink-0 opacity-65"
              />
            )}
            <SuggestionText suggestion={entry.query} query={query} />
          </button>

          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              aria-label={t('omnibar.fillQuery')}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => onFillQuery(entry.query)}
              className="omt-btn omt-btn-ghost h-7 w-7 p-0 opacity-65 hover:opacity-100"
            >
              <ArrowUpLeft size={13} aria-hidden="true" />
            </button>
            {entry.kind === 'history' ? (
              <button
                type="button"
                aria-label={t('omnibar.removeHistory')}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onRemoveHistory(entry.query)}
                className="omt-btn omt-btn-ghost h-7 w-7 p-0 opacity-65 hover:opacity-100"
              >
                <X size={13} aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}

function SuggestionText({ suggestion, query }: { suggestion: string; query: string }) {
  const { prefix, rest } = splitSuggestionHighlight(suggestion, query);
  if (!prefix) {
    return <span className="min-w-0 truncate">{suggestion}</span>;
  }
  return (
    <span className="min-w-0 truncate">
      <span className="opacity-75">{prefix}</span>
      <strong className="font-semibold">{rest}</strong>
    </span>
  );
}
