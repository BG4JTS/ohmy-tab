import {
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useRef,
} from 'react';
import { createPortal } from 'react-dom';

export type OverlayLayer = 'popover' | 'modal' | 'inspector';

const OverlayLayerContext = createContext<OverlayLayer | null>(null);

const escapeStack: Array<{ id: string; onClose: () => void }> = [];

export function useEffectiveOverlayLayer(requested: OverlayLayer): OverlayLayer {
  const parentLayer = useContext(OverlayLayerContext);
  if (
    requested === 'popover' &&
    (parentLayer === 'modal' || parentLayer === 'inspector')
  ) {
    return 'inspector';
  }
  return requested;
}

export interface AnchorRect {
  top: number;
  left: number;
  right: number;
  bottom: number;
  width: number;
  height: number;
}

export interface ClampedPosition {
  top: number;
  left: number;
  maxWidth: number;
  maxHeight: number;
  placement: 'top' | 'bottom';
}

export interface ClampPositionParams {
  anchor?: AnchorRect | null;
  point?: { x: number; y: number } | null;
  panelWidth: number;
  panelHeight: number;
  preferredSide?: 'top' | 'bottom';
  align?: 'start' | 'center' | 'end';
  offset?: number;
  margin?: number;
  viewportWidth?: number;
  viewportHeight?: number;
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

/**
 * Computes viewport-clamped coordinates for popovers and context menus with a
 * minimum 12px safe edge margin so overlays never overflow the viewport.
 */
export function computeClampedPosition({
  anchor,
  point,
  panelWidth,
  panelHeight,
  preferredSide = 'bottom',
  align = 'start',
  offset = 8,
  margin = 12,
  viewportWidth = typeof window !== 'undefined' ? window.innerWidth : 1280,
  viewportHeight = typeof window !== 'undefined' ? window.innerHeight : 800,
}: ClampPositionParams): ClampedPosition {
  const safeMargin = Math.max(margin, 12);
  const maxWidth = Math.max(120, viewportWidth - safeMargin * 2);
  const maxHeight = Math.max(120, viewportHeight - safeMargin * 2);
  const effectiveW = Math.min(Math.max(panelWidth, 0), maxWidth);
  const effectiveH = Math.min(Math.max(panelHeight, 0), maxHeight);

  if (point) {
    const left = clamp(point.x, safeMargin, viewportWidth - safeMargin - effectiveW);
    const spaceBelow = viewportHeight - safeMargin - point.y;
    const placement: 'top' | 'bottom' =
      spaceBelow >= effectiveH || spaceBelow >= point.y - safeMargin ? 'bottom' : 'top';
    const rawTop = placement === 'bottom' ? point.y : point.y - effectiveH;
    const top = clamp(rawTop, safeMargin, viewportHeight - safeMargin - effectiveH);
    return { top, left, maxWidth, maxHeight, placement };
  }

  if (anchor) {
    let rawLeft = anchor.left;
    if (align === 'center') {
      rawLeft = anchor.left + anchor.width / 2 - effectiveW / 2;
    } else if (align === 'end') {
      rawLeft = anchor.right - effectiveW;
    }
    const left = clamp(rawLeft, safeMargin, viewportWidth - safeMargin - effectiveW);

    const spaceBelow = viewportHeight - safeMargin - (anchor.bottom + offset);
    const spaceAbove = anchor.top - offset - safeMargin;
    let placement: 'top' | 'bottom' = preferredSide;
    if (preferredSide === 'bottom') {
      if (spaceBelow < effectiveH && spaceAbove > spaceBelow) {
        placement = 'top';
      }
    } else if (spaceAbove < effectiveH && spaceBelow > spaceAbove) {
      placement = 'bottom';
    }

    const rawTop =
      placement === 'bottom'
        ? anchor.bottom + offset
        : anchor.top - offset - effectiveH;
    const top = clamp(rawTop, safeMargin, viewportHeight - safeMargin - effectiveH);
    const availableMaxHeight =
      placement === 'bottom'
        ? Math.min(maxHeight, Math.max(120, viewportHeight - safeMargin - top))
        : Math.min(maxHeight, Math.max(120, anchor.top - offset - safeMargin));
    return { top, left, maxWidth, maxHeight: availableMaxHeight, placement };
  }

  return {
    top: safeMargin,
    left: safeMargin,
    maxWidth,
    maxHeight,
    placement: preferredSide,
  };
}

export interface PortalOverlayProps {
  open: boolean;
  onClose: () => void;
  layer: OverlayLayer;
  closeOnEscape?: boolean;
  closeOnOutsideClick?: boolean;
  ignoreOutsideRefs?: ReadonlyArray<RefObject<HTMLElement | null>>;
  backdrop?: boolean;
  className?: string;
  children: ReactNode;
}

const LAYER_CLASS: Record<OverlayLayer, string> = {
  popover: 'omt-z-popover',
  modal: 'omt-z-modal',
  inspector: 'omt-z-inspector',
};

export function PortalOverlay({
  open,
  onClose,
  layer,
  closeOnEscape = true,
  closeOnOutsideClick = true,
  ignoreOutsideRefs,
  backdrop = false,
  className = '',
  children,
}: PortalOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const overlayId = useId();
  const effectiveLayer = useEffectiveOverlayLayer(layer);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!open || !closeOnEscape) return;
    const entry = {
      id: overlayId,
      onClose: () => onCloseRef.current(),
    };
    escapeStack.push(entry);
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (event.isComposing || event.keyCode === 229) return;
      const top = escapeStack[escapeStack.length - 1];
      if (!top || top.id !== overlayId) return;
      event.preventDefault();
      event.stopPropagation();
      event.stopImmediatePropagation();
      top.onClose();
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      const idx = escapeStack.findIndex((item) => item.id === overlayId);
      if (idx >= 0) {
        escapeStack.splice(idx, 1);
      }
    };
  }, [open, closeOnEscape, overlayId]);

  useEffect(() => {
    if (!open || !closeOnOutsideClick || backdrop) return;
    const onMouseDown = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (containerRef.current?.contains(target)) return;
      if (ignoreOutsideRefs?.some((ref) => ref.current?.contains(target))) return;
      onCloseRef.current();
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [open, closeOnOutsideClick, backdrop, ignoreOutsideRefs]);

  if (!open || typeof document === 'undefined') {
    return null;
  }

  const layerClass = LAYER_CLASS[effectiveLayer];

  return createPortal(
    <OverlayLayerContext.Provider value={effectiveLayer}>
      {backdrop ? (
        <div
          ref={containerRef}
          className={`fixed inset-0 ${layerClass} ${className}`.trim()}
        >
          <div
            aria-hidden="true"
            className="omt-overlay-backdrop omt-backdrop-scrim fixed inset-0"
            onClick={closeOnOutsideClick ? onClose : undefined}
          />
          {children}
        </div>
      ) : (
        <div ref={containerRef} className={`${layerClass} ${className}`.trim()}>
          {children}
        </div>
      )}
    </OverlayLayerContext.Provider>,
    document.body,
  );
}
