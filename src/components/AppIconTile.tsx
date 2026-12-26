import type { CSSProperties } from 'react';
import type { DesktopAppItem } from '@/schemas/dotfiles';
import type { ThemeParadigm } from '@/themes/types';
import { getChromeGlobal } from '@/utils/runtime-globals';

function getFaviconUrl(pageUrl: string): string | null {
  try {
    const rt = getChromeGlobal()?.runtime;
    if (rt?.getURL) {
      return `${rt.getURL('/_favicon/')}?pageUrl=${encodeURIComponent(pageUrl)}&size=64`;
    }
  } catch {
    // Ignore outside extension context
  }
  return null;
}

function getAppSquircleStyle(
  paradigm: ThemeParadigm,
  accentColor?: string,
): CSSProperties {
  if (paradigm === 'terminal-mono') {
    return {
      backgroundColor: 'var(--omt-surface)',
      color: 'var(--omt-on-surface)',
      border: accentColor
        ? `1px solid color-mix(in srgb, ${accentColor} 55%, var(--omt-outline))`
        : '1px solid var(--omt-outline-variant)',
    };
  }

  if (paradigm === 'material-you-m3') {
    return {
      backgroundColor: accentColor
        ? `color-mix(in srgb, ${accentColor} 18%, var(--omt-primary-container))`
        : 'var(--omt-primary-container)',
      color: 'var(--omt-on-primary-container)',
    };
  }

  return {
    backgroundColor: accentColor
      ? `color-mix(in srgb, ${accentColor} 20%, var(--omt-surface-high))`
      : 'var(--omt-primary-container)',
    color: 'var(--omt-on-surface)',
    border: accentColor
      ? `1px solid color-mix(in srgb, ${accentColor} 42%, var(--omt-outline-variant))`
      : '1px solid var(--omt-outline-variant)',
  };
}

export function AppIconTile({
  item,
  paradigm,
  useFavicons,
  editMode,
}: {
  item: DesktopAppItem;
  paradigm: ThemeParadigm;
  useFavicons: boolean;
  editMode: boolean;
}) {
  const initial = item.title.trim().charAt(0).toUpperCase() || '#';
  const faviconUrl = useFavicons ? getFaviconUrl(item.url) : null;

  return (
    <a
      href={item.url}
      data-omt-part="app-tile"
      data-omt-item-id={item.id}
      onClick={(e) => {
        if (editMode) e.preventDefault();
      }}
      draggable={false}
      className="omt-app-tile group"
    >
      <span
        data-omt-part="app-icon"
        aria-hidden="true"
        className="omt-squircle text-xl font-semibold tracking-tight"
        style={getAppSquircleStyle(paradigm, item.accentColor)}
      >
        {faviconUrl ? (
          <img
            src={faviconUrl}
            alt=""
            width={28}
            height={28}
            loading="lazy"
            decoding="async"
            className="h-7 w-7 rounded-md"
          />
        ) : (
          initial
        )}
      </span>
      <span
        data-omt-part="app-label"
        className="omt-clock-shadow max-w-full truncate px-1 text-xs font-medium"
        style={{ color: 'var(--omt-on-bg)' }}
      >
        {item.title}
      </span>
    </a>
  );
}
