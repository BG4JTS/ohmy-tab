import { Keyboard, X } from '@phosphor-icons/react';
import { useId } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import { Badge, Dialog, IconButton, Surface } from '@/ui';

interface ShortcutsModalProps {
  onClose: () => void;
}

export default function ShortcutsModal({ onClose }: ShortcutsModalProps) {
  const { t } = useI18n('desktop');
  const titleId = useId();

  const rows = [
    { keys: 'Ctrl + K', desc: t('shortcuts.focusSearch') },
    { keys: '/', desc: t('shortcuts.slashSearch') },
    { keys: 'Alt + Z', desc: t('shortcuts.toggleZen') },
    { keys: 'Alt + W', desc: t('shortcuts.toggleShowcase') },
    { keys: 'Hold Space', desc: t('shortcuts.quickLookShowcase') },
    { keys: 'Alt + A', desc: t('desktop.galleryTitle') },
    { keys: 'Alt + L', desc: t('shortcuts.toggleEditLayout') },
    { keys: 'Alt + M', desc: t('shortcuts.toggleM3') },
    { keys: 'Alt + E', desc: t('shortcuts.toggleStylePicker') },
    { keys: 'Alt + Shift + 0', desc: t('shortcuts.toggleSafeStyle') },
    { keys: 'Alt + ,', desc: t('shortcuts.openStudio') },
    { keys: 'Alt + Shift + D', desc: t('shortcuts.toggleDebug') },
    { keys: '?', desc: t('shortcuts.openHelp') },
    { keys: 'Esc', desc: t('shortcuts.closeModal') },
  ];

  return (
    <Dialog
      open
      onClose={onClose}
      ariaLabelledBy={titleId}
      maxWidthClassName="max-w-md"
      className="gap-4 p-6"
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

        <IconButton onClick={onClose} aria-label={t('shortcuts.close')} size="sm" pill>
          <X size={16} weight="bold" aria-hidden="true" />
        </IconButton>
      </div>

      <ul className="omt-scroll flex flex-col gap-2 overflow-y-auto">
        {rows.map((row) => (
          <li key={row.keys}>
            <Surface
              variant="default"
              rounded="control"
              bordered={false}
              className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
            >
              <span style={{ color: 'var(--omt-on-surface)' }}>{row.desc}</span>
              <Badge tone="primary" size="md">
                <kbd className="font-mono text-xs font-semibold">{row.keys}</kbd>
              </Badge>
            </Surface>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}
