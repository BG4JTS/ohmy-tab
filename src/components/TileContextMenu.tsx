import { ArrowSquareOut, Layout, Storefront, Trash } from '@phosphor-icons/react';
import { useEffect, useRef } from 'react';
import { useI18n } from '@/i18n/use-i18n';
import type { DesktopItem, WidgetTileSize } from '@/schemas/dotfiles';

const WIDGET_SIZES: readonly WidgetTileSize[] = ['2x1', '2x2', '4x2', '4x3'];

export interface TileContextMenuProps {
  item: DesktopItem;
  label: string;
  x: number;
  y: number;
  onClose: () => void;
  onRemove: (id: string) => void;
  onResize: (id: string, size: WidgetTileSize) => void;
  onToggleEditMode?: () => void;
  onOpenGallery?: () => void;
}

export function TileContextMenu({
  item,
  label,
  x,
  y,
  onClose,
  onRemove,
  onResize,
  onToggleEditMode,
  onOpenGallery,
}: TileContextMenuProps) {
  const { t } = useI18n();
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [onClose]);

  const clampedX =
    typeof window !== 'undefined'
      ? Math.max(12, Math.min(x, window.innerWidth - 224))
      : x;
  const clampedY =
    typeof window !== 'undefined'
      ? Math.max(12, Math.min(y, window.innerHeight - 230))
      : y;

  return (
    <div
      ref={menuRef}
      role="menu"
      aria-label={label}
      className="omt-card fixed z-50 flex w-52 flex-col gap-1 p-1.5 shadow-2xl"
      style={{
        left: `${clampedX}px`,
        top: `${clampedY}px`,
        backgroundColor: 'var(--omt-surface-highest)',
      }}
    >
      <div
        className="truncate px-2.5 py-1 text-[11px] font-semibold"
        style={{ color: 'var(--omt-on-surface-variant)' }}
      >
        {label}
      </div>

      {item.kind === 'app' ? (
        <a
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          role="menuitem"
          onClick={onClose}
          className="omt-interactive flex items-center gap-2 px-2.5 py-2 text-xs font-medium no-underline"
          style={{
            borderRadius: 'var(--omt-radius-control)',
            color: 'var(--omt-on-surface)',
          }}
        >
          <ArrowSquareOut size={14} aria-hidden="true" />
          <span>{t('context.openNewTab')}</span>
        </a>
      ) : (
        <div className="flex flex-col gap-1.5 px-2.5 py-1.5">
          <span
            className="text-[11px] font-medium"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {t('context.tileSize')}
          </span>
          <div className="grid grid-cols-4 gap-1">
            {WIDGET_SIZES.map((sz) => {
              const active = item.size === sz;
              return (
                <button
                  key={sz}
                  type="button"
                  role="menuitemradio"
                  aria-checked={active}
                  onClick={() => {
                    onResize(item.id, sz);
                    onClose();
                  }}
                  className="tabular-nums cursor-pointer py-1 text-[11px] font-semibold transition-colors"
                  style={{
                    borderRadius: 'var(--omt-radius-control)',
                    backgroundColor: active
                      ? 'var(--omt-primary)'
                      : 'var(--omt-surface)',
                    color: active ? 'var(--omt-on-primary)' : 'var(--omt-on-surface)',
                  }}
                >
                  {sz}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {onOpenGallery ? (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onOpenGallery();
            onClose();
          }}
          className="omt-interactive flex w-full cursor-pointer items-center gap-2 px-2.5 py-2 text-left text-xs font-medium"
          style={{
            borderRadius: 'var(--omt-radius-control)',
            color: 'var(--omt-on-surface)',
          }}
        >
          <Storefront size={14} aria-hidden="true" />
          <span>{t('desktop.galleryTitle')}</span>
        </button>
      ) : null}

      {onToggleEditMode ? (
        <button
          type="button"
          role="menuitem"
          onClick={() => {
            onToggleEditMode();
            onClose();
          }}
          className="omt-interactive flex w-full cursor-pointer items-center gap-2 px-2.5 py-2 text-left text-xs font-medium"
          style={{
            borderRadius: 'var(--omt-radius-control)',
            color: 'var(--omt-on-surface)',
          }}
        >
          <Layout size={14} aria-hidden="true" />
          <span>{t('context.editDesktop')}</span>
        </button>
      ) : null}

      <div
        className="my-0.5 h-px"
        style={{ backgroundColor: 'var(--omt-outline-variant)' }}
      />

      <button
        type="button"
        role="menuitem"
        onClick={() => {
          onRemove(item.id);
          onClose();
        }}
        className="omt-interactive flex w-full cursor-pointer items-center gap-2 px-2.5 py-2 text-left text-xs font-medium"
        style={{
          borderRadius: 'var(--omt-radius-control)',
          color: '#f87171',
        }}
      >
        <Trash size={14} aria-hidden="true" />
        <span>{t('context.remove')}</span>
      </button>
    </div>
  );
}
