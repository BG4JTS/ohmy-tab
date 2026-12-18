import type { ReactNode } from 'react';

export interface WidgetShellProps {
  ariaLabelledBy: string;
  header: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  bodyClassName?: string;
  /** Default true. Set false when a child (e.g. Scratchpad textarea) owns scrolling to prevent double scrollbars. */
  scrollableBody?: boolean;
  /** Hide header row in compact 2x1 height tier (uses .omt-hide-compact). */
  hideHeaderInCompact?: boolean;
  /** Optional desktop item ID for scoped CSS targeting (`data-omt-item-id`). */
  itemId?: string;
  /** Optional widget type/spec ID for scoped CSS targeting (`data-omt-widget`). */
  widgetId?: string;
}

/**
 * Unified isolated card shell for all OhMyTab widgets.
 * Padding and vertical gaps are controlled by dual-axis `@container omt-widget`
 * rules in `src/styles/globals.css` across `2x1`, `2x2`, `4x2`, and `4x3` tiers.
 */
export function WidgetShell({
  ariaLabelledBy,
  header,
  children,
  footer,
  bodyClassName = '',
  scrollableBody = true,
  hideHeaderInCompact = false,
  itemId,
  widgetId,
}: WidgetShellProps) {
  const scrollClasses = scrollableBody
    ? 'omt-scroll overflow-y-auto'
    : 'overflow-hidden';

  return (
    <section
      data-omt-part="widget-card"
      data-omt-item-id={itemId}
      data-omt-widget={widgetId}
      aria-labelledby={ariaLabelledBy}
      className="omt-card omt-widget-shell"
    >
      <div
        data-omt-part="widget-header"
        data-widget-header=""
        className={`min-w-0 shrink-0 ${hideHeaderInCompact ? 'omt-hide-compact' : ''}`.trim()}
      >
        {header}
      </div>
      <div
        data-widget-body=""
        className={`flex min-h-0 min-w-0 flex-1 flex-col gap-2 ${scrollClasses} ${bodyClassName}`.trim()}
      >
        {children}
      </div>
      {footer ? (
        <div data-widget-footer="" className="min-w-0 shrink-0">
          {footer}
        </div>
      ) : null}
    </section>
  );
}
