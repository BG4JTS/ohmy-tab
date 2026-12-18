import type { ReactNode } from 'react';
import { PortalOverlay } from './PortalOverlay';

export interface DialogProps {
  open: boolean;
  onClose: () => void;
  ariaLabelledBy?: string;
  ariaLabel?: string;
  maxWidthClassName?: string;
  className?: string;
  children: ReactNode;
}

export function Dialog({
  open,
  onClose,
  ariaLabelledBy,
  ariaLabel,
  maxWidthClassName = 'max-w-lg',
  className = '',
  children,
}: DialogProps) {
  return (
    <PortalOverlay open={open} onClose={onClose} layer="modal" backdrop>
      <div className="pointer-events-none fixed inset-0 flex items-center justify-center p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={ariaLabelledBy}
          aria-label={ariaLabel}
          data-omt-part="overlay-surface"
          className={`omt-dialog-panel omt-overlay-surface pointer-events-auto relative flex max-h-[90dvh] w-full flex-col overflow-hidden ${maxWidthClassName} ${className}`.trim()}
          style={{ borderRadius: 'var(--omt-radius-card)' }}
        >
          {children}
        </div>
      </div>
    </PortalOverlay>
  );
}
