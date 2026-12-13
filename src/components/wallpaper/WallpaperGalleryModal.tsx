import { Image as ImageIcon, Sparkle, X } from '@phosphor-icons/react';
import { useCallback, useEffect, useId, useState } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import type { BingMarket, BingResolution } from '@/schemas/dotfiles-defaults';
import {
  type LocalWallpaperMeta,
  loadLibraryWallpaperBlob,
  saveLibraryWallpaper,
} from '@/storage/wallpaper-db';
import { useSettingsStore } from '@/stores/use-settings-store';
import { useWallpaperPreviewStore } from '@/stores/use-wallpaper-preview-store';
import { Dialog, IconButton, Surface } from '@/ui';
import { requestOptionalOriginPermission } from '@/utils/browser-permissions';
import {
  fetchWallpapersByProvider,
  loadWallpaperApiKeys,
  type WallpaperApiKeys,
  type WallpaperItem,
  type WallpaperProviderId,
} from '@/wallpapers';
import { WallpaperApiKeysPopover } from './WallpaperApiKeysPopover';
import {
  type GallerySection,
  isProviderSection,
  WallpaperGalleryContent,
} from './WallpaperGalleryContent';

interface WallpaperGalleryModalProps {
  onClose: () => void;
  initialSection?: GallerySection;
}

