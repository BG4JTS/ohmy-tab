import {
  ArrowUpRight,
  BookmarksSimple,
  Check,
  Clock,
  GlobeHemisphereEast,
  ListChecks,
  NotePencil,
  Play,
  Sun,
  Timer,
} from '@phosphor-icons/react';
import type { WidgetId, WidgetTileSize } from '@/schemas/dotfiles';

export function WidgetCategoryIcon({
  widgetId,
  size = 18,
}: {
  widgetId: WidgetId;
  size?: number;
}) {
  switch (widgetId) {
    case 'clock':
      return <Clock size={size} weight="duotone" aria-hidden="true" />;
    case 'todo':
      return <ListChecks size={size} weight="duotone" aria-hidden="true" />;
    case 'pomodoro':
      return <Timer size={size} weight="duotone" aria-hidden="true" />;
    case 'scratchpad':
      return <NotePencil size={size} weight="duotone" aria-hidden="true" />;
    case 'weather':
      return <Sun size={size} weight="duotone" aria-hidden="true" />;
    case 'countdown':
      return <GlobeHemisphereEast size={size} weight="duotone" aria-hidden="true" />;
    case 'quick-links':
      return <ArrowUpRight size={size} weight="bold" aria-hidden="true" />;
    case 'bookmarks':
      return <BookmarksSimple size={size} weight="duotone" aria-hidden="true" />;
  }
}

/**
 * Tactile grid proportion glyph showing the widget's tile aspect ratio (2x1, 2x2, 4x2, 4x3).
 */
export function SizeGridGlyph({ size }: { size: WidgetTileSize }) {
  const dims: Record<WidgetTileSize, { w: number; h: number }> = {
    '2x1': { w: 12, h: 6 },
    '2x2': { w: 10, h: 10 },
    '4x2': { w: 15, h: 8 },
    '4x3': { w: 15, h: 11 },
  };
  const { w, h } = dims[size];
  return (
    <span
      aria-hidden="true"
      className="inline-block shrink-0 rounded-[2px] border border-current opacity-80"
      style={{ width: `${w}px`, height: `${h}px` }}
    />
  );
}

/**
 * Lightweight, theme-paradigm-aware miniature UI preview for each widget in the Store.
 * Renders exclusively with `--omt-*` semantic CSS variables so previews adapt live
 * across Zen Bento, Material You M3, and Terminal Mono in both Light and Dark modes.
 */
