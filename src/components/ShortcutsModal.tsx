import {
  ArrowCounterClockwise,
  Keyboard,
  WarningCircle,
  X,
} from '@phosphor-icons/react';
import { useEffect, useId, useMemo, useState } from 'react';
import { COMMAND_CATALOG, isReservedBrowserShortcut } from '@/commands/command-catalog';
import {
  normalizeShortcutFromEvent,
  resolveShortcutBinding,
} from '@/commands/shortcut-matcher';
import { useI18n } from '@/i18n/use-i18n';
import { type CommandId, DEFAULT_SHORTCUT_BINDINGS } from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Badge, Button, Dialog, IconButton, Surface } from '@/ui';

interface ShortcutsModalProps {
  onClose: () => void;
}

interface ConflictState {
  targetId: CommandId;
  binding: string;
  conflictId: CommandId;
}

export default function ShortcutsModal({ onClose }: ShortcutsModalProps) {
  const { t } = useI18n('desktop');
  const titleId = useId();
  const shortcuts = useSettingsStore((s) => s.shortcuts);
  const setShortcut = useSettingsStore((s) => s.setShortcut);
  const resetShortcuts = useSettingsStore((s) => s.resetShortcuts);

  const [recordingId, setRecordingId] = useState<CommandId | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [conflict, setConflict] = useState<ConflictState | null>(null);

  const hasCustomOverrides = useMemo(
    () => Object.keys(shortcuts ?? {}).length > 0,
    [shortcuts],
  );

  useEffect(() => {
    if (!recordingId) return;

    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      e.stopImmediatePropagation();

      if (e.key === 'Escape') {
        setRecordingId(null);
        setWarning(null);
        setConflict(null);
        return;
      }
      if (e.key === 'Backspace' || e.key === 'Delete') {
        setShortcut(recordingId, null);
        setRecordingId(null);
        setWarning(null);
        setConflict(null);
        return;
      }

      const normalized = normalizeShortcutFromEvent(e);
      if (!normalized) return;

      if (isReservedBrowserShortcut(normalized)) {
        setWarning(t('shortcuts.reservedWarning', { keys: normalized }));
        setConflict(null);
        return;
      }

      const conflicting = COMMAND_CATALOG.find(
        (cmd) =>
          cmd.id !== recordingId &&
          resolveShortcutBinding(cmd.id, shortcuts)?.toLowerCase() ===
            normalized.toLowerCase(),
      );
      if (conflicting) {
        setConflict({
          targetId: recordingId,
          binding: normalized,
          conflictId: conflicting.id,
        });
        setWarning(null);
        return;
      }

      setShortcut(recordingId, normalized);
      setRecordingId(null);
      setWarning(null);
      setConflict(null);
    };

    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [recordingId, setShortcut, shortcuts, t]);

  const handleConfirmOverwrite = () => {
    if (!conflict) return;
    setShortcut(conflict.conflictId, null);
    setShortcut(conflict.targetId, conflict.binding);
    setConflict(null);
    setRecordingId(null);
  };

  return (
    <Dialog
      open
      onClose={onClose}
      ariaLabelledBy={titleId}
      maxWidthClassName="max-w-lg"
      className="gap-3.5 p-6"
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Keyboard
            size={20}
            weight="duotone"
            aria-hidden="true"
            style={{ color: 'var(--omt-primary)' }}
          />
          <h2 id={titleId} className="text-base font-semibold">
            {t('shortcuts.title')}
          </h2>
        </div>

        <div className="flex items-center gap-1.5">
          {hasCustomOverrides ? (
            <Button
              size="sm"
              variant="ghost"
              pill
              onClick={() => {
                resetShortcuts();
                setRecordingId(null);
                setWarning(null);
                setConflict(null);
              }}
            >
              <ArrowCounterClockwise size={13} aria-hidden="true" />
              <span>{t('shortcuts.resetAll')}</span>
            </Button>
          ) : null}
          <IconButton
            onClick={onClose}
            aria-label={t('shortcuts.close')}
            size="sm"
            pill
          >
            <X size={16} weight="bold" aria-hidden="true" />
          </IconButton>
        </div>
      </div>

      <p className="text-xs" style={{ color: 'var(--omt-on-surface-variant)' }}>
        {t('shortcuts.recordHint')}
      </p>

      {warning ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium"
          style={{
            backgroundColor: 'var(--omt-surface-high)',
            color: 'var(--omt-danger)',
          }}
        >
          <WarningCircle size={15} className="shrink-0" aria-hidden="true" />
          <span>{warning}</span>
        </div>
      ) : null}

      {conflict ? (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs"
          style={{
            backgroundColor: 'var(--omt-surface-high)',
            border: '1px solid var(--omt-outline)',
          }}
        >
          <span>
            {t('shortcuts.conflictWarning', {
              keys: conflict.binding,
              action: t(
                COMMAND_CATALOG.find((c) => c.id === conflict.conflictId)?.descKey ??
                  'shortcuts.title',
              ),
            })}
          </span>
          <div className="flex items-center gap-1.5">
            <Button size="sm" variant="primary" pill onClick={handleConfirmOverwrite}>
              {t('shortcuts.overwrite')}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              pill
              onClick={() => {
                setConflict(null);
                setRecordingId(null);
              }}
            >
              {t('shortcuts.cancel')}
            </Button>
          </div>
        </div>
      ) : null}

      <ul className="omt-scroll flex max-h-[55dvh] flex-col gap-1.5 overflow-y-auto pr-1">
        {COMMAND_CATALOG.map((cmd) => {
          const current = resolveShortcutBinding(cmd.id, shortcuts);
          const isModified =
            shortcuts !== undefined &&
            Object.hasOwn(shortcuts, cmd.id) &&
            current !== DEFAULT_SHORTCUT_BINDINGS[cmd.id];
          const isRecording = recordingId === cmd.id;

          return (
            <li key={cmd.id}>
              <Surface
                variant="default"
                rounded="control"
                bordered={false}
                className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
              >
                <span className="truncate" style={{ color: 'var(--omt-on-surface)' }}>
                  {t(cmd.descKey)}
                </span>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setWarning(null);
                      setConflict(null);
                      setRecordingId(isRecording ? null : cmd.id);
                    }}
                    aria-pressed={isRecording}
                    className="omt-focus-ring cursor-pointer rounded-full border-0 bg-transparent p-0"
                    title={t('shortcuts.clickToRecord')}
                  >
                    <Badge
                      tone={
                        isRecording ? 'tertiary' : current ? 'primary' : 'secondary'
                      }
                      size="md"
                    >
                      <kbd className="font-mono text-xs font-semibold">
                        {isRecording
                          ? t('shortcuts.pressKeys')
                          : (current ?? t('shortcuts.unbound'))}
                      </kbd>
                    </Badge>
                  </button>
                  {current !== null ? (
                    <IconButton
                      size="sm"
                      variant="ghost"
                      pill
                      aria-label={t('shortcuts.unbind')}
                      title={t('shortcuts.unbind')}
                      onClick={() => setShortcut(cmd.id, null)}
                    >
                      <X size={12} aria-hidden="true" />
                    </IconButton>
                  ) : null}
                  {isModified ? (
                    <IconButton
                      size="sm"
                      variant="ghost"
                      pill
                      aria-label={t('shortcuts.resetOne')}
                      title={t('shortcuts.resetOne')}
                      onClick={() => resetShortcuts(cmd.id)}
                    >
                      <ArrowCounterClockwise size={13} aria-hidden="true" />
                    </IconButton>
                  ) : null}
                </div>
              </Surface>
            </li>
          );
        })}

        <li>
          <Surface
            variant="default"
            rounded="control"
            bordered={false}
            className="flex items-center justify-between gap-3 px-3 py-2 text-sm opacity-80"
          >
            <span style={{ color: 'var(--omt-on-surface)' }}>
              {t('shortcuts.quickLookShowcase')}
            </span>
            <Badge tone="secondary" size="md">
              <kbd className="font-mono text-xs font-semibold">Hold Space</kbd>
            </Badge>
          </Surface>
        </li>
        <li>
          <Surface
            variant="default"
            rounded="control"
            bordered={false}
            className="flex items-center justify-between gap-3 px-3 py-2 text-sm opacity-80"
          >
            <span style={{ color: 'var(--omt-on-surface)' }}>
              {t('shortcuts.closeModal')}
            </span>
            <Badge tone="secondary" size="md">
              <kbd className="font-mono text-xs font-semibold">Esc</kbd>
            </Badge>
          </Surface>
        </li>
      </ul>
    </Dialog>
  );
}
