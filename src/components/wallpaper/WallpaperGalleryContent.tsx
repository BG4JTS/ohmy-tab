import {
  ArrowClockwise,
  Check,
  MagnifyingGlass,
  ShieldCheck,
} from '@phosphor-icons/react';
import { lazy, Suspense } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import type {
  BingMarket,
  BingResolution,
  LiveWallpaperId,
  WallpaperConfig,
} from '@/schemas/dotfiles-defaults';
import type { LocalWallpaperMeta } from '@/storage/wallpaper-db';
import { WALLPAPER_PRESETS } from '@/themes/presets';
import { Badge, Button, IconButton, Surface } from '@/ui';
import type { WallpaperItem, WallpaperProviderId } from '@/wallpapers';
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
const BING_MARKETS: BingMarket[] = ['zh-CN', 'en-US', 'ja-JP'];
const BING_RES: BingResolution[] = ['1920', 'UHD'];
const SKELETON_IDS = ['sk-1', 'sk-2', 'sk-3', 'sk-4', 'sk-5', 'sk-6'] as const;

export function isProviderSection(sec: GallerySection): sec is WallpaperProviderId {
  return (
    sec === 'bing' ||
    sec === 'unsplash' ||
    sec === 'wallhaven' ||
    sec === 'nasa-wikimedia' ||
    sec === 'pexels'
  );
}

interface WallpaperGalleryContentProps {
  section: GallerySection;
  isZh: boolean;
  search: string;
  items: WallpaperItem[];
  loading: boolean;
  permissionOrigin?: string;
  wallpaper: WallpaperConfig;
  onSearchChange: (value: string) => void;
  onRefresh: () => void;
  onGrantOrigin: (origin: string) => void;
  onUpdateWallpaper: (patch: Partial<WallpaperConfig>) => void;
  onPreviewOnline: (item: WallpaperItem) => void;
  onApplyOnline: (item: WallpaperItem) => void;
  onSaveOnlineLocal: (item: WallpaperItem) => void;
  onApplyLocal: (meta: LocalWallpaperMeta) => void;
}

export function WallpaperGalleryContent({
  section,
  isZh,
  search,
  items,
  loading,
  permissionOrigin,
  wallpaper,
  onSearchChange,
  onRefresh,
  onGrantOrigin,
  onUpdateWallpaper,
  onPreviewOnline,
  onApplyOnline,
  onSaveOnlineLocal,
  onApplyLocal,
}: WallpaperGalleryContentProps) {
  const { t } = useI18n();

  if (section === 'live') {
    return (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {LIVE_OPTIONS.map((liveId) => {
          const active = wallpaper.source === 'live' && wallpaper.liveId === liveId;
          return (
            <Surface
              key={liveId}
              variant="low"
              rounded="control"
              className="flex items-center justify-between gap-2 p-4"
            >
              <div className="flex flex-col gap-0.5">
                <span className="text-xs font-semibold">
                  {t(`studio.wallpaper.live.${liveId}`)}
                </span>
                <Badge tone="secondary">Canvas / CSS</Badge>
              </div>
              <Button
                size="sm"
                pill
                variant={active ? 'tonal' : 'primary'}
                onClick={() => onUpdateWallpaper({ source: 'live', liveId })}
              >
                {active ? <Check size={12} weight="bold" aria-hidden="true" /> : null}
                {isZh ? '应用' : 'Apply'}
              </Button>
            </Surface>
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
      <div className="flex flex-wrap items-center gap-2">
        {section !== 'bing' ? (
          <div
            className="flex min-w-0 flex-1 items-center gap-2 px-3 py-1.5"
            style={{
              backgroundColor: 'var(--omt-surface)',
              borderRadius: 'var(--omt-radius-pill)',
              border: '1px solid var(--omt-outline-variant)',
            }}
          >
            <MagnifyingGlass
              size={14}
              aria-hidden="true"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={
                isZh ? '搜索关键词（如 nature, minimal）...' : 'Search wallpapers...'
              }
              aria-label={isZh ? '搜索壁纸' : 'Search wallpapers'}
              className="min-w-0 flex-1 bg-transparent text-xs outline-none"
              style={{ color: 'var(--omt-on-surface)' }}
            />
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            {BING_MARKETS.map((mkt) => (
              <Button
                key={mkt}
                size="sm"
                pill
                variant={
                  (wallpaper.bingMarket ?? 'zh-CN') === mkt ? 'tonal' : 'secondary'
                }
                onClick={() => onUpdateWallpaper({ bingMarket: mkt })}
              >
                {mkt}
              </Button>
            ))}
            {BING_RES.map((res) => (
              <Button
                key={res}
                size="sm"
                pill
                variant={
                  (wallpaper.bingResolution ?? '1920') === res ? 'primary' : 'secondary'
                }
                onClick={() => onUpdateWallpaper({ bingResolution: res })}
              >
                {res === 'UHD' ? '4K UHD' : '1080p'}
              </Button>
            ))}
          </div>
        )}

        <IconButton
          size="sm"
          pill
          variant="tonal"
          aria-label={isZh ? '刷新画廊' : 'Refresh gallery'}
          onClick={onRefresh}
        >
          <ArrowClockwise size={14} aria-hidden="true" />
        </IconButton>
      </div>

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
            {isZh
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
