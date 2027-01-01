import {
  type CSSProperties,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { OmtPartId } from '@/themes/omt-parts';
import {
  type ClampedPosition,
  computeClampedPosition,
  type OverlayLayer,
  PortalOverlay,
  useEffectiveOverlayLayer,
} from './PortalOverlay';

export interface PopoverProps {
  open: boolean;
  onClose: () => void;
  anchorRef: RefObject<HTMLElement | null>;
  side?: 'top' | 'bottom';
  align?: 'start' | 'center' | 'end';
  offset?: number;
  matchAnchorWidth?: boolean;
  ariaLabel?: string;
  role?: 'dialog' | 'listbox' | 'menu';
  layer?: OverlayLayer;
  dataPart?: OmtPartId;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

export function Popover({
  open,
  onClose,
  anchorRef,
  side = 'bottom',
  align = 'start',
  offset = 8,
  matchAnchorWidth = false,
  ariaLabel,
  role = 'dialog',
  layer = 'popover',
  dataPart = 'overlay-surface',
  className = '',
  style,
  children,
}: PopoverProps) {
  const effectiveLayer = useEffectiveOverlayLayer(layer);
  const panelLayerClass =
    effectiveLayer === 'inspector'
      ? 'omt-z-inspector'
      : effectiveLayer === 'modal'
        ? 'omt-z-modal'
        : 'omt-z-popover';
  const panelRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<ClampedPosition>({
    top: 12,
    left: 12,
    maxWidth: 420,
    maxHeight: 480,
    placement: side,
  });
  const [anchorWidth, setAnchorWidth] = useState<number | null>(null);

  const reposition = useCallback(() => {
    const anchorEl = anchorRef.current;
    const panelEl = panelRef.current;
    if (!anchorEl || !panelEl) return;
    const anchorRect = anchorEl.getBoundingClientRect();
    const panelRect = panelEl.getBoundingClientRect();
    const targetWidth = matchAnchorWidth ? anchorRect.width : panelRect.width || 260;
    const targetHeight = panelRect.height || 180;

    setAnchorWidth(anchorRect.width);
    setPos(
      computeClampedPosition({
        anchor: anchorRect,
        panelWidth: targetWidth,
        panelHeight: targetHeight,
        preferredSide: side,
        align,
        offset,
      }),
    );
  }, [anchorRef, align, matchAnchorWidth, offset, side]);

  useLayoutEffect(() => {
    if (!open) return;
    reposition();
  }, [open, reposition]);

  useEffect(() => {
    if (!open) return;
    window.addEventListener('resize', reposition);
    window.addEventListener('scroll', reposition, true);
    return () => {
      window.removeEventListener('resize', reposition);
      window.removeEventListener('scroll', reposition, true);
    };
  }, [open, reposition]);

  const panelProps = {
    ref: panelRef,
    'aria-label': ariaLabel,
    'data-omt-part': dataPart,
    'data-placement': pos.placement,
    className:
      `omt-popover-panel omt-overlay-surface ${panelLayerClass} omt-scroll fixed overflow-y-auto ${className}`.trim(),
    style: {
      top: pos.top,
      left: pos.left,
      maxWidth: pos.maxWidth,
      maxHeight: pos.maxHeight,
      ...(matchAnchorWidth && anchorWidth
        ? { width: Math.min(anchorWidth, pos.maxWidth) }
        : {}),
      borderRadius: 'var(--omt-radius-card)',
      ...style,
    },
  };

  return (
    <PortalOverlay
      open={open}
      onClose={onClose}
      layer={effectiveLayer}
      ignoreOutsideRefs={[anchorRef]}
    >
      {role === 'menu' ? (
        <div role="menu" {...panelProps}>
          {children}
        </div>
      ) : role === 'listbox' ? (
        <div role="listbox" {...panelProps}>
          {children}
        </div>
      ) : (
        <div role="dialog" {...panelProps}>
          {children}
        </div>
      )}
    </PortalOverlay>
  );
}
