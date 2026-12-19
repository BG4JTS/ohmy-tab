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
import {
  type CSSProperties,
  lazy,
  type ReactNode,
  Suspense,
  useEffect,
  useState,
} from 'react';
import { resolveShortcutBinding } from '@/commands/shortcut-matcher';
import { useI18n } from '@/i18n/use-i18n';
import {
  type CommandId,
  DEFAULT_DOCK_CONFIG,
  type DockItemId,
} from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Button } from '@/ui/Button';
import { IconButton } from '@/ui/IconButton';

const LazyBgmPlayer = lazy(() => import('@/components/BgmPlayer'));

export interface FloatingDockProps {
  editDesktop: boolean;
  showcaseActive?: boolean;
  stylePickerActive?: boolean;
  hasWhatsNew?: boolean;
  onOpenGallery: () => void;
  onSetEditDesktop: (editing: boolean) => void;
  onToggleShowcase?: () => void;
  onToggleStylePicker?: () => void;
  onOpenWallpaper: () => void;
  onOpenShortcuts: () => void;
  onOpenStudio: () => void;
}

const POSITION_CLASS = {
  'bottom-center': 'left-1/2 -translate-x-1/2',
  'bottom-left': 'left-5',
  'bottom-right': 'right-5',
} as const;

export function FloatingDock({
  editDesktop,
  showcaseActive = false,
  stylePickerActive = false,
  hasWhatsNew = false,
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
  const dock = useSettingsStore((s) => s.layout.dock ?? DEFAULT_DOCK_CONFIG);
  const shortcuts = useSettingsStore((s) => s.shortcuts);
  const setParadigm = useSettingsStore((s) => s.setParadigm);
  const toggleZenMode = useSettingsStore((s) => s.toggleZenMode);

  const [revealed, setRevealed] = useState(false);
  const [forceRevealed, setForceRevealed] = useState(false);

  useEffect(() => {
    const onForceReveal = (event: Event) => {
      const detail = (event as CustomEvent<{ active?: boolean } | undefined>).detail;
      setForceRevealed(Boolean(detail?.active));
    };
    window.addEventListener('omt:dock-force-reveal', onForceReveal);
    return () => window.removeEventListener('omt:dock-force-reveal', onForceReveal);
  }, []);

  if (dock.visibility === 'hidden' || dock.items.length === 0) {
    return null;
  }

  const isCompact = dock.density === 'compact';
  const btnCls = isCompact ? 'h-7 w-7' : 'h-8 w-8';
  const sz = isCompact ? 14 : 16;

  const hint = (label: string, cmdId?: CommandId) => {
    const b = cmdId ? resolveShortcutBinding(cmdId, shortcuts) : null;
    return b ? `${label} (${b})` : label;
  };

  const iconBtn = (
    key: DockItemId,
    label: string,
    icon: ReactNode,
    onClick: () => void,
    opts?: {
      cmdId?: CommandId;
      pressed?: boolean;
      style?: CSSProperties;
    },
  ) => (
    <IconButton
      key={key}
      onClick={onClick}
      aria-pressed={opts?.pressed}
      aria-label={label}
      title={hint(label, opts?.cmdId)}
      variant={opts?.pressed ? 'tonal' : 'ghost'}
      size="sm"
      pill
      className={btnCls}
      style={opts?.style}
    >
      {icon}
    </IconButton>
  );

  const renderItem = (id: DockItemId): ReactNode => {
    switch (id) {
      case 'gallery':
        return zenMode
          ? null
          : iconBtn(
              id,
              t('desktop.galleryTitle'),
              <Plus size={sz} weight="bold" aria-hidden="true" />,
              onOpenGallery,
              { cmdId: 'desktop.openGallery' },
            );
      case 'editLayout':
        if (zenMode) return null;
        return editDesktop ? (
          <Button
            key={id}
            onClick={() => onSetEditDesktop(false)}
            aria-pressed
            aria-label={t('desktop.done')}
            title={hint(t('desktop.done'), 'desktop.toggleEdit')}
            variant="primary"
            size="sm"
            pill
            className={
              isCompact ? 'h-7 px-2.5 font-semibold' : 'h-8 px-3 font-semibold'
            }
          >
            <Check size={14} weight="bold" aria-hidden="true" />
            <span>{t('desktop.done')}</span>
          </Button>
        ) : (
          iconBtn(
            id,
            t('app.editLayout'),
            <Layout size={sz} aria-hidden="true" />,
            () => onSetEditDesktop(true),
            { cmdId: 'desktop.toggleEdit', pressed: false },
          )
        );
      case 'bgm':
        return (
          <Suspense key={id} fallback={null}>
            <LazyBgmPlayer compact />
          </Suspense>
        );
      case 'zenMode':
        return iconBtn(
          id,
          zenMode ? t('app.exitZenFocus') : t('app.zenFocus'),
          zenMode ? (
            <Eye size={sz} aria-hidden="true" />
          ) : (
            <EyeSlash size={sz} aria-hidden="true" />
          ),
          toggleZenMode,
          {
            cmdId: 'view.toggleZen',
            pressed: zenMode,
            style: zenMode
              ? {
                  backgroundColor: 'var(--omt-tertiary-container)',
                  color: 'var(--omt-on-tertiary-container)',
                }
              : undefined,
          },
        );
      case 'toggleM3': {
        const isM3 = paradigm === 'material-you-m3';
        return iconBtn(
          id,
          isM3 ? t('app.m3Active') : t('app.tryM3'),
          <Sparkle size={sz} weight={isM3 ? 'fill' : 'regular'} aria-hidden="true" />,
          () => setParadigm(isM3 ? 'zen-bento' : 'material-you-m3'),
          { cmdId: 'theme.toggleM3', pressed: isM3 },
        );
      }
      case 'showcase':
        return onToggleShowcase
          ? iconBtn(
              id,
              t('app.showcase'),
              <FrameCorners size={sz} aria-hidden="true" />,
              onToggleShowcase,
              { cmdId: 'view.toggleShowcase', pressed: showcaseActive },
            )
          : null;
      case 'wallpaper':
        return iconBtn(
          id,
          t('wallpaper.centerTitle'),
          <ImageIcon size={sz} aria-hidden="true" />,
          onOpenWallpaper,
          { cmdId: 'wallpaper.openCenter' },
        );
      case 'stylePicker':
        return onToggleStylePicker
          ? iconBtn(
              id,
              t('app.stylePicker'),
              <PaintBrush
                size={sz}
                weight={stylePickerActive ? 'fill' : 'regular'}
                aria-hidden="true"
              />,
              onToggleStylePicker,
              { cmdId: 'style.togglePicker', pressed: stylePickerActive },
            )
          : null;
      case 'shortcuts':
        return (
          <span key={id} className="relative inline-flex">
            {iconBtn(
              id,
              t('app.help'),
              <Keyboard size={sz} aria-hidden="true" />,
              onOpenShortcuts,
              { cmdId: 'shortcuts.openModal' },
            )}
            {hasWhatsNew ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0.5 right-0.5 h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: 'var(--omt-primary)' }}
              />
            ) : null}
          </span>
        );
      case 'studio':
        return iconBtn(
          id,
          t('studio.title'),
          <Sliders size={sz} weight="bold" aria-hidden="true" />,
          onOpenStudio,
          { cmdId: 'studio.open' },
        );
    }
  };

  const isAutoHide = dock.visibility === 'auto-hide';
  const showDock =
    !isAutoHide || revealed || forceRevealed || editDesktop || stylePickerActive;

  return (
    <aside
      aria-label={t('studio.title')}
      className={`omt-z-dock fixed bottom-0 flex items-end pb-5 pt-4 ${POSITION_CLASS[dock.position]}`}
      onMouseEnter={() => isAutoHide && setRevealed(true)}
      onMouseLeave={() => isAutoHide && setRevealed(false)}
      onFocus={() => isAutoHide && setRevealed(true)}
      onBlur={(e) => {
        if (isAutoHide && !e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setRevealed(false);
        }
      }}
    >
      <nav
        data-omt-part="dock"
        data-dock-visibility={dock.visibility}
        aria-label={t('studio.title')}
        className={`omt-floating-dock flex items-center gap-1 transition-transform transition-opacity duration-200 ${
          isCompact ? 'px-1.5 py-1' : 'px-2 py-1.5'
        } ${showDock ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'}`}
      >
        {dock.items.map(renderItem)}
      </nav>
    </aside>
  );
}
