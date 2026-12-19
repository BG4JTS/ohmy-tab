import { Check, Eye, ShieldCheck } from '@phosphor-icons/react';
import { lazy, Suspense } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import type { LiveWallpaperId, WallpaperConfig } from '@/schemas/dotfiles-defaults';
import type { LocalWallpaperMeta } from '@/storage/wallpaper-db';
import {
  getLiveWallpaperPreviewCss,
  LIVE_WALLPAPER_SEEDS,
} from '@/themes/live-wallpapers';
import { WALLPAPER_PRESETS } from '@/themes/presets';
import { Badge, Button, IconButton, Surface } from '@/ui';
import type {
  BingQueryMode,
  WallpaperAspectRatioFilter,
  WallpaperItem,
  WallpaperProviderId,
} from '@/wallpapers';
import { WallpaperGalleryFilters } from './WallpaperGalleryFilters';
import { WallpaperGridCard } from './WallpaperGridCard';
import { WallpaperLocalSection } from './WallpaperLocalSection';

const LazyLocalPackImportPanel = lazy(() => import('./LocalPackImportPanel'));

export type GallerySection = WallpaperProviderId | 'live' | 'preset' | 'local';

const LIVE_OPTIONS: LiveWallpaperId[] = [
  'aurora',
  'starfield',
  'rain',
  'waves',
  'constellation',
  'mesh-flow',
  'matrix',
];
const SKELETON_IDS = ['sk-1', 'sk-2', 'sk-3', 'sk-4', 'sk-5', 'sk-6'] as const;

export function isProviderSection(sec: GallerySection): sec is WallpaperProviderId {
  return (
    sec === 'bing' ||
    sec === 'unsplash' ||
    sec === 'wallhaven' ||
    sec === 'nasa-wikimedia' ||
    sec === 'pexels' ||
    sec === 'custom-json'
  );
}

interface WallpaperGalleryContentProps {
  section: GallerySection;
  isZh: boolean;
  search: string;
  selectedTag: string | null;
  aspectRatio: WallpaperAspectRatioFilter;
  harmonyOnly: boolean;
  bingMode: BingQueryMode;
  bingDate: string;
  customSourceUrl: string;
  items: WallpaperItem[];
  loading: boolean;
  permissionOrigin?: string;
  wallpaper: WallpaperConfig;
  onSearchChange: (value: string) => void;
  onTagChange: (tag: string | null) => void;
  onAspectRatioChange: (ratio: WallpaperAspectRatioFilter) => void;
  onHarmonyToggle: () => void;
  onBingModeChange: (mode: BingQueryMode) => void;
  onBingDateChange: (date: string) => void;
  onCustomSourceUrlChange: (url: string) => void;
  onRefresh: () => void;
  onGrantOrigin: (origin: string) => void;
  onUpdateWallpaper: (patch: Partial<WallpaperConfig>) => void;
  onPreviewOnline: (item: WallpaperItem) => void;
  onApplyOnline: (item: WallpaperItem) => void;
  onSaveOnlineLocal: (item: WallpaperItem) => void;
  onPreviewLive: (liveId: LiveWallpaperId) => void;
  onApplyLive: (liveId: LiveWallpaperId) => void;
  onApplyLocal: (meta: LocalWallpaperMeta) => void;
}

