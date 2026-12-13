import { Keyboard, X } from '@phosphor-icons/react';
import { useI18n } from '@/i18n/use-i18n';

interface ShortcutsModalProps {
  onClose: () => void;
}

export default function ShortcutsModal({ onClose }: ShortcutsModalProps) {
  const { t } = useI18n();

  const rows = [
    { keys: 'Ctrl + K', desc: t('shortcuts.focusSearch') },
    { keys: '/', desc: t('shortcuts.slashSearch') },
    { keys: 'Alt + Z', desc: t('shortcuts.toggleZen') },
    { keys: 'Alt + A', desc: t('desktop.galleryTitle') },
    { keys: 'Alt + L', desc: t('shortcuts.toggleEditLayout') },
    { keys: 'Alt + M', desc: t('shortcuts.toggleM3') },
    { keys: 'Alt + ,', desc: t('shortcuts.openStudio') },
    { keys: '?', desc: t('shortcuts.openHelp') },
    { keys: 'Esc', desc: t('shortcuts.closeModal') },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <button
        type="button"
        aria-label={t('shortcuts.close')}
        onClick={onClose}
        className="fixed inset-0 cursor-default bg-black/50"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="omt-shortcuts-title"
        className="omt-card relative z-10 flex w-full max-w-md flex-col gap-4 p-6"
        style={{ backgroundColor: 'var(--omt-surface-highest)' }}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Keyboard
              size={20}
              weight="duotone"
              aria-hidden="true"
              style={{ color: 'var(--omt-primary)' }}
            />
            <h2 id="omt-shortcuts-title" className="text-base font-semibold">
              {t('shortcuts.title')}
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={t('shortcuts.close')}
            className="omt-interactive cursor-pointer p-1.5"
            style={{ borderRadius: 'var(--omt-radius-pill)' }}
          >
            <X size={16} weight="bold" aria-hidden="true" />
          </button>
        </div>

        <ul className="flex flex-col gap-2">
          {rows.map((row) => (
            <li
              key={row.keys}
              className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
              style={{
                backgroundColor: 'var(--omt-surface)',
                borderRadius: 'var(--omt-radius-control)',
              }}
            >
              <span style={{ color: 'var(--omt-on-surface)' }}>{row.desc}</span>
              <kbd
                className="shrink-0 px-2 py-0.5 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--omt-primary-container)',
                  color: 'var(--omt-on-primary-container)',
                  borderRadius: 'var(--omt-radius-control)',
                }}
              >
                {row.keys}
              </kbd>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
