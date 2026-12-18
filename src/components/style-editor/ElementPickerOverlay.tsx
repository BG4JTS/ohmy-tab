import { Crosshair, X } from '@phosphor-icons/react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useI18n } from '@/i18n/use-i18n';
import {
  type PickedElementTarget,
  useStyleEditorStore,
} from '@/stores/use-style-editor-store';
import { isOmtPartId, type OmtPartId } from '@/themes/omt-parts';
import { Button } from '@/ui';

interface HighlightState {
  rect: { top: number; left: number; width: number; height: number };
  target: PickedElementTarget;
}

function extractTargetFromElement(el: Element | null): {
  element: HTMLElement;
  target: PickedElementTarget;
} | null {
  if (!el || !(el instanceof HTMLElement)) return null;
  if (el.closest('[data-omt-chrome="true"], [data-omt-protected="true"]')) {
    return null;
  }

  const partEl = el.closest('[data-omt-part]') as HTMLElement | null;
  if (!partEl) return null;

  const rawPart = partEl.dataset.omtPart ?? '';
  if (!isOmtPartId(rawPart)) return null;

  const itemEl = partEl.closest('[data-omt-item-id]') as HTMLElement | null;
  const widgetEl = partEl.closest('[data-omt-widget-id]') as HTMLElement | null;

  const breadcrumb: OmtPartId[] = [];
  let cursor: HTMLElement | null = partEl;
  while (cursor) {
    const p = cursor.dataset.omtPart;
    if (p && isOmtPartId(p) && !breadcrumb.includes(p)) {
      breadcrumb.unshift(p);
    }
    cursor = cursor.parentElement?.closest('[data-omt-part]') as HTMLElement | null;
  }

  return {
    element: partEl,
    target: {
      part: rawPart,
      itemId: itemEl?.dataset.omtItemId || undefined,
      widgetId: widgetEl?.dataset.omtWidgetId || undefined,
      breadcrumb,
    },
  };
}

export function ElementPickerOverlay() {
  const { t } = useI18n('style-editor');
  const pickerActive = useStyleEditorStore((s) => s.pickerActive);
  const stopPicker = useStyleEditorStore((s) => s.stopPicker);
  const selectPickedTarget = useStyleEditorStore((s) => s.selectPickedTarget);

  const [highlight, setHighlight] = useState<HighlightState | null>(null);

  useEffect(() => {
    if (!pickerActive) {
      setHighlight(null);
      return;
    }

    const handleMove = (event: PointerEvent) => {
      const hit = document.elementFromPoint(event.clientX, event.clientY);
      const resolved = extractTargetFromElement(hit);
      if (!resolved) {
        setHighlight(null);
        return;
      }
      const r = resolved.element.getBoundingClientRect();
      setHighlight({
        rect: { top: r.top, left: r.left, width: r.width, height: r.height },
        target: resolved.target,
      });
    };

    const handleClick = (event: MouseEvent) => {
      const targetEl = event.target as Element | null;
      if (targetEl?.closest('[data-omt-chrome="true"]')) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();

      const hit = document.elementFromPoint(event.clientX, event.clientY) ?? targetEl;
      const resolved = extractTargetFromElement(hit);
      if (resolved) {
        selectPickedTarget(resolved.target);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        stopPicker();
      }
    };

    window.addEventListener('pointermove', handleMove, true);
    window.addEventListener('click', handleClick, true);
    window.addEventListener('keydown', handleKeyDown, true);

    return () => {
      window.removeEventListener('pointermove', handleMove, true);
      window.removeEventListener('click', handleClick, true);
      window.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [pickerActive, selectPickedTarget, stopPicker]);

  if (!pickerActive || typeof document === 'undefined') return null;

  return createPortal(
    <div
      data-omt-chrome="true"
      className="pointer-events-none fixed inset-0 omt-z-inspector"
    >
      {/* Top guidance pill */}
      <div
        data-omt-chrome="true"
        className="pointer-events-auto fixed top-3 left-1/2 flex -translate-x-1/2 items-center gap-2.5 rounded-full border px-3.5 py-1.5 shadow-lg"
        style={{
          backgroundColor: 'var(--omt-surface-high)',
          color: 'var(--omt-on-surface)',
          borderColor: 'var(--omt-primary)',
        }}
      >
        <Crosshair
          size={15}
          style={{ color: 'var(--omt-primary)' }}
          aria-hidden="true"
        />
        <span className="text-xs font-medium">{t('styleEditor.picker.banner')}</span>
        <Button size="sm" variant="ghost" onClick={stopPicker}>
          <X size={12} aria-hidden="true" />
          {t('styleEditor.picker.cancel')}
        </Button>
      </div>

      {/* Hover dashed bounding box + semantic pill */}
      {highlight ? (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed rounded-lg border-2 border-dashed transition-transform duration-75"
          style={{
            top: `${highlight.rect.top}px`,
            left: `${highlight.rect.left}px`,
            width: `${highlight.rect.width}px`,
            height: `${highlight.rect.height}px`,
            borderColor: 'var(--omt-primary)',
            backgroundColor: 'var(--omt-primary-container)',
          }}
        >
          <span
            className="absolute -top-6 left-0 whitespace-nowrap rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold shadow-sm"
            style={{
              backgroundColor: 'var(--omt-primary)',
              color: 'var(--omt-on-primary)',
            }}
          >
            {highlight.target.part}
            {highlight.target.widgetId ? ` · ${highlight.target.widgetId}` : ''}
            {highlight.target.itemId ? ` #${highlight.target.itemId}` : ''}
          </span>
        </div>
      ) : null}
    </div>,
    document.body,
  );
}
