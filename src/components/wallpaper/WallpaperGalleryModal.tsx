import { Image as ImageIcon, Moon, Sparkle, Sun, X } from '@phosphor-icons/react';
import { useCallback, useEffect, useId, useState } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import type { BingMarket, BingResolution } from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';
import type { ResolvedColorMode } from '@/themes/types';
import { Dialog, IconButton, Surface } from '@/ui';
import { requestOptionalOriginPermission } from '@/utils/browser-permissions';
import {
  type BingQueryMode,
  clearBingGalleryCache,
  fetchWallpapersByProvider,
  loadWallpaperApiKeys,
  type WallpaperApiKeys,
  type WallpaperAspectRatioFilter,
  type WallpaperItem,
  type WallpaperProviderId,
} from '@/wallpapers';
import { useWallpaperActions } from './use-wallpaper-actions';
import { WallpaperApiKeysPopover } from './WallpaperApiKeysPopover';
import {
  type GallerySection,
  isProviderSection,
  WallpaperGalleryContent,
} from './WallpaperGalleryContent';

interface WallpaperGalleryModalProps {
  onClose: () => void;
  initialSection?: GallerySection;
  targetMode?: ResolvedColorMode;
}

export default function WallpaperGalleryModal({
  onClose,
  initialSection = 'bing',
  targetMode,
}: WallpaperGalleryModalProps) {
  const { t, resolvedLocale } = useI18n('wallpaper');
  const isZh = resolvedLocale === 'zh-CN';
  const titleId = useId();

  const wallpaper = useSettingsStore((s) => s.wallpaper);
  const seedColor = useSettingsStore((s) => s.theme.seedColor);

  const [section, setSection] = useState<GallerySection>(initialSection);
  const [search, setSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [aspectRatio, setAspectRatio] = useState<WallpaperAspectRatioFilter>('all');
  const [harmonyOnly, setHarmonyOnly] = useState(false);
  const [bingMode, setBingMode] = useState<BingQueryMode>('recent');
  const [bingDate, setBingDate] = useState(wallpaper.bingDate ?? '');
  const [customSourceUrl, setCustomSourceUrl] = useState('');
  const [items, setItems] = useState<WallpaperItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [permissionOrigin, setPermissionOrigin] = useState<string | undefined>();
  const [apiKeys, setApiKeys] = useState<WallpaperApiKeys>({});
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const actions = useWallpaperActions(onClose, setStatusBanner, targetMode);

  useEffect(() => {
    void loadWallpaperApiKeys().then(setApiKeys);
  }, []);

  const loadProvider = useCallback(
    async (
      provider: WallpaperProviderId,
      q: string,
      keys: WallpaperApiKeys,
      bingMarket: BingMarket,
      bingResolution: BingResolution,
    ) => {
      setLoading(true);
      setPermissionOrigin(undefined);
      try {
        const res = await fetchWallpapersByProvider(
          provider,
          {
            query: q,
            tags: selectedTag ? [selectedTag] : undefined,
            aspectRatio,
            harmonySeedHex: harmonyOnly ? seedColor : undefined,
            bingMarket,
            bingResolution,
            bingMode,
            bingDate: bingDate || undefined,
            customSourceUrl: customSourceUrl || undefined,
            imageProxyBaseUrl: wallpaper.imageProxyBaseUrl || undefined,
            registryMirrorUrl: wallpaper.registryMirrorUrl || undefined,
          },
          keys,
        );
        setItems(res.items);
        setPermissionOrigin(res.requiresPermissionOrigin);
      } finally {
        setLoading(false);
      }
    },
    [
      selectedTag,
      aspectRatio,
      harmonyOnly,
      seedColor,
      bingMode,
      bingDate,
      customSourceUrl,
      wallpaper.imageProxyBaseUrl,
      wallpaper.registryMirrorUrl,
    ],
  );

  useEffect(() => {
    if (!isProviderSection(section)) return;
    void loadProvider(
      section,
      search,
      apiKeys,
      wallpaper.bingMarket ?? 'zh-CN',
      wallpaper.bingResolution ?? '1920',
    );
  }, [
    section,
    apiKeys,
    wallpaper.bingMarket,
    wallpaper.bingResolution,
    loadProvider,
    search,
  ]);

  const sections: Array<{ id: GallerySection; label: string }> = [
    { id: 'bing', label: isZh ? 'Bing 8日精选' : 'Bing 8-Day' },
    { id: 'unsplash', label: 'Unsplash' },
    { id: 'wallhaven', label: 'Wallhaven 4K' },
    { id: 'nasa-wikimedia', label: isZh ? 'NASA / 维基' : 'NASA & Wiki' },
    { id: 'pexels', label: 'Pexels' },
    { id: 'custom-json', label: isZh ? '自定义 JSON 源' : 'Custom JSON' },
    { id: 'live', label: isZh ? '内置动态引擎' : 'Live Motion' },
    { id: 'preset', label: isZh ? '艺术预设' : 'Art Presets' },
    { id: 'local', label: isZh ? '本地库与动态包' : 'Local & Packs' },
  ];

  return (
    <Dialog
      open
      onClose={onClose}
      ariaLabelledBy={titleId}
      maxWidthClassName="max-w-5xl"
      className="h-[min(88dvh,740px)]"
    >
      <header
        className="flex shrink-0 flex-wrap items-center justify-between gap-3 px-5 py-4 sm:px-6"
        style={{ borderBottom: '1px solid var(--omt-outline-variant)' }}
      >
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center"
            style={{
              backgroundColor: 'var(--omt-primary-container)',
              color: 'var(--omt-on-primary-container)',
              borderRadius: 'var(--omt-radius-control)',
            }}
          >
            <ImageIcon size={18} weight="duotone" />
          </span>
          <div className="flex flex-col">
            <h2 id={titleId} className="text-base font-semibold tracking-tight">
              {t('wallpaper.centerTitle')}
            </h2>
            <span
              className="text-[11px]"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {isZh
                ? '点击缩略图实时全屏桌面预览 · 支持全源与动态壁纸 M3 自动取色'
                : 'Click any card for Live Desktop Preview · All-source & Live M3 extraction'}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <WallpaperApiKeysPopover isZh={isZh} onSaved={setApiKeys} />
          <IconButton
            onClick={onClose}
            aria-label={isZh ? '关闭壁纸中心' : 'Close Wallpaper Center'}
            size="sm"
            pill
          >
            <X size={16} weight="bold" aria-hidden="true" />
          </IconButton>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <aside
          aria-label={isZh ? '壁纸来源分类' : 'Wallpaper sources'}
          className="flex shrink-0 gap-1 overflow-x-auto p-3 md:w-48 md:flex-col md:overflow-y-auto"
          style={{
            borderBottom: '1px solid var(--omt-outline-variant)',
            backgroundColor: 'var(--omt-surface-low)',
          }}
        >
          {sections.map((sec) => {
            const active = section === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSection(sec.id)}
                className={`omt-btn shrink-0 justify-start px-3 py-2 text-xs font-medium md:w-full ${
                  active ? 'omt-btn-tonal font-semibold' : 'omt-btn-ghost'
                }`}
              >
                <span className="truncate">{sec.label}</span>
              </button>
            );
          })}
        </aside>

        <div className="omt-scroll flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 sm:p-5">
          {targetMode ? (
            <Surface
              variant="low"
              rounded="control"
              className="flex items-center gap-2 px-3 py-2 text-xs font-medium"
              style={{ border: '1px solid var(--omt-primary)' }}
            >
              {targetMode === 'light' ? (
                <Sun
                  size={14}
                  weight="duotone"
                  aria-hidden="true"
                  style={{ color: 'var(--omt-primary)' }}
                />
              ) : (
                <Moon
                  size={14}
                  weight="duotone"
                  aria-hidden="true"
                  style={{ color: 'var(--omt-primary)' }}
                />
              )}
              <span>
                {targetMode === 'light'
                  ? t('wallpaper.gallery.targetModeBanner.light')
                  : t('wallpaper.gallery.targetModeBanner.dark')}
              </span>
            </Surface>
          ) : null}

          {statusBanner ? (
            <Surface
              variant="low"
              rounded="control"
              className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
            >
              <span className="flex items-center gap-1.5 font-medium">
                <Sparkle
                  size={14}
                  weight="fill"
                  aria-hidden="true"
                  style={{ color: 'var(--omt-primary)' }}
                />
                {statusBanner}
              </span>
              <IconButton
                size="sm"
                pill
                variant="ghost"
                aria-label="Dismiss"
                onClick={() => setStatusBanner(null)}
              >
                <X size={12} weight="bold" aria-hidden="true" />
              </IconButton>
            </Surface>
          ) : null}

          <WallpaperGalleryContent
            section={section}
            isZh={isZh}
            search={search}
            selectedTag={selectedTag}
            aspectRatio={aspectRatio}
            harmonyOnly={harmonyOnly}
            bingMode={bingMode}
            bingDate={bingDate}
            customSourceUrl={customSourceUrl}
            items={items}
            loading={loading}
            permissionOrigin={permissionOrigin}
            wallpaper={wallpaper}
            onSearchChange={setSearch}
            onTagChange={setSelectedTag}
            onAspectRatioChange={setAspectRatio}
            onHarmonyToggle={() => setHarmonyOnly((prev) => !prev)}
            onBingModeChange={setBingMode}
            onBingDateChange={setBingDate}
            onCustomSourceUrlChange={setCustomSourceUrl}
            onRefresh={() => {
              if (isProviderSection(section)) {
                void loadProvider(
                  section,
                  search,
                  apiKeys,
                  wallpaper.bingMarket ?? 'zh-CN',
                  wallpaper.bingResolution ?? '1920',
                );
              }
            }}
            onGrantOrigin={(origin) => {
              void requestOptionalOriginPermission(origin).then((granted) => {
                if (granted && isProviderSection(section)) {
                  if (section === 'bing') {
                    clearBingGalleryCache();
                  }
                  void loadProvider(
                    section,
                    search,
                    apiKeys,
                    wallpaper.bingMarket ?? 'zh-CN',
                    wallpaper.bingResolution ?? '1920',
                  );
                }
              });
            }}
            onUpdateWallpaper={actions.commitWallpaperPatch}
            onPreviewOnline={actions.handlePreviewOnline}
            onApplyOnline={(selected) => void actions.applyOnlineItem(selected)}
            onSaveOnlineLocal={(selected) =>
              void actions.saveOnlineItemToLocal(selected)
            }
            onPreviewLive={actions.handlePreviewLive}
            onApplyLive={(liveId) => actions.applyLiveEngine(liveId)}
            onApplyLocal={(meta) => void actions.handleApplyLocal(meta)}
          />
        </div>
      </div>
    </Dialog>
  );
}
