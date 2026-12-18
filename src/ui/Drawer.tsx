import type { ReactNode } from 'react';
import { PortalOverlay } from './PortalOverlay';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  side?: 'right' | 'left';
  ariaLabelledBy?: string;
  ariaLabel?: string;
  widthClassName?: string;
  className?: string;
  children: ReactNode;
}

export function Drawer({
  open,
  onClose,
  side = 'right',
  ariaLabelledBy,
  ariaLabel,
  widthClassName = 'w-full max-w-md',
  className = '',
  children,
}: DrawerProps) {
  const edgeClass = side === 'left' ? 'left-0' : 'right-0';
  const borderStyle =
    side === 'left'
      ? { borderRight: '1px solid var(--omt-outline-variant)' }
      : { borderLeft: '1px solid var(--omt-outline-variant)' };

  return (
    <PortalOverlay open={open} onClose={onClose} layer="modal" backdrop>
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby={ariaLabelledBy}
        aria-label={ariaLabel}
        data-omt-part="overlay-surface"
        data-side={side}
        className={`omt-drawer-panel fixed inset-y-0 ${edgeClass} flex h-full flex-col overflow-hidden ${widthClassName} ${className}`.trim()}
        style={{
          backgroundColor: 'var(--omt-surface)',
          color: 'var(--omt-on-surface)',
          boxShadow: 'var(--omt-shadow-card)',
          ...borderStyle,
        }}
      >
        {children}
      </aside>
    </PortalOverlay>
  );
}
