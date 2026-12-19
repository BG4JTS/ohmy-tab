import { Calculator, Check, Command, Sparkle } from '@phosphor-icons/react';
import { type RefObject, useEffect, useRef } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import type { SearchEngineId, SearchEnginePreset } from '@/schemas/dotfiles-defaults';
import { Popover } from '@/ui/Popover';
import { OmniBarEntryRow } from './OmniBarEntryRow';
import type { SuggestDiagnosticInfo } from './omnibar-suggest';
import type { OmniDropdownEntry, PaletteCommand } from './omnibar-utils';

export function OmniBarModeIcon({ mode }: { mode: 'math' | 'command' }) {
  return mode === 'math' ? (
    <Calculator size={15} weight="duotone" aria-hidden="true" />
  ) : (
    <Command size={15} weight="duotone" aria-hidden="true" />
  );
}

export interface OmniBarEnginePopoverProps {
  open: boolean;
  onClose: () => void;
  anchorRef: RefObject<HTMLElement | null>;
  engines: readonly SearchEnginePreset[];
  activeEngineId: SearchEngineId | undefined;
  onSelectEngine: (id: SearchEngineId) => void;
}

export function OmniBarEnginePopover({
  open,
  onClose,
  anchorRef,
  engines,
  activeEngineId,
  onSelectEngine,
}: OmniBarEnginePopoverProps) {
  const { t } = useI18n();

  return (
    <Popover
      open={open}
      onClose={onClose}
      anchorRef={anchorRef}
      side="bottom"
      align="start"
      offset={8}
      role="menu"
      ariaLabel={t('omnibar.enginesLabel')}
      className="flex min-w-44 flex-col gap-0.5 p-1.5"
    >
      {engines.map((engine) => {
        const isSelected = engine.id === activeEngineId;
        return (
          <button
            key={engine.id}
            type="button"
            role="menuitemradio"
            aria-checked={isSelected}
            onClick={() => onSelectEngine(engine.id)}
            className={`omt-btn w-full justify-between gap-3 px-2.5 py-2 text-left text-xs font-medium ${
              isSelected ? 'omt-btn-tonal' : 'omt-btn-ghost'
            }`}
          >
            <span className="flex items-center gap-2">
              <span>{engine.label}</span>
              <span className="opacity-55">{engine.prefix}</span>
            </span>
            {isSelected ? <Check size={13} weight="bold" aria-hidden="true" /> : null}
          </button>
        );
      })}
    </Popover>
  );
}

export interface OmniBarSuggestionsPopoverProps {
  open: boolean;
  listboxId: string;
  onClose: () => void;
  anchorRef: RefObject<HTMLElement | null>;
  query: string;
  isMathMode: boolean;
  isAutoMath: boolean;
  isCommandMode: boolean;
  mathResult: string | null;
  copiedMath: boolean;
  onCopyMath: (value: string) => void;
  matchedCommands: readonly PaletteCommand[];
  onExecuteCommand: (cmd: PaletteCommand) => void;
  entries: readonly OmniDropdownEntry[];
  selectedIndex: number;
  isFetchingSuggestions: boolean;
  debugDiagnostic?: SuggestDiagnosticInfo | null;
  permissionOrigin?: string;
  onRequestPermission?: (originPattern: string) => void;
  suggestionsEnabled: boolean;
  onSelectEntry: (entry: OmniDropdownEntry, invertNewTab?: boolean) => void;
  onFillQuery: (nextText: string) => void;
  onRemoveHistory: (query: string) => void;
  onClearHistory: () => void;
  onToggleSuggestions: () => void;
}

