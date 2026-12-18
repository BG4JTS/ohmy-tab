import {
  Check,
  Eye,
  EyeSlash,
  FrameCorners,
  Image as ImageIcon,
  Keyboard,
  Layout,
  PaintBrush,
  Plus,
  Sliders,
  Sparkle,
} from '@phosphor-icons/react';
import { lazy, Suspense } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Button } from '@/ui/Button';
import { IconButton } from '@/ui/IconButton';

const LazyBgmPlayer = lazy(() => import('@/components/BgmPlayer'));

export interface FloatingDockProps {
  editDesktop: boolean;
  showcaseActive?: boolean;
  stylePickerActive?: boolean;
  onOpenGallery: () => void;
  onSetEditDesktop: (editing: boolean) => void;
  onToggleShowcase?: () => void;
  onToggleStylePicker?: () => void;
  onOpenWallpaper: () => void;
  onOpenShortcuts: () => void;
  onOpenStudio: () => void;
}

export function FloatingDock({
  editDesktop,
  showcaseActive = false,
  stylePickerActive = false,
  onOpenGallery,
  onSetEditDesktop,
  onToggleShowcase,
  onToggleStylePicker,
  onOpenWallpaper,
  onOpenShortcuts,
  onOpenStudio,
}: FloatingDockProps) {
  const { t } = useI18n();
  const paradigm = useSettingsStore((s) => s.theme.paradigm);
  const zenMode = useSettingsStore((s) => s.layout.zenMode);
  const setParadigm = useSettingsStore((s) => s.setParadigm);
  const toggleZenMode = useSettingsStore((s) => s.toggleZenMode);

  const toggleM3QuickPreview = () => {
    setParadigm(paradigm === 'material-you-m3' ? 'zen-bento' : 'material-you-m3');
  };

  return (
    <nav
      data-omt-part="dock"
      aria-label={t('studio.title')}
      className="omt-floating-dock omt-z-dock fixed bottom-5 left-1/2 flex -translate-x-1/2 items-center gap-1 px-2 py-1.5"
    >
      {!zenMode ? (
        <>
          <IconButton
            onClick={onOpenGallery}
            aria-label={t('desktop.galleryTitle')}
            title={t('desktop.galleryTitle')}
            size="sm"
            pill
            className="h-8 w-8"
          >
            <Plus size={16} weight="bold" aria-hidden="true" />
          </IconButton>

          {editDesktop ? (
            <Button
              onClick={() => onSetEditDesktop(false)}
              aria-pressed
              aria-label={t('desktop.done')}
              title={t('desktop.done')}
              variant="primary"
              size="sm"
              pill
              className="h-8 px-3 font-semibold"
            >
              <Check size={14} weight="bold" aria-hidden="true" />
              <span>{t('desktop.done')}</span>
            </Button>
          ) : (
            <IconButton
              onClick={() => onSetEditDesktop(true)}
              aria-pressed={false}
              aria-label={t('app.editLayout')}
              title={t('app.editLayout')}
              size="sm"
              pill
              className="h-8 w-8"
            >
              <Layout size={16} aria-hidden="true" />
            </IconButton>
          )}

          <span
            aria-hidden="true"
            className="mx-0.5 h-4 w-px"
            style={{ backgroundColor: 'var(--omt-outline-variant)' }}
          />
        </>
      ) : null}

      <Suspense fallback={null}>
        <LazyBgmPlayer compact />
      </Suspense>

      <IconButton
        onClick={toggleZenMode}
        aria-pressed={zenMode}
        aria-label={zenMode ? t('app.exitZenFocus') : t('app.zenFocus')}
        title={zenMode ? t('app.exitZenFocus') : t('app.zenFocus')}
        variant={zenMode ? 'tonal' : 'ghost'}
        size="sm"
        pill
        className="h-8 w-8"
        style={
          zenMode
            ? {
                backgroundColor: 'var(--omt-tertiary-container)',
                color: 'var(--omt-on-tertiary-container)',
              }
            : undefined
        }
      >
        {zenMode ? (
          <Eye size={16} aria-hidden="true" />
        ) : (
          <EyeSlash size={16} aria-hidden="true" />
        )}
      </IconButton>

      <IconButton
        onClick={toggleM3QuickPreview}
        aria-pressed={paradigm === 'material-you-m3'}
        aria-label={paradigm === 'material-you-m3' ? t('app.m3Active') : t('app.tryM3')}
        title={paradigm === 'material-you-m3' ? t('app.m3Active') : t('app.tryM3')}
        variant={paradigm === 'material-you-m3' ? 'tonal' : 'ghost'}
        size="sm"
        pill
        className="h-8 w-8"
      >
        <Sparkle
          size={16}
          weight={paradigm === 'material-you-m3' ? 'fill' : 'regular'}
          aria-hidden="true"
        />
      </IconButton>

      <span
        aria-hidden="true"
        className="mx-0.5 h-4 w-px"
        style={{ backgroundColor: 'var(--omt-outline-variant)' }}
      />

      {onToggleShowcase ? (
        <IconButton
          onClick={onToggleShowcase}
          aria-pressed={showcaseActive}
          aria-label={t('app.showcase')}
          title={t('app.showcase')}
          variant={showcaseActive ? 'tonal' : 'ghost'}
          size="sm"
          pill
          className="h-8 w-8"
        >
          <FrameCorners size={16} aria-hidden="true" />
        </IconButton>
      ) : null}

      <IconButton
        onClick={onOpenWallpaper}
        aria-label={t('wallpaper.centerTitle')}
        title={t('wallpaper.centerTitle')}
        size="sm"
        pill
        className="h-8 w-8"
      >
        <ImageIcon size={16} aria-hidden="true" />
      </IconButton>

      {onToggleStylePicker ? (
        <IconButton
          onClick={onToggleStylePicker}
          aria-pressed={stylePickerActive}
          aria-label={t('app.stylePicker')}
          title={t('app.stylePicker')}
          variant={stylePickerActive ? 'tonal' : 'ghost'}
          size="sm"
          pill
          className="h-8 w-8"
        >
          <PaintBrush
            size={16}
            weight={stylePickerActive ? 'fill' : 'regular'}
            aria-hidden="true"
          />
        </IconButton>
      ) : null}

      <IconButton
        onClick={onOpenShortcuts}
        aria-label={t('app.shortcuts')}
        title={t('app.shortcuts')}
        size="sm"
        pill
        className="h-8 w-8"
      >
        <Keyboard size={16} aria-hidden="true" />
      </IconButton>

      <IconButton
        onClick={onOpenStudio}
        aria-label={t('studio.title')}
        title={t('studio.title')}
        size="sm"
        pill
        className="h-8 w-8"
      >
        <Sliders size={16} weight="bold" aria-hidden="true" />
      </IconButton>
    </nav>
  );
}
