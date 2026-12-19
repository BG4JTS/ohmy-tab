import { useRef } from 'react';
import type { FloatingPoint } from '@/stores/use-style-editor-store';

const INTERACTIVE_TARGET_SELECTOR =
  'button, a, input, select, textarea, [role="button"], [data-no-drag="true"]';

export function useFloatingDrag(
  pos: FloatingPoint,
  setPos: (next: FloatingPoint) => void,
) {
  const dragOffsetRef = useRef<{ dx: number; dy: number } | null>(null);

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest(INTERACTIVE_TARGET_SELECTOR)) {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    dragOffsetRef.current = {
      dx: e.clientX - pos.x,
      dy: e.clientY - pos.y,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragOffsetRef.current) return;
    const maxX = Math.max(16, window.innerWidth - 360);
    const maxY = Math.max(16, window.innerHeight - 120);
    setPos({
      x: Math.max(8, Math.min(maxX, e.clientX - dragOffsetRef.current.dx)),
      y: Math.max(8, Math.min(maxY, e.clientY - dragOffsetRef.current.dy)),
    });
  };

  const endDrag = () => {
    dragOffsetRef.current = null;
  };

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
  };
}
