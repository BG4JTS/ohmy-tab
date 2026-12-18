import {
  Copy,
  Image as ImageIcon,
  Layout,
  Sliders,
  Sparkle,
  X,
} from '@phosphor-icons/react';
import { useState } from 'react';
import { AppearanceTab } from '@/components/studio/AppearanceTab';
import { DotfilesTab } from '@/components/studio/DotfilesTab';
import { LayoutTab } from '@/components/studio/LayoutTab';
import { WallpaperTab } from '@/components/studio/WallpaperTab';
import { useI18n } from '@/i18n/use-i18n';
import { Drawer, IconButton } from '@/ui';

interface ThemeStudioDrawerProps {
  onClose: () => void;
  onOpenStore?: () => void;
  onOpenWallpaperCenter?: () => void;
}

type StudioTab = 'appearance' | 'wallpaper' | 'layout' | 'dotfiles';

export default function ThemeStudioDrawer({
  onClose,
  onOpenStore,
  onOpenWallpaperCenter,
}: ThemeStudioDrawerProps) {
  const { t } = useI18n('studio');
  const [tab, setTab] = useState<StudioTab>('appearance');

  const tabs: Array<{ id: StudioTab; label: string; icon: typeof Sparkle }> = [
    { id: 'appearance', label: t('studio.tab.appearance'), icon: Sparkle },
    { id: 'wallpaper', label: t('studio.tab.wallpaper'), icon: ImageIcon },
    { id: 'layout', label: t('studio.tab.layout'), icon: Layout },
    { id: 'dotfiles', label: t('studio.tab.dotfiles'), icon: Copy },
  ];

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

        <IconButton onClick={onClose} aria-label={t('studio.close')} size="sm" pill>
          <X size={18} weight="bold" aria-hidden="true" />
        </IconButton>
      </header>

      <nav aria-label="Studio sections" className="grid shrink-0 grid-cols-4 gap-1.5">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-pressed={active}
              className={`omt-btn omt-m3-morph flex-col gap-1 px-2 py-2 text-xs font-semibold ${
                active ? 'omt-btn-tonal' : 'omt-btn-secondary'
              }`}
            >
              <Icon size={16} weight={active ? 'fill' : 'regular'} aria-hidden="true" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="omt-scroll min-h-0 flex-1 overflow-y-auto pr-0.5">
        {tab === 'appearance' ? <AppearanceTab /> : null}
        {tab === 'wallpaper' ? (
          <WallpaperTab onOpenWallpaperCenter={onOpenWallpaperCenter} />
        ) : null}
        {tab === 'layout' ? <LayoutTab onOpenStore={onOpenStore} /> : null}
        {tab === 'dotfiles' ? <DotfilesTab /> : null}
      </div>
    </Drawer>
  );
}
