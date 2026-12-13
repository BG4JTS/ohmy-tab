import {
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';

export interface UsePointerFlipOptions {
  itemIds: readonly string[];
  editMode: boolean;
  onReorder: (sourceId: string, targetId: string) => void;
  onDragStart?: () => void;
}

export interface PointerFlipDragState {
  draggedId: string | null;
  overId: string | null;
  offsetX: number;
  offsetY: number;
}

function isInteractiveTarget(target: EventTarget | null, editMode: boolean): boolean {
  if (!(target instanceof Element)) return false;
  if (editMode) {
    return Boolean(target.closest('button, input, textarea, select'));
  }
  return Boolean(
    target.closest('button, a, input, textarea, select, [contenteditable="true"]'),
  );
}

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Lightweight Pointer Events + FLIP (`First, Last, Invert, Play`) grid reorder hook.
 * Replaces native HTML5 drag bitmaps and jarring CSS grid teleports with smooth
 * GPU-composited `transform` animations while respecting `prefers-reduced-motion`.
 */
export function usePointerFlip({
  itemIds,
  editMode,
  onReorder,
  onDragStart,
}: UsePointerFlipOptions) {
  const tileNodesRef = useRef(new Map<string, HTMLElement>());
  const prevRectsRef = useRef<Map<string, DOMRect> | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);

  const [dragState, setDragState] = useState<PointerFlipDragState>({
    draggedId: null,
    overId: null,
    offsetX: 0,
    offsetY: 0,
  });

  const registerTile = useCallback((id: string, node: HTMLElement | null) => {
    if (node) {
      tileNodesRef.current.set(id, node);
    } else {
      tileNodesRef.current.delete(id);
    }
  }, []);

  const captureFirstRects = useCallback(() => {
    if (prefersReducedMotion()) {
      prevRectsRef.current = null;
      return;
    }
    const snapshot = new Map<string, DOMRect>();
    for (const [id, el] of tileNodesRef.current.entries()) {
      snapshot.set(id, el.getBoundingClientRect());
    }
    prevRectsRef.current = snapshot;
  }, []);

  const reorderWithFlip = useCallback(
    (sourceId: string, targetId: string) => {
      if (sourceId === targetId) return;
      captureFirstRects();
      onReorder(sourceId, targetId);
    },
    [captureFirstRects, onReorder],
  );

  const orderKey = itemIds.join('|');

  // biome-ignore lint/correctness/useExhaustiveDependencies: FLIP runs specifically when item order changes
  useLayoutEffect(() => {
    const firstRects = prevRectsRef.current;
    prevRectsRef.current = null;
    if (!firstRects || firstRects.size === 0 || prefersReducedMotion()) return;

    const animatedNodes: HTMLElement[] = [];

    for (const [id, el] of tileNodesRef.current.entries()) {
      const first = firstRects.get(id);
      if (!first) continue;
      const last = el.getBoundingClientRect();
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;

      el.style.transition = 'none';
      el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      animatedNodes.push(el);
    }

    if (animatedNodes.length === 0) return;

    // Force single layout flush before playing back to identity transform
    void document.body.offsetHeight;

    const rafId = window.requestAnimationFrame(() => {
      for (const el of animatedNodes) {
        el.style.transition = 'transform var(--omt-duration) var(--omt-ease)';
        el.style.transform = '';
      }
    });

    const timerId = window.setTimeout(() => {
      for (const el of animatedNodes) {
        el.style.transition = '';
        el.style.transform = '';
      }
    }, 360);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(timerId);
    };
  }, [orderKey]);

  useEffect(() => {
    return () => {
      cleanupRef.current?.();
    };
  }, []);

  const handleTilePointerDown = useCallback(
    (id: string, event: ReactPointerEvent<HTMLElement>) => {
      if (!editMode || event.button !== 0) return;
      if (isInteractiveTarget(event.target, editMode)) return;

      const startX = event.clientX;
      const startY = event.clientY;
      let active = false;
      let lastSwapTarget: string | null = null;

      const findHitTileId = (clientX: number, clientY: number): string | null => {
        for (const [candidateId, el] of tileNodesRef.current.entries()) {
          if (candidateId === id) continue;
          const rect = el.getBoundingClientRect();
          if (
            clientX >= rect.left &&
            clientX <= rect.right &&
            clientY >= rect.top &&
            clientY <= rect.bottom
          ) {
            return candidateId;
          }
        }
        return null;
      };

      const onPointerMove = (moveEvent: PointerEvent) => {
        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;

        if (!active) {
          if (Math.hypot(dx, dy) < 6) return;
          active = true;
          onDragStart?.();
        }

        const hitId = findHitTileId(moveEvent.clientX, moveEvent.clientY);
        if (hitId && hitId !== lastSwapTarget) {
          lastSwapTarget = hitId;
          reorderWithFlip(id, hitId);
        } else if (!hitId) {
          lastSwapTarget = null;
        }

        setDragState({
          draggedId: id,
          overId: hitId,
          offsetX: dx,
          offsetY: dy,
        });
      };

      const finish = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', finish);
        window.removeEventListener('pointercancel', finish);
        cleanupRef.current = null;
        if (active) {
          setDragState({ draggedId: null, overId: null, offsetX: 0, offsetY: 0 });
        }
      };

      cleanupRef.current?.();
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', finish);
      window.addEventListener('pointercancel', finish);
      cleanupRef.current = finish;
    },
    [editMode, onDragStart, reorderWithFlip],
  );

  return {
    dragState,
    registerTile,
    handleTilePointerDown,
    reorderWithFlip,
  };
}
