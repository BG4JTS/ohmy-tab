import {
  type ButtonHTMLAttributes,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  type ClampedPosition,
  computeClampedPosition,
  PortalOverlay,
} from './PortalOverlay';

export interface ContextMenuProps {
  open: boolean;
  x: number;
  y: number;
  onClose: () => void;
  ariaLabel?: string;
  className?: string;
  children: ReactNode;
}

export function ContextMenu({
  open,
  x,
  y,
  onClose,
  ariaLabel = 'Context menu',
  className = '',
  children,
}: ContextMenuProps) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<ClampedPosition>(() =>
    computeClampedPosition({
      point: { x, y },
      panelWidth: 210,
      panelHeight: 220,
    }),
  );

  const reposition = useCallback(() => {
    const el = menuRef.current;
    const rect = el?.getBoundingClientRect();
    setPos(
      computeClampedPosition({
        point: { x, y },
        panelWidth: rect?.width || 210,
        panelHeight: rect?.height || 220,
      }),
    );
  }, [x, y]);

  useLayoutEffect(() => {
    if (!open) return;
    reposition();
  }, [open, reposition]);

  useEffect(() => {
    if (!open) return;
    window.addEventListener('resize', reposition);
    return () => window.removeEventListener('resize', reposition);
  }, [open, reposition]);

  return (
    <PortalOverlay open={open} onClose={onClose} layer="popover">
      <div
        ref={menuRef}
        role="menu"
        aria-label={ariaLabel}
        className={`omt-popover-panel omt-overlay-surface omt-z-popover omt-scroll fixed min-w-44 overflow-y-auto p-1.5 ${className}`.trim()}
        style={{
          top: pos.top,
          left: pos.left,
          maxWidth: pos.maxWidth,
          maxHeight: pos.maxHeight,
          borderRadius: 'var(--omt-radius-control)',
        }}
      >
        {children}
      </div>
    </PortalOverlay>
  );
}

export interface ContextMenuItemProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  danger?: boolean;
  icon?: ReactNode;
}

export function ContextMenuItem({
  danger = false,
  icon,
  type = 'button',
  className = '',
  style,
  children,
  ...rest
}: ContextMenuItemProps) {
  return (
    <button
      type={type}
      role="menuitem"
      className={`omt-btn omt-btn-ghost w-full justify-start px-2.5 py-1.5 text-left text-xs ${className}`.trim()}
      style={{
        color: danger ? 'var(--omt-danger)' : 'var(--omt-on-surface)',
        ...style,
      }}
      {...rest}
    >
      {icon ? <span className="shrink-0">{icon}</span> : null}
      <span className="min-w-0 flex-1 truncate">{children}</span>
    </button>
  );
}

export function ContextMenuDivider() {
  return (
    <hr
      className="my-1 h-px w-full border-0"
      style={{ backgroundColor: 'var(--omt-outline-variant)' }}
    />
  );
}
