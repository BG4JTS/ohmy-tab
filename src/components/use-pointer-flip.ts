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
  const cachedRectsRef = useRef<Map<string, DOMRect> | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const onDragStartRef = useRef(onDragStart);
  onDragStartRef.current = onDragStart;

  const [dragState, setDragState] = useState<PointerFlipDragState>({
    draggedId: null,
    overId: null,
  });

  const registerTile = useCallback((id: string, node: HTMLElement | null) => {
    if (node) {
      tileNodesRef.current.set(id, node);
    } else {
      tileNodesRef.current.delete(id);
    }
  }, []);

  const refreshCachedRects = useCallback(() => {
    const snapshot = new Map<string, DOMRect>();
    for (const [id, el] of tileNodesRef.current.entries()) {
      snapshot.set(id, el.getBoundingClientRect());
    }
    cachedRectsRef.current = snapshot;
    return snapshot;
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
    if (!firstRects || firstRects.size === 0 || prefersReducedMotion()) {
      if (cachedRectsRef.current) {
        refreshCachedRects();
      }
      return;
    }

    const animatedNodes: HTMLElement[] = [];
    const nextCached = cachedRectsRef.current ? new Map<string, DOMRect>() : null;

    for (const [id, el] of tileNodesRef.current.entries()) {
      const first = firstRects.get(id);
      const last = el.getBoundingClientRect();
      if (nextCached) nextCached.set(id, last);
      if (!first) continue;
      const dx = first.left - last.left;
      const dy = first.top - last.top;
      if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) continue;

      el.style.transition = 'none';
      el.style.transform = `translate3d(${dx}px, ${dy}px, 0)`;
      animatedNodes.push(el);
    }

    if (nextCached) {
      cachedRectsRef.current = nextCached;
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
  }, [orderKey, refreshCachedRects]);

  useEffect(() => {
    if (dragState.draggedId && !itemIds.includes(dragState.draggedId)) {
      cleanupRef.current?.();
      setDragState({ draggedId: null, overId: null });
    }
  }, [dragState.draggedId, itemIds]);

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
      let lastSwapAt = 0;
      let lastOverId: string | null = null;
      let resizeObserver: ResizeObserver | null = null;

      const findHitTileId = (clientX: number, clientY: number): string | null => {
        const rects = cachedRectsRef.current ?? refreshCachedRects();
        for (const [candidateId, rect] of rects.entries()) {
          if (candidateId === id) continue;
          const insetX = Math.min(rect.width * 0.12, 16);
          const insetY = Math.min(rect.height * 0.12, 16);
          if (
            clientX >= rect.left + insetX &&
            clientX <= rect.right - insetX &&
            clientY >= rect.top + insetY &&
            clientY <= rect.bottom - insetY
          ) {
            return candidateId;
          }
        }
        return null;
      };

      const invalidateRects = () => {
        if (active) refreshCachedRects();
      };

      const onVisibilityChange = () => {
        if (document.hidden) finish();
      };

      const onPointerMove = (moveEvent: PointerEvent) => {
        const dx = moveEvent.clientX - startX;
        const dy = moveEvent.clientY - startY;

        if (!active) {
          if (Math.hypot(dx, dy) < 6) return;
          active = true;
          refreshCachedRects();
          onDragStartRef.current?.();
          setDragState({ draggedId: id, overId: null });
          window.addEventListener('resize', invalidateRects);
          window.addEventListener('scroll', invalidateRects, {
            passive: true,
            capture: true,
          });
          if (typeof ResizeObserver !== 'undefined') {
            resizeObserver = new ResizeObserver(() => invalidateRects());
            for (const el of tileNodesRef.current.values()) {
              resizeObserver.observe(el);
            }
          }
        }

        const hitId = findHitTileId(moveEvent.clientX, moveEvent.clientY);
        const now = performance.now();
        if (hitId && hitId !== lastSwapTarget && now - lastSwapAt >= 140) {
          lastSwapTarget = hitId;
          lastSwapAt = now;
          reorderWithFlip(id, hitId);
        } else if (!hitId) {
          lastSwapTarget = null;
        }

        if (hitId !== lastOverId) {
          lastOverId = hitId;
          setDragState({ draggedId: id, overId: hitId });
        }
      };

      const finish = () => {
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', finish);
        window.removeEventListener('pointercancel', finish);
        window.removeEventListener('blur', finish);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        window.removeEventListener('resize', invalidateRects);
        window.removeEventListener('scroll', invalidateRects, { capture: true });
        resizeObserver?.disconnect();
        resizeObserver = null;
        cachedRectsRef.current = null;
        cleanupRef.current = null;
        if (active) {
          setDragState({ draggedId: null, overId: null });
        }
      };

      cleanupRef.current?.();
      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', finish);
      window.addEventListener('pointercancel', finish);
      window.addEventListener('blur', finish);
      document.addEventListener('visibilitychange', onVisibilityChange);
      cleanupRef.current = finish;
    },
    [editMode, refreshCachedRects, reorderWithFlip],
  );

  return {
    dragState,
    registerTile,
    handleTilePointerDown,
    reorderWithFlip,
  };
}
