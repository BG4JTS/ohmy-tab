import type { ReactNode } from 'react';

interface WidgetShellProps {
  ariaLabelledBy: string;
  header: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  bodyClassName?: string;
}

/**
 * Unified isolated card shell for all OhMyTab widgets.
 * - In Bento Grid & Freeform modes (`data-layout-locked="true"`), locks outer height
 *   to the grid track and scrolls overflow inside the body so adjacent cards are never distorted.
 * - In Masonry mode (`data-layout-locked="false"`), lets the card size naturally inside its column.
 */
export function WidgetShell({
  ariaLabelledBy,
  header,
  children,
  footer,
  bodyClassName = '',
}: WidgetShellProps) {
  return (
    <section
      aria-labelledby={ariaLabelledBy}
      className="omt-card omt-widget-shell gap-3 p-5 md:p-6"
    >
      <div className="shrink-0">{header}</div>
      <div
        className={`omt-scroll flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto ${bodyClassName}`}
      >
        {children}
      </div>
      {footer ? <div className="shrink-0">{footer}</div> : null}
    </section>
  );
}