export function WallpaperGalleryContent({
  section,
  isZh,
  search,
  selectedTag,
  aspectRatio,
  harmonyOnly,
  bingMode,
  bingDate,
  customSourceUrl,
  items,
  loading,
  permissionOrigin,
  wallpaper,
  onSearchChange,
  onTagChange,
  onAspectRatioChange,
  onHarmonyToggle,
  onBingModeChange,
  onBingDateChange,
  onCustomSourceUrlChange,
  onRefresh,
  onGrantOrigin,
  onUpdateWallpaper,
  onPreviewOnline,
  onApplyOnline,
  onSaveOnlineLocal,
  onPreviewLive,
  onApplyLive,
  onApplyLocal,
}: WallpaperGalleryContentProps) {
  const { t } = useI18n('wallpaper');

  if (section === 'live') {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {LIVE_OPTIONS.map((liveId) => {
          const active = wallpaper.source === 'live' && wallpaper.liveId === liveId;
          const label = t(`studio.wallpaper.live.${liveId}`);
          const seed = LIVE_WALLPAPER_SEEDS[liveId];
          return (
            <article
              key={liveId}
              className="flex flex-col overflow-hidden"
              style={{
                backgroundColor: 'var(--omt-surface-low)',
                borderRadius: 'var(--omt-radius-control)',
                border: active
                  ? '2px solid var(--omt-primary)'
                  : '1px solid var(--omt-outline-variant)',
              }}
            >
              <div
                className="relative aspect-[16/10] w-full overflow-hidden"
                style={{
                  backgroundImage: getLiveWallpaperPreviewCss(liveId, false),
                }}
              >
                <button
                  type="button"
                  onClick={() => onPreviewLive(liveId)}
                  aria-label={
                    isZh ? `全屏预览 ${label}` : `Preview ${label} on desktop`
                  }
                  className="omt-focus-ring block h-full w-full cursor-pointer"
                />
                <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-1">
                  <Badge tone="secondary">M3 {seed}</Badge>
                </div>
                {active ? (
                  <div className="pointer-events-none absolute top-2 right-2">
                    <Badge tone="primary">
                      <Check size={10} weight="bold" aria-hidden="true" />
                      {isZh ? '使用中' : 'Active'}
                    </Badge>
                  </div>
                ) : null}
              </div>

              <div className="flex items-center justify-between gap-2 p-2.5">
                <span className="truncate text-xs font-semibold">{label}</span>
                <div className="flex shrink-0 items-center gap-1">
                  <IconButton
                    size="sm"
                    pill
                    variant="ghost"
                    aria-label={isZh ? `预览 ${label}` : `Preview ${label}`}
                    onClick={() => onPreviewLive(liveId)}
                  >
                    <Eye size={14} aria-hidden="true" />
                  </IconButton>
                  <Button
                    size="sm"
                    pill
                    variant={active ? 'tonal' : 'primary'}
                    onClick={() => onApplyLive(liveId)}
                  >
                    {isZh ? '应用' : 'Apply'}
                  </Button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  if (section === 'preset') {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {WALLPAPER_PRESETS.map((preset) => {
          const active =
            wallpaper.source === 'preset' && wallpaper.presetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() =>
                onUpdateWallpaper({ source: 'preset', presetId: preset.id })
              }
              className="omt-focus-ring flex aspect-[16/10] cursor-pointer items-end justify-between p-3 text-left text-xs font-semibold text-white transition-transform hover:scale-[1.01]"
              style={{
                backgroundImage: preset.darkCss,
                borderRadius: 'var(--omt-radius-control)',
                outline: active ? '2px solid var(--omt-primary)' : undefined,
              }}
            >
              <span>{preset.label}</span>
              {active ? (
                <Badge tone="primary">{isZh ? '使用中' : 'Active'}</Badge>
              ) : null}
            </button>
          );
        })}
      </div>
    );
  }

  if (section === 'local') {
    return (
      <WallpaperLocalSection
        isZh={isZh}
        onApplyLocal={onApplyLocal}
        packImportSlot={
          <Suspense fallback={null}>
            <LazyLocalPackImportPanel isZh={isZh} onPackApplied={onApplyLocal} />
          </Suspense>
        }
      />
    );
  }

  return (
    <>
      <WallpaperGalleryFilters
        section={section}
        search={search}
        selectedTag={selectedTag}
        aspectRatio={aspectRatio}
        harmonyOnly={harmonyOnly}
        bingMode={bingMode}
        bingDate={bingDate}
        customSourceUrl={customSourceUrl}
        wallpaper={wallpaper}
        onSearchChange={onSearchChange}
        onTagChange={onTagChange}
        onAspectRatioChange={onAspectRatioChange}
        onHarmonyToggle={onHarmonyToggle}
        onBingModeChange={onBingModeChange}
        onBingDateChange={onBingDateChange}
        onCustomSourceUrlChange={onCustomSourceUrlChange}
        onUpdateWallpaper={onUpdateWallpaper}
        onRefresh={onRefresh}
      />

      {permissionOrigin ? (
        <Surface
          variant="low"
          rounded="control"
          className="flex flex-wrap items-center justify-between gap-2 p-3 text-xs"
        >
          <span className="flex items-center gap-2">
            <ShieldCheck
              size={16}
              weight="duotone"
              aria-hidden="true"
              style={{ color: 'var(--omt-primary)' }}
            />
            {section === 'bing'
              ? isZh
                ? '当前使用备用镜像源。按需授权 Bing 官方域权限即可直连官方 8 日 4K 每日图。'
                : 'Using fallback mirror. Grant optional Bing origin access for direct official 8-day 4K feed.'
              : isZh
                ? '当前展示精选榜。按需授权 Wallhaven 域权限即可解锁全站实时 4K 搜索。'
                : 'Showing curated list. Grant optional Wallhaven origin access for live 4K search.'}
          </span>
          <Button
            size="sm"
            pill
            variant="tonal"
            onClick={() => onGrantOrigin(permissionOrigin)}
          >
            {isZh ? '按需授权' : 'Grant Access'}
          </Button>
        </Surface>
      ) : null}

      {loading ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {SKELETON_IDS.map((skId) => (
            <div
              key={skId}
              className="aspect-[16/10] animate-pulse"
              style={{
                backgroundColor: 'var(--omt-surface-high)',
                borderRadius: 'var(--omt-radius-control)',
              }}
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => (
            <WallpaperGridCard
              key={item.id}
              item={item}
              isZh={isZh}
              isActive={
                (wallpaper.source === 'online' &&
                  wallpaper.customUrl === item.fullUrl) ||
                (wallpaper.source === 'bing' &&
                  item.provider === 'bing' &&
                  wallpaper.bingIndex === item.bingIndex)
              }
              onPreview={onPreviewOnline}
              onApply={onApplyOnline}
              onSaveLocal={onSaveOnlineLocal}
            />
          ))}
        </div>
      )}
    </>
  );
}
