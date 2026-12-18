import { ArrowCounterClockwise, ShieldWarning, X } from '@phosphor-icons/react';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { useStyleEditorStore } from '@/stores/use-style-editor-store';
import { applyAndPersistTheme } from '@/themes/apply-theme';
import { Button } from '@/ui';

/**
 * Protected recovery banner rendered when Safe Style Mode (`?safe-style=1` or
 * `sessionStorage['omt:safe-style'] === '1'`) is active.
 */
export function SafeStyleBanner() {
  const { t } = useI18n('style-editor');
  const safeModeActive = useStyleEditorStore((s) => s.safeModeActive);
  const exitSafeMode = useStyleEditorStore((s) => s.exitSafeMode);
  const applyThemePatch = useSettingsStore((s) => s.applyThemePatch);

  if (!safeModeActive) return null;

  const handleExit = () => {
    exitSafeMode();
    applyAndPersistTheme(useSettingsStore.getState().theme);
  };

  const handleResetAll = () => {
    exitSafeMode();
    applyThemePatch({
      tokenOverrides: {},
      elementStyles: [],
      customCss: '',
    });
  };

  return (
    <div
      role="status"
      data-omt-protected="true"
      data-omt-chrome="true"
      className="omt-z-inspector fixed top-3 left-1/2 flex w-[min(92vw,42rem)] -translate-x-1/2 flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 shadow-lg"
      style={{
        backgroundColor: 'var(--omt-surface-high)',
        color: 'var(--omt-on-surface)',
        borderColor: 'var(--omt-danger)',
      }}
    >
      <div className="flex min-w-0 items-center gap-2">
        <ShieldWarning
          size={18}
          weight="fill"
          style={{ color: 'var(--omt-danger)' }}
          aria-hidden="true"
        />
        <div className="min-w-0">
          <p className="text-xs font-semibold leading-tight">
            {t('styleEditor.safeMode.title')}
          </p>
          <p className="text-[11px] opacity-80">{t('styleEditor.safeMode.desc')}</p>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <Button
          size="sm"
          variant="danger"
          onClick={handleResetAll}
          aria-label={t('styleEditor.safeMode.reset')}
        >
          <ArrowCounterClockwise size={13} aria-hidden="true" />
          {t('styleEditor.safeMode.reset')}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          onClick={handleExit}
          aria-label={t('styleEditor.safeMode.exit')}
        >
          <X size={13} aria-hidden="true" />
          {t('styleEditor.safeMode.exit')}
        </Button>
      </div>
    </div>
  );
}
