import {
  ChatCircleText,
  Copy,
  Image as ImageIcon,
  Layout,
  PaintBrush,
  Sliders,
  Sparkle,
  Terminal,
  X,
} from '@phosphor-icons/react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { AppearanceTab } from '@/components/studio/AppearanceTab';
import { useI18n } from '@/i18n/use-i18n';
import { useSettingsStore } from '@/stores/use-settings-store';
import type { ResolvedColorMode } from '@/themes/types';
import { Drawer, IconButton } from '@/ui';

const LazyCustomizeTab = lazy(() => import('@/components/studio/CustomizeTab'));
const LazyWallpaperTab = lazy(() =>
  import('@/components/studio/WallpaperTab').then((m) => ({
    default: m.WallpaperTab,
  })),
);
const LazyLayoutTab = lazy(() =>
  import('@/components/studio/LayoutTab').then((m) => ({
    default: m.LayoutTab,
  })),
);
const LazyDotfilesTab = lazy(() =>
  import('@/components/studio/DotfilesTab').then((m) => ({
    default: m.DotfilesTab,
  })),
);
const LazyDeveloperOptionsTab = lazy(
  () => import('@/components/studio/DeveloperOptionsTab'),
);

interface ThemeStudioDrawerProps {
  onClose: () => void;
  onOpenStore?: () => void;
  onOpenWallpaperCenter?: (targetMode?: ResolvedColorMode) => void;
}

type StudioTab =
  | 'appearance'
  | 'customize'
  | 'wallpaper'
  | 'layout'
  | 'dotfiles'
  | 'developer';

export default function ThemeStudioDrawer({
  onClose,
  onOpenStore,
  onOpenWallpaperCenter,
}: ThemeStudioDrawerProps) {
  const { t } = useI18n('studio');
  const developerEnabled = useSettingsStore((s) => s.developer.enabled);
  const [tab, setTab] = useState<StudioTab>('appearance');

  useEffect(() => {
    if (!developerEnabled && tab === 'developer') {
      setTab('dotfiles');
    }
  }, [developerEnabled, tab]);

  const tabs: Array<{ id: StudioTab; label: string; icon: typeof Sparkle }> = [
    { id: 'appearance', label: t('studio.tab.appearance'), icon: Sparkle },
    { id: 'customize', label: t('studio.tab.customize'), icon: PaintBrush },
    { id: 'wallpaper', label: t('studio.tab.wallpaper'), icon: ImageIcon },
    { id: 'layout', label: t('studio.tab.layout'), icon: Layout },
    { id: 'dotfiles', label: t('studio.tab.dotfiles'), icon: Copy },
    ...(developerEnabled
      ? [{ id: 'developer' as const, label: t('studio.tab.developer'), icon: Terminal }]
      : []),
  ];

  const handleOpenSandboxDrawer = () => {
    window.dispatchEvent(new CustomEvent('omt:open-dev-sandbox'));
  };

  return (
    <Drawer
      open
      onClose={onClose}
      side="right"
      ariaLabel={t('studio.title')}
      className="gap-5 p-6"
    >
      <header className="flex shrink-0 items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Sliders
            size={20}
            weight="duotone"
            aria-hidden="true"
            style={{ color: 'var(--omt-primary)' }}
          />
          <h2 className="text-lg font-semibold tracking-tight">{t('studio.title')}</h2>
        </div>

        <div className="flex items-center gap-1">
          <IconButton
            onClick={() =>
              window.dispatchEvent(
                new CustomEvent('omt:open-help', { detail: { tab: 'feedback' } }),
              )
            }
            aria-label={t('studio.feedback')}
            title={t('studio.feedback')}
            size="sm"
            pill
          >
            <ChatCircleText size={17} aria-hidden="true" />
          </IconButton>
          <IconButton onClick={onClose} aria-label={t('studio.close')} size="sm" pill>
            <X size={18} weight="bold" aria-hidden="true" />
          </IconButton>
        </div>
      </header>

      <nav
        aria-label="Studio sections"
        className={`grid shrink-0 gap-1.5 ${
          developerEnabled ? 'grid-cols-3' : 'grid-cols-5'
        }`}
      >
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-pressed={active}
              className={`omt-btn omt-m3-morph flex-col gap-1 px-1.5 py-2 text-[11px] font-semibold ${
                active ? 'omt-btn-tonal' : 'omt-btn-secondary'
              }`}
            >
              <Icon size={16} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
              <span className="max-w-full truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="omt-scroll min-h-0 flex-1 overflow-y-auto pr-0.5">
        {tab === 'appearance' ? <AppearanceTab /> : null}
        {tab === 'customize' ? (
          <Suspense fallback={null}>
            <LazyCustomizeTab />
          </Suspense>
        ) : null}
        {tab === 'wallpaper' ? (
          <Suspense fallback={null}>
            <LazyWallpaperTab onOpenWallpaperCenter={onOpenWallpaperCenter} />
          </Suspense>
        ) : null}
        {tab === 'layout' ? (
          <Suspense fallback={null}>
            <LazyLayoutTab onOpenStore={onOpenStore} />
          </Suspense>
        ) : null}
        {tab === 'dotfiles' ? (
          <Suspense fallback={null}>
            <LazyDotfilesTab />
          </Suspense>
        ) : null}
        {tab === 'developer' && developerEnabled ? (
          <Suspense fallback={null}>
            <LazyDeveloperOptionsTab onOpenSandboxDrawer={handleOpenSandboxDrawer} />
          </Suspense>
        ) : null}
      </div>
    </Drawer>
  );
}