export function WidgetMiniaturePreview({ widgetId }: { widgetId: WidgetId }) {
  return (
    <div
      aria-hidden="true"
      className="relative flex h-32 w-full items-center justify-center overflow-hidden p-3.5"
      style={{
        background:
          'radial-gradient(circle at 22% 18%, var(--omt-primary-container), transparent 68%), var(--omt-surface-lowest)',
        borderBottom: '1px solid var(--omt-outline-variant)',
      }}
    >
      <div
        className="flex h-full w-full max-w-[240px] flex-col justify-between overflow-hidden p-3 shadow-sm"
        style={{
          backgroundColor: 'var(--omt-surface-low)',
          border: '1px solid var(--omt-outline-variant)',
          borderRadius: 'var(--omt-radius-control)',
        }}
      >
        {widgetId === 'clock' ? (
          <div className="flex h-full flex-col items-center justify-center gap-1 text-center">
            <span
              className="tabular-nums text-2xl font-light tracking-tight"
              style={{ color: 'var(--omt-on-bg)' }}
            >
              09:41
            </span>
            <span
              className="text-[9px] font-medium"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              Mon, Jun 15 · Good morning
            </span>
          </div>
        ) : null}

        {widgetId === 'todo' ? (
          <>
            <div className="flex items-center justify-between">
              <span className="h-2 w-14 rounded-full bg-current opacity-70" />
              <span
                className="tabular-nums px-1.5 py-0.5 text-[9px] font-semibold"
                style={{
                  backgroundColor: 'var(--omt-tertiary-container)',
                  color: 'var(--omt-on-tertiary-container)',
                  borderRadius: 'var(--omt-radius-pill)',
                }}
              >
                2/3
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5">
                <span
                  className="flex h-3 w-3 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: 'var(--omt-primary)',
                    color: 'var(--omt-on-primary)',
                  }}
                >
                  <Check size={8} weight="bold" />
                </span>
                <span className="h-1.5 w-24 rounded-full bg-current opacity-35" />
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className="flex h-3 w-3 items-center justify-center rounded-full"
                  style={{
                    backgroundColor: 'var(--omt-primary)',
                    color: 'var(--omt-on-primary)',
                  }}
                >
                  <Check size={8} weight="bold" />
                </span>
                <span className="h-1.5 w-20 rounded-full bg-current opacity-35" />
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className="h-3 w-3 rounded-full"
                  style={{ border: '1.5px solid var(--omt-outline)' }}
                />
                <span className="h-1.5 w-28 rounded-full bg-current opacity-75" />
              </div>
            </div>
          </>
        ) : null}

        {widgetId === 'pomodoro' ? (
          <div className="flex h-full flex-col items-center justify-between py-0.5">
            <div className="flex items-center gap-1">
              <span
                className="px-1.5 py-0.5 text-[9px] font-semibold"
                style={{
                  backgroundColor: 'var(--omt-primary-container)',
                  color: 'var(--omt-on-primary-container)',
                  borderRadius: 'var(--omt-radius-pill)',
                }}
              >
                25m
              </span>
              <span
                className="text-[9px]"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              >
                5m
              </span>
            </div>
            <span
              className="tabular-nums text-2xl font-semibold tracking-tight"
              style={{ color: 'var(--omt-on-bg)' }}
            >
              25:00
            </span>
            <div className="flex w-full items-center gap-2">
              <div
                className="h-1.5 flex-1 overflow-hidden rounded-full"
                style={{ backgroundColor: 'var(--omt-surface-highest)' }}
              >
                <div
                  className="h-full w-2/3 rounded-full"
                  style={{ backgroundColor: 'var(--omt-primary)' }}
                />
              </div>
              <span
                className="flex h-5 w-5 items-center justify-center rounded-full"
                style={{
                  backgroundColor: 'var(--omt-primary)',
                  color: 'var(--omt-on-primary)',
                }}
              >
                <Play size={9} weight="fill" />
              </span>
            </div>
          </div>
        ) : null}

        {widgetId === 'scratchpad' ? (
          <>
            <div className="flex items-center gap-1">
              <span
                className="px-1.5 py-0.5 text-[9px] font-semibold"
                style={{
                  backgroundColor: 'var(--omt-primary-container)',
                  color: 'var(--omt-on-primary-container)',
                  borderRadius: 'var(--omt-radius-pill)',
                }}
              >
                Ideas.md
              </span>
              <span
                className="px-1.5 py-0.5 text-[9px]"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              >
                Specs
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="h-1.5 w-4/5 rounded-full bg-current opacity-65" />
              <span className="h-1.5 w-3/5 rounded-full bg-current opacity-40" />
              <div className="flex items-center gap-1.5 pt-0.5">
                <span
                  className="h-2.5 w-2.5 rounded-[3px]"
                  style={{ backgroundColor: 'var(--omt-primary)' }}
                />
                <span className="h-1.5 w-24 rounded-full bg-current opacity-55" />
              </div>
            </div>
          </>
        ) : null}

        {widgetId === 'weather' ? (
          <div className="flex h-full items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2.5">
              <Sun size={28} weight="duotone" style={{ color: 'var(--omt-primary)' }} />
              <div className="flex flex-col">
                <span className="tabular-nums text-xl leading-none font-semibold">
                  24°C
                </span>
                <span
                  className="mt-1 text-[10px]"
                  style={{ color: 'var(--omt-on-surface-variant)' }}
                >
                  Tokyo · Clear
                </span>
              </div>
            </div>
            <div
              className="flex flex-col items-end gap-1 text-[9px]"
              style={{ color: 'var(--omt-on-surface-variant)' }}
            >
              <span>52% RH</span>
              <span>Feels 25°</span>
            </div>
          </div>
        ) : null}

        {widgetId === 'countdown' ? (
          <div className="flex h-full flex-col justify-between gap-1.5">
            <div
              className="flex items-center justify-between px-2 py-1 text-[10px]"
              style={{
                backgroundColor: 'var(--omt-surface)',
                borderRadius: 'var(--omt-radius-control)',
              }}
            >
              <span className="font-medium">Tokyo</span>
              <span className="tabular-nums font-semibold">18:30</span>
            </div>
            <div
              className="flex items-center justify-between px-2 py-1 text-[10px]"
              style={{
                backgroundColor: 'var(--omt-surface)',
                borderRadius: 'var(--omt-radius-control)',
              }}
            >
              <span className="font-medium">v1.0 Launch</span>
              <span
                className="tabular-nums px-1.5 py-0.2 text-[9px] font-semibold"
                style={{
                  backgroundColor: 'var(--omt-primary-container)',
                  color: 'var(--omt-on-primary-container)',
                  borderRadius: 'var(--omt-radius-pill)',
                }}
              >
                12d
              </span>
            </div>
          </div>
        ) : null}

        {widgetId === 'quick-links' ? (
          <div className="flex h-full flex-col justify-between gap-1.5">
            <div className="flex items-center gap-1">
              <span
                className="px-1.5 py-0.5 text-[9px] font-semibold"
                style={{
                  backgroundColor: 'var(--omt-primary-container)',
                  color: 'var(--omt-on-primary-container)',
                  borderRadius: 'var(--omt-radius-pill)',
                }}
              >
                Dev
              </span>
              <span
                className="text-[9px]"
                style={{ color: 'var(--omt-on-surface-variant)' }}
              >
                Read
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {['GitHub', 'MDN', 'Linear', 'WXT'].map((label) => (
                <div
                  key={label}
                  className="flex items-center justify-between px-2 py-1 text-[9px] font-medium"
                  style={{
                    backgroundColor: 'var(--omt-surface)',
                    borderRadius: 'var(--omt-radius-control)',
                  }}
                >
                  <span>{label}</span>
                  <ArrowUpRight size={9} className="opacity-60" />
                </div>
              ))}
            </div>
          </div>
        ) : null}

        {widgetId === 'bookmarks' ? (
          <div className="flex h-full flex-col justify-between gap-1.5">
            <div
              className="flex items-center gap-1.5 px-2 py-1 text-[9px]"
              style={{
                backgroundColor: 'var(--omt-surface)',
                color: 'var(--omt-on-surface-variant)',
                borderRadius: 'var(--omt-radius-control)',
                border: '1px solid var(--omt-outline-variant)',
              }}
            >
              <BookmarksSimple size={10} />
              <span>Filter bookmarks...</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5">
              {['Design Sys', 'RFC Docs', 'MDN Grid', 'Changelog'].map((item) => (
                <div
                  key={item}
                  className="truncate px-2 py-1 text-[9px] font-medium"
                  style={{
                    backgroundColor: 'var(--omt-surface)',
                    borderRadius: 'var(--omt-radius-control)',
                  }}
                >
                  {item}
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