export default function WallpaperGalleryModal({
  onClose,
  initialSection = 'bing',
}: WallpaperGalleryModalProps) {
  const { t, resolvedLocale } = useI18n();
  const isZh = resolvedLocale === 'zh-CN';
  const titleId = useId();

  const wallpaper = useSettingsStore((s) => s.wallpaper);
  const updateWallpaper = useSettingsStore((s) => s.updateWallpaper);
  const setSeedColor = useSettingsStore((s) => s.setSeedColor);
  const setParadigm = useSettingsStore((s) => s.setParadigm);
  const startPreview = useWallpaperPreviewStore((s) => s.startPreview);

  const [section, setSection] = useState<GallerySection>(initialSection);
  const [search, setSearch] = useState('');
  const [items, setItems] = useState<WallpaperItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [permissionOrigin, setPermissionOrigin] = useState<string | undefined>();
  const [apiKeys, setApiKeys] = useState<WallpaperApiKeys>({});
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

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
          { query: q, bingMarket, bingResolution },
          keys,
        );
        setItems(res.items);
        setPermissionOrigin(res.requiresPermissionOrigin);
      } finally {
        setLoading(false);
      }
    },
    [],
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

  const applyOnlineItem = async (
    item: WallpaperItem,
    opts: { extractM3?: boolean; blur?: number; dim?: number } = {},
  ) => {
    const shouldExtract = opts.extractM3 ?? wallpaper.autoExtractM3;
    if (item.provider === 'bing' && typeof item.bingIndex === 'number') {
      updateWallpaper({
        source: 'bing',
        bingIndex: item.bingIndex,
        customUrl: item.fullUrl,
        onlineTitle: item.title,
        onlineAuthor: item.author,
        onlineDominantColor: item.dominantColor,
        ...(opts.blur !== undefined ? { blur: opts.blur } : {}),
        ...(opts.dim !== undefined ? { dim: opts.dim } : {}),
      });
    } else {
      updateWallpaper({
        source: 'online',
        onlineCategory: 'custom',
        customUrl: item.fullUrl,
        onlineTitle: item.title,
        onlineAuthor: item.author,
        onlineDominantColor: item.dominantColor,
        ...(opts.blur !== undefined ? { blur: opts.blur } : {}),
        ...(opts.dim !== undefined ? { dim: opts.dim } : {}),
      });
    }

    if (shouldExtract) {
      const { extractSeedColorFromUrl } = await import('@/themes/wallpaper-quantizer');
      const hex = await extractSeedColorFromUrl(item.fullUrl, item.dominantColor);
      if (hex) {
        setSeedColor(hex);
        if (opts.extractM3) setParadigm('material-you-m3');
        setStatusBanner(t('studio.wallpaper.extracted', { hex }));
      }
    }
  };

  const saveOnlineItemToLocal = async (item: WallpaperItem) => {
    try {
      const res = await fetch(item.fullUrl);
      if (!res.ok) return;
      const blob = await res.blob();
      await saveLibraryWallpaper({
        title: item.title,
        blob,
        dominantColor: item.dominantColor,
        sourceUrl: item.fullUrl,
      });
      window.dispatchEvent(new Event('omt:wallpaper-library-updated'));
      setStatusBanner(
        isZh ? `已收藏「${item.title}」到本地库` : `Saved "${item.title}" locally`,
      );
    } catch {
      setStatusBanner(
        isZh
          ? '该图床限制跨域下载，可直接在线应用。'
          : 'Host blocked direct download; you can apply it online.',
      );
    }
  };

  const handlePreviewOnline = (item: WallpaperItem) => {
    startPreview({
      source: item.provider === 'bing' ? 'bing' : 'online',
      url: item.fullUrl,
      mediaKind: item.mediaKind,
      title: item.title,
      author: item.author,
      attributionUrl: item.attributionUrl,
      dominantColor: item.dominantColor,
      provider: item.provider,
      bingIndex: item.bingIndex,
      blur: wallpaper.blur,
      dim: wallpaper.dim,
      onApply: (opts) => {
        void applyOnlineItem(item, opts);
      },
      onSaveLocal: () => saveOnlineItemToLocal(item),
    });
    onClose();
  };

  const handleApplyLocal = async (meta: LocalWallpaperMeta) => {
    if (meta.mediaKind === 'pack-web') {
      const propDefaults = Object.fromEntries(
        (meta.packProperties ?? []).map((p) => [p.key, p.value]),
      );
      updateWallpaper({
        source: 'pack',
        packId: meta.id,
        packProperties: propDefaults,
        onlineTitle: meta.title,
      });
      window.dispatchEvent(new Event('omt:wallpaper-updated'));
      return;
    }

    updateWallpaper({
      source: 'local',
      activeLocalId: meta.id,
      onlineTitle: meta.title,
    });
    window.dispatchEvent(new Event('omt:wallpaper-updated'));

    if (wallpaper.autoExtractM3 && meta.mediaKind !== 'video') {
      const blob = await loadLibraryWallpaperBlob(meta.id);
      if (blob) {
        const { extractSeedColorFromBlob } = await import(
          '@/themes/wallpaper-quantizer'
        );
        const hex = await extractSeedColorFromBlob(blob);
        if (hex) {
          setSeedColor(hex);
          setStatusBanner(t('studio.wallpaper.extracted', { hex }));
        }
      }
    }
  };

  const sections: Array<{ id: GallerySection; label: string }> = [
    { id: 'bing', label: isZh ? 'Bing 8日精选' : 'Bing 8-Day' },
    { id: 'unsplash', label: 'Unsplash' },
    { id: 'wallhaven', label: 'Wallhaven 4K' },
    { id: 'nasa-wikimedia', label: isZh ? 'NASA / 维基' : 'NASA & Wiki' },
    { id: 'pexels', label: 'Pexels' },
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
                ? '点击缩略图实时全屏桌面预览 · 支持全源 M3 取色与 OPFS 本地库'
                : 'Click any card for Live Desktop Preview · All-source M3 extraction & OPFS library'}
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
            items={items}
            loading={loading}
            permissionOrigin={permissionOrigin}
            wallpaper={wallpaper}
            onSearchChange={setSearch}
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
            onUpdateWallpaper={updateWallpaper}
            onPreviewOnline={handlePreviewOnline}
            onApplyOnline={(selected) => void applyOnlineItem(selected)}
            onSaveOnlineLocal={(selected) => void saveOnlineItemToLocal(selected)}
            onApplyLocal={(meta) => void handleApplyLocal(meta)}
          />
        </div>
      </div>
    </Dialog>
  );
}
