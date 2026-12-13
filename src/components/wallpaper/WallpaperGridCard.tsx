import { BookmarkSimple, Check, Eye, FilmSlate } from '@phosphor-icons/react';
import { useState } from 'react';
import { Badge, Button, IconButton } from '@/ui';
import type { WallpaperItem } from '@/wallpapers/types';

interface WallpaperGridCardProps {
  item: WallpaperItem;
  isActive?: boolean;
  isZh: boolean;
  onPreview: (item: WallpaperItem) => void;
  onApply: (item: WallpaperItem) => void;
  onSaveLocal?: (item: WallpaperItem) => void;
}

export function WallpaperGridCard({
  item,
  isActive = false,
  isZh,
  onPreview,
  onApply,
  onSaveLocal,
}: WallpaperGridCardProps) {
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = () => {
    if (!onSaveLocal) return;
    onSaveLocal(item);
    setSaved(true);
  };

  return (
    <article
      className="group relative flex flex-col overflow-hidden transition-transform hover:-translate-y-0.5"
      style={{
        backgroundColor: 'var(--omt-surface-low)',
        borderRadius: 'var(--omt-radius-control)',
        border: isActive
          ? '2px solid var(--omt-primary)'
          : '1px solid var(--omt-outline-variant)',
      }}
    >
      <div
        className="relative aspect-[16/10] w-full overflow-hidden"
        style={{ backgroundColor: 'var(--omt-surface-high)' }}
      >
        <button
          type="button"
          onClick={() => onPreview(item)}
          aria-label={
            isZh ? `全屏预览 ${item.title}` : `Preview ${item.title} on desktop`
          }
          className="omt-focus-ring block h-full w-full cursor-pointer"
        >
          {!loaded ? (
            <div
              aria-hidden="true"
              className="absolute inset-0 animate-pulse"
              style={{ backgroundColor: 'var(--omt-surface-highest)' }}
            />
          ) : null}

          <img
            src={item.thumbUrl}
            alt=""
            loading="lazy"
            decoding="async"
            onLoad={() => setLoaded(true)}
            className={`h-full w-full object-cover transition-opacity duration-300 ${
              loaded ? 'opacity-100' : 'opacity-0'
            }`}
          />
        </button>

        <div className="pointer-events-none absolute top-2 left-2 flex items-center gap-1">
          <Badge tone="secondary" className="tabular-nums">
            {item.resolution}
          </Badge>
          {item.mediaKind === 'video' ? (
            <Badge tone="secondary">
              <FilmSlate size={10} aria-hidden="true" />
              MP4
            </Badge>
          ) : null}
        </div>

        {isActive ? (
          <div className="pointer-events-none absolute top-2 right-2">
            <Badge tone="primary">
              <Check size={10} weight="bold" aria-hidden="true" />
              {isZh ? '使用中' : 'Active'}
            </Badge>
          </div>
        ) : null}
      </div>

      <div className="flex items-center justify-between gap-2 p-2.5">
        <div className="flex min-w-0 flex-1 flex-col">
          <span
            className="truncate text-xs font-semibold"
            style={{ color: 'var(--omt-on-surface)' }}
          >
            {item.title}
          </span>
          <span
            className="truncate text-[11px]"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {item.author}
          </span>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <IconButton
            size="sm"
            pill
            variant="ghost"
            aria-label={isZh ? `预览 ${item.title}` : `Preview ${item.title}`}
            title={isZh ? '实时桌面预览' : 'Live Desktop Preview'}
            onClick={() => onPreview(item)}
          >
            <Eye size={14} aria-hidden="true" />
          </IconButton>

          {onSaveLocal ? (
            <IconButton
              size="sm"
              pill
              variant={saved ? 'tonal' : 'ghost'}
              aria-label={
                isZh ? `收藏 ${item.title} 到本地` : `Save ${item.title} locally`
              }
              title={isZh ? '收藏到本地库' : 'Save to local library'}
              onClick={handleSave}
            >
              <BookmarkSimple
                size={14}
                weight={saved ? 'fill' : 'regular'}
                aria-hidden="true"
              />
            </IconButton>
          ) : null}

          <Button
            size="sm"
            pill
            variant={isActive ? 'tonal' : 'primary'}
            onClick={() => onApply(item)}
          >
            {isZh ? '应用' : 'Apply'}
          </Button>
        </div>
      </div>
    </article>
  );
}
