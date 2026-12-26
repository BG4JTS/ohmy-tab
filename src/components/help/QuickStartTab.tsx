import {
  ArrowSquareOut,
  ChatCircleText,
  Compass,
  DownloadSimple,
  Image as ImageIcon,
  MagnifyingGlass,
  PaintBrush,
  ShieldWarning,
  Sparkle,
} from '@phosphor-icons/react';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { useStyleEditorStore } from '@/stores/use-style-editor-store';
import {
  applyAndPersistTheme,
  isSafeStyleModeActive,
  setSafeStyleMode,
} from '@/themes/apply-theme';
import { Badge, Button, Surface } from '@/ui';
import { RELEASES_URL, REPO_URL } from '@/utils/feedback-builder';

export interface QuickStartTabProps {
  onStartOnboarding: () => void;
  onStartTour: () => void;
}

export function QuickStartTab({ onStartOnboarding, onStartTour }: QuickStartTabProps) {
  const { t } = useI18n('help');
  const safeModeActive = useStyleEditorStore((s) => s.safeModeActive);

  const handleToggleSafeMode = () => {
    setSafeStyleMode(!isSafeStyleModeActive());
    useStyleEditorStore.getState().refreshSafeMode();
    applyAndPersistTheme(useSettingsStore.getState().theme);
  };

  return (
    <div className="omt-scroll flex max-h-[58dvh] flex-col gap-4 overflow-y-auto pr-1">
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {(
          [
            {
              icon: <MagnifyingGlass size={16} weight="duotone" aria-hidden="true" />,
              title: t('help.quick.omnibarTitle'),
              desc: t('help.quick.omnibarDesc'),
            },
            {
              icon: <ImageIcon size={16} weight="duotone" aria-hidden="true" />,
              title: t('help.quick.wallpaperTitle'),
              desc: t('help.quick.wallpaperDesc'),
            },
            {
              icon: <PaintBrush size={16} weight="duotone" aria-hidden="true" />,
              title: t('help.quick.styleTitle'),
              desc: t('help.quick.styleDesc'),
            },
            {
              icon: <DownloadSimple size={16} weight="duotone" aria-hidden="true" />,
              title: t('help.quick.backupTitle'),
              desc: t('help.quick.backupDesc'),
            },
          ] as const
        ).map((card) => (
          <Surface
            key={card.title}
            variant="default"
            rounded="control"
            className="flex flex-col gap-1.5 p-3"
          >
            <div className="flex items-center gap-2">
              <span style={{ color: 'var(--omt-primary)' }}>{card.icon}</span>
              <h3 className="text-xs font-semibold">{card.title}</h3>
            </div>
            <p
              className="text-xs leading-relaxed"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {card.desc}
            </p>
          </Surface>
        ))}
      </div>

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
          {t('help.quick.actionsTitle')}
        </h3>
        <div className="flex flex-wrap gap-2">
          <Button variant="tonal" size="sm" pill onClick={onStartOnboarding}>
            <Sparkle size={14} aria-hidden="true" />
            {t('help.quick.replayOnboarding')}
          </Button>
          <Button variant="secondary" size="sm" pill onClick={onStartTour}>
            <Compass size={14} aria-hidden="true" />
            {t('help.quick.startTour')}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            pill
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent('omt:open-help', { detail: { tab: 'feedback' } }),
              )
            }
          >
            <ChatCircleText size={14} aria-hidden="true" />
            {t('help.quick.openFeedback')}
          </Button>
        </div>
      </section>

      <Surface
        variant="default"
        rounded="control"
        className="flex flex-wrap items-center justify-between gap-3 p-3"
      >
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <ShieldWarning
            size={18}
            weight="duotone"
            className="mt-0.5 shrink-0"
            aria-hidden="true"
            style={{
              color: safeModeActive ? 'var(--omt-danger)' : 'var(--omt-primary)',
            }}
          />
          <div className="flex flex-col gap-0.5">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold">
                {t('help.quick.safeModeTitle')}
              </span>
              {safeModeActive ? (
                <Badge tone="tertiary" size="sm">
                  {t('help.quick.safeModeActive')}
                </Badge>
              ) : null}
            </div>
            <p
              className="text-xs leading-snug"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {t('help.quick.safeModeDesc')}
            </p>
          </div>
        </div>
        <Button
          variant={safeModeActive ? 'danger' : 'secondary'}
          size="sm"
          pill
          onClick={handleToggleSafeMode}
        >
          {safeModeActive ? t('help.quick.safeModeOn') : t('help.quick.safeModeOff')}
        </Button>
      </Surface>

      <section className="flex flex-col gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider opacity-75">
          {t('help.quick.docsTitle')}
        </h3>
        <div className="flex flex-wrap gap-2">
          <a
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="omt-focus-ring inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium no-underline"
            style={{
              backgroundColor: 'var(--omt-surface-high)',
              color: 'var(--omt-on-surface)',
            }}
          >
            {t('help.quick.docsReadme')}
            <ArrowSquareOut size={12} aria-hidden="true" />
          </a>
          <a
            href={`${REPO_URL}/blob/main/packages/widget-sdk/README.md`}
            target="_blank"
            rel="noopener noreferrer"
            className="omt-focus-ring inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium no-underline"
            style={{
              backgroundColor: 'var(--omt-surface-high)',
              color: 'var(--omt-on-surface)',
            }}
          >
            {t('help.quick.docsSdk')}
            <ArrowSquareOut size={12} aria-hidden="true" />
          </a>
          <a
            href={RELEASES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="omt-focus-ring inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium no-underline"
            style={{
              backgroundColor: 'var(--omt-surface-high)',
              color: 'var(--omt-on-surface)',
            }}
          >
            {t('help.quick.docsReleases')}
            <ArrowSquareOut size={12} aria-hidden="true" />
          </a>
        </div>
      </section>
    </div>
  );
}
