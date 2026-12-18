import { useMemo } from 'react';
import { searchCssProperties } from '@/themes/css-property-catalog';
import { OMT_PARTS } from '@/themes/omt-parts';
import { ALL_STYLE_TOKEN_VARS } from '@/themes/types';

export interface AutocompleteItem {
  label: string;
  insertText: string;
  kind: 'token' | 'part' | 'property';
}

export interface AutocompleteContext {
  kind: 'token' | 'part' | 'property';
  query: string;
  replaceStart: number;
}

/**
 * Detects whether the text immediately before the textarea caret matches:
 * - `--omt-...` CSS token prefix
 * - `[data-omt-part="...` semantic part selector prefix
 * - CSS property name inside a `{ ... }` block
 */
export function detectCssAutocompleteContext(
  source: string,
  caret: number,
): AutocompleteContext | null {
  const before = source.slice(0, caret);

  const tokenMatch = /(--omt-[a-z0-9-]*)$/i.exec(before);
  if (tokenMatch?.[1]) {
    return {
      kind: 'token',
      query: tokenMatch[1].toLowerCase(),
      replaceStart: caret - tokenMatch[1].length,
    };
  }

  const partMatch = /(\[data-omt-part=["']?[a-z0-9-]*)$/i.exec(before);
  if (partMatch?.[1]) {
    const q = partMatch[1].replace(/^\[data-omt-part=["']?/i, '').toLowerCase();
    return {
      kind: 'part',
      query: q,
      replaceStart: caret - partMatch[1].length,
    };
  }

  const lastOpen = before.lastIndexOf('{');
  const lastClose = before.lastIndexOf('}');
  if (lastOpen > lastClose) {
    const propMatch = /(?:^|[\n;{]\s*)([a-z-]{2,})$/i.exec(before);
    if (propMatch?.[1]) {
      return {
        kind: 'property',
        query: propMatch[1].toLowerCase(),
        replaceStart: caret - propMatch[1].length,
      };
    }
  }

  return null;
}

export function buildAutocompleteItems(
  ctx: AutocompleteContext | null,
): AutocompleteItem[] {
  if (!ctx) return [];

  if (ctx.kind === 'token') {
    return ALL_STYLE_TOKEN_VARS.filter((tok) => tok.includes(ctx.query))
      .slice(0, 10)
      .map((tok) => ({ label: tok, insertText: tok, kind: 'token' }));
  }

  if (ctx.kind === 'part') {
    return OMT_PARTS.filter((part) => part.includes(ctx.query))
      .slice(0, 10)
      .map((part) => ({
        label: `[data-omt-part="${part}"]`,
        insertText: `[data-omt-part="${part}"]`,
        kind: 'part',
      }));
  }

  return searchCssProperties(ctx.query, 10).map((entry) => ({
    label: entry.name,
    insertText: `${entry.name}: `,
    kind: 'property',
  }));
}

export interface CssAutocompleteMenuProps {
  items: readonly AutocompleteItem[];
  activeIndex: number;
  onSelect: (item: AutocompleteItem) => void;
}

export function CssAutocompleteMenu({
  items,
  activeIndex,
  onSelect,
}: CssAutocompleteMenuProps) {
  const rendered = useMemo(() => items, [items]);
  if (rendered.length === 0) return null;

  return (
    <div
      role="listbox"
      data-omt-chrome="true"
      className="omt-overlay-surface flex max-h-40 flex-col overflow-y-auto rounded-lg border p-1 shadow-xl"
    >
      {rendered.map((item, idx) => {
        const active = idx === activeIndex;
        return (
          <button
            key={`${item.kind}-${item.label}`}
            type="button"
            role="option"
            aria-selected={active}
            onMouseDown={(e) => {
              e.preventDefault();
              onSelect(item);
            }}
            className="flex items-center justify-between gap-2 rounded px-2 py-1 text-left font-mono text-[11px] transition-colors"
            style={{
              backgroundColor: active ? 'var(--omt-primary-container)' : 'transparent',
              color: active
                ? 'var(--omt-on-primary-container)'
                : 'var(--omt-on-surface)',
            }}
          >
            <span className="truncate">{item.label}</span>
            <span className="text-[10px] uppercase opacity-60">{item.kind}</span>
          </button>
        );
      })}
    </div>
  );
}
