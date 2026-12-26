import {
  Check,
  FilmSlate,
  FolderOpen,
  HardDrives,
  Trash,
  UploadSimple,
} from '@phosphor-icons/react';
import { type ChangeEvent, useCallback, useEffect, useState } from 'react';
import {
  deleteLibraryWallpaper,
  getLibraryStorageStats,
  type LibraryStorageStats,
  type LocalWallpaperMeta,
  listLibraryWallpapers,
  loadLibraryWallpaperThumb,
  saveLibraryWallpaper,
} from '@/storage/wallpaper-db';
import { useSettingsStore } from '@/stores/use-settings-store';
import { Badge, Button, IconButton, Surface } from '@/ui';

interface WallpaperLocalSectionProps {
  isZh: boolean;
  onApplyLocal: (meta: LocalWallpaperMeta) => void;
  packImportSlot?: React.ReactNode;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function WallpaperLocalSection({
  isZh,
  onApplyLocal,
  packImportSlot,
}: WallpaperLocalSectionProps) {
  const activeLocalId = useSettingsStore((s) => s.wallpaper.activeLocalId);
  const activePackId = useSettingsStore((s) => s.wallpaper.packId);
  const wallpaperSource = useSettingsStore((s) => s.wallpaper.source);

  const [items, setItems] = useState<LocalWallpaperMeta[]>([]);
  const [stats, setStats] = useState<LibraryStorageStats>({
    count: 0,
    totalBytes: 0,
    opfsSupported: false,
  });
  const [thumbs, setThumbs] = useState<Record<string, string>>({});

  const refresh = useCallback(async () => {
    const [list, nextStats] = await Promise.all([
      listLibraryWallpapers(),
      getLibraryStorageStats(),
    ]);
    setItems(list);
    setStats(nextStats);

    const nextThumbs: Record<string, string> = {};
    for (const item of list) {
      const thumbBlob = await loadLibraryWallpaperThumb(item.id);
      if (thumbBlob && typeof URL.createObjectURL === 'function') {
        nextThumbs[item.id] = URL.createObjectURL(thumbBlob);
      }
    }
    setThumbs((prev) => {
      for (const url of Object.values(prev)) {
        URL.revokeObjectURL(url);
      }
      return nextThumbs;
    });
  }, []);

  useEffect(() => {
    void refresh();
    const onUpdated = () => void refresh();
    window.addEventListener('omt:wallpaper-library-updated', onUpdated);
    return () => {
      window.removeEventListener('omt:wallpaper-library-updated', onUpdated);
    };
  }, [refresh]);

  useEffect(() => {
    return () => {
      for (const url of Object.values(thumbs)) {
        URL.revokeObjectURL(url);
      }
    };
  }, [thumbs]);

  const handleUploadFiles = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    let lastMeta: LocalWallpaperMeta | null = null;
    for (const file of files) {
      const saved = await saveLibraryWallpaper({
        title: file.name.replace(/\.[^.]+$/, ''),
        blob: file,
      });
      if (saved) lastMeta = saved;
    }
    e.target.value = '';
    await refresh();
    if (lastMeta) {
      onApplyLocal(lastMeta);
    }
  };

  const handleDelete = async (id: string) => {
    await deleteLibraryWallpaper(id);
    await refresh();
  };

  return (
    <div className="flex flex-col gap-4">
      <Surface
        variant="low"
        rounded="control"
        className="flex flex-wrap items-center justify-between gap-3 p-3.5"
      >
        <div className="flex items-center gap-2.5 text-xs">
          <HardDrives
            size={18}
            weight="duotone"
            aria-hidden="true"
            style={{ color: 'var(--omt-primary)' }}
          />
          <div className="flex flex-col">
            <span className="font-semibold">
              {isZh ? '本地壁纸库' : 'Local Wallpaper Library'}
            </span>
            <span
              className="tabular-nums text-[11px]"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {stats.count} {isZh ? '项' : 'items'} · {formatBytes(stats.totalBytes)} ·{' '}
              {stats.opfsSupported ? 'OPFS + IDB' : 'IndexedDB'}
            </span>
          </div>
        </div>

        <label
          className="omt-btn omt-btn-primary omt-m3-morph cursor-pointer px-3.5 py-1.5 text-xs font-semibold"
          style={{ borderRadius: 'var(--omt-radius-pill)' }}
        >
          <UploadSimple size={14} weight="bold" aria-hidden="true" />
          <span>{isZh ? '导入图片 / MP4 / WebM' : 'Import Image / Video'}</span>
          <input
            type="file"
            accept="image/*,video/mp4,video/webm"
            multiple
            onChange={(e) => void handleUploadFiles(e)}
            className="sr-only"
          />
        </label>
      </Surface>

      {packImportSlot}

      {items.length === 0 ? (
        <Surface
          variant="low"
          rounded="control"
          className="flex flex-col items-center gap-2 p-8 text-center text-xs"
        >
          <FolderOpen
            size={28}
            weight="duotone"
            aria-hidden="true"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          />
          <p style={{ color: 'var(--omt-on-surface-variant)' }}>
            {isZh
              ? '本地壁纸库暂无条目。上传图片、MP4/WebM 视频或从在线画廊收藏壁纸。'
              : 'Your local library is empty. Upload images/videos or bookmark wallpapers from online galleries.'}
          </p>
        </Surface>
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const isActive =
              (wallpaperSource === 'local' && activeLocalId === item.id) ||
              (wallpaperSource === 'pack' && activePackId === item.id);
            const thumbUrl = thumbs[item.id];
            return (
              <article
                key={item.id}
                className="flex flex-col overflow-hidden"
                style={{
                  backgroundColor: 'var(--omt-surface-low)',
                  borderRadius: 'var(--omt-radius-control)',
                  border: isActive
                    ? '2px solid var(--omt-primary)'
                    : '1px solid var(--omt-outline-variant)',
                }}
              >
                <div
                  className="relative flex aspect-[16/10] w-full items-center justify-center overflow-hidden"
                  style={{ backgroundColor: 'var(--omt-surface-high)' }}
                >
                  {thumbUrl ? (
                    <img
                      src={thumbUrl}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <FilmSlate
                      size={28}
                      weight="duotone"
                      aria-hidden="true"
                      style={{ color: 'var(--omt-on-surface-variant)' }}
                    />
                  )}
                  <div className="absolute top-2 left-2 flex items-center gap-1">
                    <Badge tone="tertiary">{item.storageBackend.toUpperCase()}</Badge>
                    <Badge tone="secondary">{item.mediaKind}</Badge>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 p-2.5">
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="truncate text-xs font-semibold">{item.title}</span>
                    <span
                      className="tabular-nums text-[11px]"
                      style={{ color: 'var(--omt-on-surface-variant)' }}
                    >
                      {formatBytes(item.sizeBytes)}
                    </span>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <Button
                      size="sm"
                      pill
                      variant={isActive ? 'tonal' : 'primary'}
                      onClick={() => onApplyLocal(item)}
                    >
                      {isActive ? (
                        <Check size={12} weight="bold" aria-hidden="true" />
                      ) : null}
                      {isZh ? '应用' : 'Use'}
                    </Button>
                    <IconButton
                      size="sm"
                      pill
                      variant="ghost"
                      aria-label={isZh ? `删除 ${item.title}` : `Delete ${item.title}`}
                      onClick={() => void handleDelete(item.id)}
                    >
                      <Trash size={14} aria-hidden="true" />
                    </IconButton>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
