import {
  ArrowClockwise,
  CalendarBlank,
  MagnifyingGlass,
  Palette,
  Shuffle,
} from '@phosphor-icons/react';
import { useI18n } from '@/i18n/use-i18n';
import type {
  BingMarket,
  BingResolution,
  WallpaperConfig,
} from '@/schemas/dotfiles-defaults';
import { Button, IconButton } from '@/ui';
import type {
  BingQueryMode,
  WallpaperAspectRatioFilter,
  WallpaperProviderId,
} from '@/wallpapers';

const BING_MARKETS: BingMarket[] = ['zh-CN', 'en-US', 'ja-JP'];
const BING_RES: BingResolution[] = ['1920', 'UHD'];
const GALLERY_TAGS = ['nature', 'minimal', 'architecture', 'space', 'dark'] as const;
const ASPECT_RATIOS: readonly WallpaperAspectRatioFilter[] = [
  'all',
  '16:9',
  '21:9',
  '4:3',
  'portrait',
];

interface WallpaperGalleryFiltersProps {
  section: WallpaperProviderId;
  search: string;
  selectedTag: string | null;
  aspectRatio: WallpaperAspectRatioFilter;
  harmonyOnly: boolean;
  bingMode: BingQueryMode;
  bingDate: string;
  customSourceUrl: string;
  wallpaper: WallpaperConfig;
  onSearchChange: (value: string) => void;
  onTagChange: (tag: string | null) => void;
  onAspectRatioChange: (ratio: WallpaperAspectRatioFilter) => void;
  onHarmonyToggle: () => void;
  onBingModeChange: (mode: BingQueryMode) => void;
  onBingDateChange: (date: string) => void;
  onCustomSourceUrlChange: (url: string) => void;
  onUpdateWallpaper: (patch: Partial<WallpaperConfig>) => void;
  onRefresh: () => void;
}

export function WallpaperGalleryFilters({
  section,
  search,
  selectedTag,
  aspectRatio,
  harmonyOnly,
  bingMode,
  bingDate,
  customSourceUrl,
  wallpaper,
  onSearchChange,
  onTagChange,
  onAspectRatioChange,
  onHarmonyToggle,
  onBingModeChange,
  onBingDateChange,
  onCustomSourceUrlChange,
  onUpdateWallpaper,
  onRefresh,
}: WallpaperGalleryFiltersProps) {
  const { t } = useI18n('wallpaper');

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        {section === 'bing' ? (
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
            <input
              type="date"
              value={bingDate}
              aria-label={t('wallpaper.bing.datePicker')}
              onChange={(e) => {
                onBingDateChange(e.target.value);
                onBingModeChange(e.target.value ? 'date' : 'recent');
              }}
              className="h-7 px-2 text-[11px] outline-none"
              style={{
                backgroundColor: 'var(--omt-surface)',
                color: 'var(--omt-on-surface)',
                borderRadius: 'var(--omt-radius-pill)',
                border: '1px solid var(--omt-outline-variant)',
              }}
            />
            <Button
              size="sm"
              pill
              variant={bingMode === 'on-this-day' ? 'primary' : 'secondary'}
              onClick={() =>
                onBingModeChange(bingMode === 'on-this-day' ? 'recent' : 'on-this-day')
              }
            >
              <CalendarBlank size={12} aria-hidden="true" />
              <span>{t('wallpaper.bing.onThisDay')}</span>
            </Button>
            <Button
              size="sm"
              pill
              variant={bingMode === 'random' ? 'primary' : 'secondary'}
              onClick={() => {
                onBingModeChange('random');
                onRefresh();
              }}
            >
              <Shuffle size={12} aria-hidden="true" />
              <span>{t('wallpaper.bing.randomBox')}</span>
            </Button>
          </div>
        ) : section === 'custom-json' ? (
          <div
            className="flex min-w-0 flex-1 items-center gap-2 px-3 py-1.5"
            style={{
              backgroundColor: 'var(--omt-surface)',
              borderRadius: 'var(--omt-radius-pill)',
              border: '1px solid var(--omt-outline-variant)',
            }}
          >
            <input
              type="url"
              value={customSourceUrl}
              onChange={(e) => onCustomSourceUrlChange(e.target.value)}
              placeholder={t('wallpaper.customJson.placeholder')}
              aria-label={t('wallpaper.customJson.label')}
              className="min-w-0 flex-1 bg-transparent text-xs outline-none"
              style={{ color: 'var(--omt-on-surface)' }}
            />
          </div>
        ) : (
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
              placeholder={t('wallpaper.gallery.searchPlaceholder')}
              aria-label={t('wallpaper.gallery.searchLabel')}
              className="min-w-0 flex-1 bg-transparent text-xs outline-none"
              style={{ color: 'var(--omt-on-surface)' }}
            />
          </div>
        )}

        <Button
          size="sm"
          pill
          variant={harmonyOnly ? 'primary' : 'secondary'}
          aria-pressed={harmonyOnly}
          onClick={onHarmonyToggle}
        >
          <Palette size={12} aria-hidden="true" />
          <span>{t('wallpaper.gallery.m3Harmony')}</span>
        </Button>

        <IconButton
          size="sm"
          pill
          variant="tonal"
          aria-label={t('wallpaper.gallery.refresh')}
          onClick={onRefresh}
        >
          <ArrowClockwise size={14} aria-hidden="true" />
        </IconButton>
      </div>

      {section !== 'bing' ? (
        <div className="flex flex-wrap items-center gap-1.5">
          {GALLERY_TAGS.map((tag) => {
            const active = selectedTag === tag;
            return (
              <Button
                key={tag}
                size="sm"
                pill
                variant={active ? 'tonal' : 'ghost'}
                aria-pressed={active}
                onClick={() => onTagChange(active ? null : tag)}
                className="h-6 px-2.5 text-[11px]"
              >
                #{tag}
              </Button>
            );
          })}
          <span
            aria-hidden="true"
            className="mx-1 h-3 w-px"
            style={{ backgroundColor: 'var(--omt-outline-variant)' }}
          />
          {ASPECT_RATIOS.map((ratio) => (
            <Button
              key={ratio}
              size="sm"
              pill
              variant={aspectRatio === ratio ? 'tonal' : 'ghost'}
              aria-pressed={aspectRatio === ratio}
              onClick={() => onAspectRatioChange(ratio)}
              className="h-6 px-2 text-[11px]"
            >
              {ratio === 'all' ? t('wallpaper.gallery.ratioAll') : ratio}
            </Button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
