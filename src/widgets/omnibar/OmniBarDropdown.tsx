import { ArrowUpRight, Check } from '@phosphor-icons/react';
import type { RefObject } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import type { SearchEngineId, SearchEnginePreset } from '@/schemas/dotfiles-defaults';
import { Popover } from '@/ui/Popover';
import type { OmniSuggestionLink, PaletteCommand } from './omnibar-utils';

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
  onClose: () => void;
  anchorRef: RefObject<HTMLElement | null>;
  isMathMode: boolean;
  isCommandMode: boolean;
  mathResult: string | null;
  copiedMath: boolean;
  onCopyMath: (value: string) => void;
  matchedCommands: readonly PaletteCommand[];
  onExecuteCommand: (cmd: PaletteCommand) => void;
  matchedLinks: readonly OmniSuggestionLink[];
  selectedIndex: number;
}

export function OmniBarSuggestionsPopover({
  open,
  onClose,
  anchorRef,
  isMathMode,
  isCommandMode,
  mathResult,
  copiedMath,
  onCopyMath,
  matchedCommands,
  onExecuteCommand,
  matchedLinks,
  selectedIndex,
}: OmniBarSuggestionsPopoverProps) {
  const { t } = useI18n();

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
      role="listbox"
      ariaLabel={
        isCommandMode
          ? t('omnibar.commandsLabel')
          : isMathMode
            ? t('omnibar.calcLabel')
            : t('omnibar.quickLinksLabel')
      }
      className="omt-scroll flex max-h-[min(56dvh,420px)] flex-col gap-1 overflow-y-auto p-2"
    >
      {isMathMode && mathResult !== null ? (
        <button
          type="button"
          onClick={() => onCopyMath(mathResult)}
          className="omt-btn omt-btn-ghost w-full justify-between px-3 py-2.5 text-left"
        >
          <span className="tabular-nums text-lg font-semibold">= {mathResult}</span>
          <span className="text-xs font-medium" style={{ color: 'var(--omt-primary)' }}>
            {copiedMath ? t('omnibar.copied') : t('omnibar.calcCopyHint')}
          </span>
        </button>
      ) : null}

      {isCommandMode
        ? matchedCommands.map((cmd, idx) => (
            <button
              key={cmd.id}
              type="button"
              onClick={() => onExecuteCommand(cmd)}
              className={`omt-btn w-full justify-between px-3 py-2 text-left text-sm ${
                idx === selectedIndex ? 'omt-btn-tonal' : 'omt-btn-ghost'
              }`}
            >
              <span className="min-w-0 truncate font-medium">{cmd.label}</span>
              <span className="shrink-0 text-xs opacity-65">&gt; {cmd.id}</span>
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
              className={`omt-btn w-full justify-between px-3 py-2 text-sm no-underline ${
                idx === selectedIndex ? 'omt-btn-tonal' : 'omt-btn-ghost'
              }`}
            >
              <span className="min-w-0 truncate font-medium">{link.title}</span>
              <span className="flex shrink-0 items-center gap-1 text-xs opacity-65">
                <span className="max-w-44 truncate">{link.url}</span>
                <ArrowUpRight size={13} aria-hidden="true" />
              </span>
            </a>
          ))}
        </>
      ) : null}
    </Popover>
  );
}
