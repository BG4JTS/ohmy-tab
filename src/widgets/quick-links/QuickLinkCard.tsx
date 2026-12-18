import { ArrowUpRight, PencilSimple, Trash } from '@phosphor-icons/react';
import { useI18n } from '@/i18n/use-i18n';
import type { QuickLinkItem } from '@/schemas/dotfiles';
import { IconButton } from '@/ui';
import { getExtensionFaviconUrl } from '@/utils/browser-permissions';

function extractHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export interface QuickLinkCardProps {
  item: QuickLinkItem;
  useFavicons: boolean;
  isDragged: boolean;
  onDragStart: () => void;
  onDrop: () => void;
  onEdit: () => void;
  onRemove: () => void;
}

export function QuickLinkCard({
  item,
  useFavicons,
  isDragged,
  onDragStart,
  onDrop,
  onEdit,
  onRemove,
}: QuickLinkCardProps) {
  const { t } = useI18n('widgets');
  const initial = item.title.trim().charAt(0).toUpperCase() || '#';
  const faviconUrl = useFavicons ? getExtensionFaviconUrl(item.url) : null;

  return (
    <li
      draggable
      onDragStart={onDragStart}
      onDragOver={(e) => e.preventDefault()}
      onDrop={onDrop}
      title={t('quickLinks.dragHint')}
      className="group relative flex min-w-0 items-center justify-between gap-2 p-2.5 transition-colors"
      style={{
        backgroundColor: 'var(--omt-surface)',
        borderRadius: 'var(--omt-radius-control)',
        opacity: isDragged ? 0.55 : 1,
      }}
    >
      <a
        href={item.url}
        className="omt-focus-ring flex min-w-0 flex-1 items-center gap-2.5 no-underline"
      >
        <span
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden text-sm font-bold"
          style={{
            backgroundColor: 'var(--omt-primary-container)',
            color: 'var(--omt-on-primary-container)',
            borderRadius: 'var(--omt-radius-control)',
          }}
        >
          {faviconUrl ? (
            <img
              src={faviconUrl}
              alt=""
              width={18}
              height={18}
              className="h-[18px] w-[18px]"
            />
          ) : (
            initial
          )}
        </span>
        <span className="flex min-w-0 flex-col">
          <span
            className="truncate text-sm font-semibold"
            style={{ color: 'var(--omt-on-surface)' }}
          >
            {item.title}
          </span>
          <span
            className="truncate text-xs"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {extractHostname(item.url)}
          </span>
        </span>
      </a>

      <div className="flex shrink-0 items-center gap-0.5">
        <ArrowUpRight
          size={14}
          aria-hidden="true"
          className="opacity-40 transition-opacity group-hover:hidden"
        />
        <IconButton
          variant="ghost"
          size="sm"
          aria-label={t('quickLinks.edit', { title: item.title })}
          onClick={onEdit}
          className="hidden focus:inline-flex group-hover:inline-flex"
        >
          <PencilSimple size={13} aria-hidden="true" />
        </IconButton>
        <IconButton
          variant="ghost"
          size="sm"
          aria-label={t('quickLinks.remove', { title: item.title })}
          onClick={onRemove}
          className="hidden focus:inline-flex group-hover:inline-flex"
        >
          <Trash size={13} aria-hidden="true" />
        </IconButton>
      </div>
    </li>
  );
}
