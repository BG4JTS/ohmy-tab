import { BookmarkSimple, Check, Sparkle, X } from '@phosphor-icons/react';
import { useState } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import { useWallpaperPreviewStore } from '@/stores/use-wallpaper-preview-store';
import { Button, IconButton, PortalOverlay } from '@/ui';

interface WallpaperPreviewBarProps {
  onReopenGallery?: () => void;
}

/**
 * Floating bottom capsule bar shown during Live Canvas Preview (V030-P2-04).
 * Collapses the Wallpaper Center modal so the user can inspect the full-screen
 * wallpaper directly behind their live Clock, OmniBar, and Desktop Grid.
 */
export default function WallpaperPreviewBar({
  onReopenGallery,
}: WallpaperPreviewBarProps) {
  const { resolvedLocale } = useI18n('wallpaper');
  const isZh = resolvedLocale === 'zh-CN';
  const preview = useWallpaperPreviewStore((s) => s.preview);
  const updatePreviewAdjustment = useWallpaperPreviewStore(
    (s) => s.updatePreviewAdjustment,
  );
  const clearPreview = useWallpaperPreviewStore((s) => s.clearPreview);
  const [saving, setSaving] = useState(false);

  if (!preview) return null;

  const handleApply = (extractM3: boolean) => {
    preview.onApply?.({
      extractM3,
      blur: preview.blur,
      dim: preview.dim,
      surfaceOpacity: preview.surfaceOpacity,
    });
    clearPreview();
  };

  const handleSave = async () => {
    if (!preview.onSaveLocal || saving) return;
    setSaving(true);
    try {
      await preview.onSaveLocal();
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    clearPreview();
    onReopenGallery?.();
  };

  return (
    <PortalOverlay
      layer="modal"
      open
      onClose={handleCancel}
      closeOnOutsideClick={false}
    >
      <section
        aria-label={isZh ? '实时壁纸预览控制条' : 'Live Wallpaper Preview Bar'}
        data-wallpaper-preview-bar="true"
        className="omt-floating-dock omt-z-modal fixed bottom-6 left-1/2 flex w-[min(94vw,760px)] -translate-x-1/2 flex-wrap items-center justify-between gap-3 px-4 py-2.5"
      >
        <div className="flex min-w-0 flex-1 flex-col">
          <span
            className="truncate text-xs font-semibold"
            style={{ color: 'var(--omt-on-surface)' }}
          >
            {preview.title}
          </span>
          {preview.author ? (
            <span
              className="truncate text-[11px]"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              {preview.author}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-1.5 text-[11px]">
            <span style={{ color: 'var(--omt-on-surface-variant)' }}>
              {isZh ? '模糊' : 'Blur'}
            </span>
            <input
              type="range"
              min={0}
              max={24}
              step={1}
              value={preview.blur}
              aria-label={isZh ? '临时模糊度' : 'Preview blur'}
              onChange={(e) =>
                updatePreviewAdjustment({ blur: Number(e.target.value) })
              }
              className="w-16 accent-[var(--omt-primary)]"
            />
          </label>

          <label className="flex items-center gap-1.5 text-[11px]">
            <span style={{ color: 'var(--omt-on-surface-variant)' }}>
              {isZh ? '遮罩' : 'Dim'}
            </span>
            <input
              type="range"
              min={0}
              max={0.8}
              step={0.05}
              value={preview.dim}
              aria-label={isZh ? '临时遮罩强度' : 'Preview dimming'}
              onChange={(e) => updatePreviewAdjustment({ dim: Number(e.target.value) })}
              className="w-14 accent-[var(--omt-primary)]"
            />
          </label>

          <label className="flex items-center gap-1.5 text-[11px]">
            <span style={{ color: 'var(--omt-on-surface-variant)' }}>
              {isZh ? '控件' : 'UI'}
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={preview.surfaceOpacity ?? 1}
              aria-label={isZh ? '临时控件透明度' : 'Preview foreground opacity'}
              onChange={(e) =>
                updatePreviewAdjustment({ surfaceOpacity: Number(e.target.value) })
              }
              className="w-14 accent-[var(--omt-primary)]"
            />
          </label>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {preview.onSaveLocal ? (
            <IconButton
              size="sm"
              pill
              variant="tonal"
              disabled={saving}
              aria-label={isZh ? '收藏到本地壁纸库' : 'Save to local library'}
              title={isZh ? '收藏到本地壁纸库' : 'Save to local library'}
              onClick={() => void handleSave()}
            >
              <BookmarkSimple size={14} aria-hidden="true" />
            </IconButton>
          ) : null}

          <Button size="sm" pill variant="tonal" onClick={() => handleApply(true)}>
            <Sparkle size={13} weight="fill" aria-hidden="true" />
            <span>{isZh ? '应用并取色' : 'Apply + M3'}</span>
          </Button>

          <Button size="sm" pill variant="primary" onClick={() => handleApply(false)}>
            <Check size={13} weight="bold" aria-hidden="true" />
            <span>{isZh ? '应用' : 'Apply'}</span>
          </Button>

          <IconButton
            size="sm"
            pill
            variant="ghost"
            aria-label={isZh ? '取消预览并恢复原壁纸' : 'Cancel preview'}
            onClick={handleCancel}
          >
            <X size={14} weight="bold" aria-hidden="true" />
          </IconButton>
        </div>
      </section>
    </PortalOverlay>
  );
}