export function OmniBarSuggestionsPopover({
  open,
  listboxId,
  onClose,
  anchorRef,
  query,
  isMathMode,
  isAutoMath,
  isCommandMode,
  mathResult,
  copiedMath,
  onCopyMath,
  matchedCommands,
  onExecuteCommand,
  entries,
  selectedIndex,
  isFetchingSuggestions,
  debugDiagnostic,
  permissionOrigin,
  onRequestPermission,
  suggestionsEnabled,
  onSelectEntry,
  onFillQuery,
  onRemoveHistory,
  onClearHistory,
  onToggleSuggestions,
}: OmniBarSuggestionsPopoverProps) {
  const { t } = useI18n();
  const activeRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (selectedIndex >= 0) {
      activeRef.current?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [selectedIndex]);

  const setActiveRef = (el: HTMLElement | null) => {
    activeRef.current = el;
  };

  return (
    <Popover
      open={open}
      onClose={onClose}
      anchorRef={anchorRef}
      side="bottom"
      align="start"
      offset={6}
      matchAnchorWidth
      dataPart="omnibar-dropdown"
      role="dialog"
      ariaLabel={
        isCommandMode
          ? t('omnibar.commandsLabel')
          : isMathMode
            ? t('omnibar.calcLabel')
            : t('omnibar.suggestionsLabel')
      }
      className="flex max-h-[min(60dvh,460px)] flex-col overflow-hidden p-2"
    >
      <div
        id={listboxId}
        className="omt-scroll flex flex-1 flex-col gap-0.5 overflow-y-auto"
      >
        {(isMathMode || isAutoMath) && mathResult !== null ? (
          <button
            type="button"
            onClick={() => onCopyMath(mathResult)}
            className="omt-btn omt-btn-tonal w-full justify-between px-3 py-2.5 text-left"
          >
            <span className="flex items-center gap-2 tabular-nums text-lg font-semibold">
              <Calculator size={16} weight="duotone" aria-hidden="true" />
              <span>= {mathResult}</span>
            </span>
            <span
              className="text-xs font-medium"
              style={{ color: 'var(--omt-primary)' }}
            >
              {copiedMath ? t('omnibar.copied') : t('omnibar.calcCopyHint')}
            </span>
          </button>
        ) : null}

        {isCommandMode
          ? matchedCommands.map((cmd, idx) => {
              const active = idx === selectedIndex;
              return (
                <button
                  key={cmd.id}
                  id={`${listboxId}-opt-${idx}`}
                  ref={active ? setActiveRef : undefined}
                  type="button"
                  data-active={active ? 'true' : undefined}
                  onClick={() => onExecuteCommand(cmd)}
                  className={`omt-btn w-full justify-between px-3 py-2 text-left text-sm ${
                    active ? 'omt-btn-tonal' : 'omt-btn-ghost'
                  }`}
                >
                  <span className="min-w-0 truncate font-medium">{cmd.label}</span>
                  <span className="shrink-0 text-xs opacity-65">&gt; {cmd.id}</span>
                </button>
              );
            })
          : null}

        {!isMathMode &&
        !isCommandMode &&
        entries.length === 0 &&
        isFetchingSuggestions ? (
          <div
            className="flex items-center justify-between px-3 py-2 text-xs"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            <span>{t('omnibar.suggestionsLabel')}</span>
            <span className="opacity-70">{t('omnibar.searching')}</span>
          </div>
        ) : null}

        {!isMathMode && !isCommandMode
          ? entries.map((entry, idx) => {
              const active = idx === selectedIndex;
              const prev = idx > 0 ? entries[idx - 1] : undefined;
              return (
                <OmniBarEntryRow
                  key={entry.id}
                  entry={entry}
                  optionId={`${listboxId}-opt-${idx}`}
                  active={active}
                  isNewGroup={prev?.kind !== entry.kind}
                  query={query}
                  isFetchingSuggestions={isFetchingSuggestions}
                  activeRefCallback={active ? setActiveRef : undefined}
                  onSelectEntry={onSelectEntry}
                  onFillQuery={onFillQuery}
                  onRemoveHistory={onRemoveHistory}
                  onClearHistory={onClearHistory}
                />
              );
            })
          : null}
      </div>

      {!isMathMode && !isCommandMode && permissionOrigin && onRequestPermission ? (
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => onRequestPermission(permissionOrigin)}
          className="omt-btn omt-btn-tonal mt-1 w-full justify-center gap-1.5 px-3 py-1.5 text-xs font-medium"
        >
          <span>
            {t('omnibar.grantPermission', {
              host: permissionOrigin.replace(/^https:\/\//, '').replace(/\/\*$/, ''),
            })}
          </span>
        </button>
      ) : null}

      {!isMathMode && !isCommandMode && debugDiagnostic ? (
        <div
          className="mt-1 rounded px-2 py-1 font-mono text-[10px] leading-snug"
          style={{
            backgroundColor: 'var(--omt-surface-container-low)',
            color: debugDiagnostic.ok
              ? 'var(--omt-on-surface-variant)'
              : 'var(--omt-danger)',
          }}
        >
          [debug] {debugDiagnostic.provider} · {debugDiagnostic.source} ·{' '}
          {debugDiagnostic.count} items · {debugDiagnostic.elapsedMs}ms
          {debugDiagnostic.error ? ` · ${debugDiagnostic.error}` : ''}
        </div>
      ) : null}

      {!isMathMode && !isCommandMode ? (
        <div
          className="mt-1.5 flex items-center justify-between gap-2 border-t px-2 pt-1.5 text-[11px]"
          style={{
            borderColor: 'var(--omt-outline-variant)',
            color: 'var(--omt-on-surface-variant)',
          }}
        >
          <span className="truncate opacity-80">{t('omnibar.hintKeys')}</span>
          <button
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={onToggleSuggestions}
            className="omt-btn omt-btn-ghost shrink-0 gap-1 px-2 py-0.5 text-[11px]"
          >
            <Sparkle size={12} weight="duotone" aria-hidden="true" />
            <span>
              {suggestionsEnabled ? t('omnibar.suggestOn') : t('omnibar.suggestOff')}
            </span>
          </button>
        </div>
      ) : null}
    </Popover>
  );
}
