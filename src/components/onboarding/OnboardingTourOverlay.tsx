import { ArrowLeft, ArrowRight, X } from '@phosphor-icons/react';
import { useCallback, useEffect, useId, useMemo, useState } from 'react';
import { getExtensionVersion } from '@/components/debug/debug-diagnostics';
import { useI18n } from '@/i18n/use-i18n';
import { Badge, Button, IconButton, Surface } from '@/ui';
import {
  type AnchorRect,
  computeClampedPosition,
  PortalOverlay,
} from '@/ui/PortalOverlay';
import { markTourCompleted } from '@/utils/onboarding-storage';
import { resolveActiveTourSteps } from './onboarding-steps';

export interface OnboardingTourOverlayProps {
  onClose: () => void;
}

const CARD_WIDTH = 340;
const CARD_HEIGHT = 178;
const HIGHLIGHT_PAD = 6;

export default function OnboardingTourOverlay({ onClose }: OnboardingTourOverlayProps) {
  const { t } = useI18n('help');
  const titleId = useId();
  const [index, setIndex] = useState(0);
  const [anchorRect, setAnchorRect] = useState<AnchorRect | null>(null);

  const steps = useMemo(() => resolveActiveTourSteps(), []);
  const fallbackStep = steps[0] ?? {
    id: 'finish',
    selector: null,
    titleKey: 'tour.step.finish.title' as const,
    descKey: 'tour.step.finish.desc' as const,
  };
  const currentStep =
    steps[Math.min(index, Math.max(0, steps.length - 1))] ?? fallbackStep;
  const isFirst = index === 0;
  const isLast = index >= steps.length - 1;

  const finishTour = useCallback(() => {
    markTourCompleted(getExtensionVersion());
    onClose();
  }, [onClose]);

  const measure = useCallback(() => {
    if (!currentStep.selector || typeof document === 'undefined') {
      setAnchorRect(null);
      return;
    }
    const el = document.querySelector(currentStep.selector);
    if (!(el instanceof HTMLElement)) {
      setAnchorRect(null);
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) {
      setAnchorRect(null);
      return;
    }
    setAnchorRect({
      top: rect.top,
      left: rect.left,
      right: rect.right,
      bottom: rect.bottom,
      width: rect.width,
      height: rect.height,
    });
  }, [currentStep.selector]);

  useEffect(() => {
    if (!currentStep.forceDockReveal || typeof window === 'undefined') return;
    window.dispatchEvent(
      new CustomEvent('omt:dock-force-reveal', { detail: { active: true } }),
    );
    return () => {
      window.dispatchEvent(
        new CustomEvent('omt:dock-force-reveal', { detail: { active: false } }),
      );
    };
  }, [currentStep.forceDockReveal]);

  useEffect(() => {
    let rafId = 0;
    const schedule = () => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(measure);
    };
    schedule();
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, true);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule, true);
    };
  }, [measure]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        finishTour();
      } else if (event.key === 'ArrowRight' || event.key === 'Enter') {
        event.preventDefault();
        if (isLast) finishTour();
        else setIndex((i) => Math.min(steps.length - 1, i + 1));
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        setIndex((i) => Math.max(0, i - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [finishTour, isLast, steps.length]);

  const cardPos = useMemo(() => {
    if (!anchorRect) return null;
    return computeClampedPosition({
      anchor: anchorRect,
      panelWidth: CARD_WIDTH,
      panelHeight: CARD_HEIGHT,
      preferredSide: currentStep.preferredSide ?? 'bottom',
      align: 'center',
      offset: 16,
      margin: 12,
    });
  }, [anchorRect, currentStep.preferredSide]);

  return (
    <PortalOverlay
      open
      onClose={finishTour}
      layer="modal"
      closeOnOutsideClick={false}
      className="fixed inset-0"
    >
      <div
        className="fixed inset-0"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
      >
        {anchorRect ? (
          <div
            aria-hidden="true"
            className="pointer-events-none fixed z-0 rounded-2xl transition-transform duration-200"
            style={{
              top: Math.max(4, anchorRect.top - HIGHLIGHT_PAD),
              left: Math.max(4, anchorRect.left - HIGHLIGHT_PAD),
              width: anchorRect.width + HIGHLIGHT_PAD * 2,
              height: anchorRect.height + HIGHLIGHT_PAD * 2,
              border: '2px solid var(--omt-primary)',
              boxShadow: '0 0 0 9999px var(--omt-scrim)',
            }}
          />
        ) : (
          <div aria-hidden="true" className="omt-backdrop-scrim fixed inset-0 z-0" />
        )}

        <Surface
          variant="high"
          rounded="card"
          className="omt-overlay-surface fixed z-10 flex flex-col gap-3 p-4"
          style={
            cardPos
              ? {
                  top: cardPos.top,
                  left: cardPos.left,
                  width: `min(${CARD_WIDTH}px, calc(100vw - 24px))`,
                }
              : {
                  top: '50%',
                  left: '50%',
                  transform: 'translate(-50%, -50%)',
                  width: `min(${CARD_WIDTH}px, calc(100vw - 24px))`,
                }
          }
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Badge tone="primary" size="sm">
                {t('tour.stepOf', { current: index + 1, total: steps.length })}
              </Badge>
              <h3 id={titleId} className="text-sm font-semibold">
                {t(currentStep.titleKey)}
              </h3>
            </div>
            <IconButton
              size="sm"
              variant="ghost"
              pill
              aria-label={t('tour.skip')}
              onClick={finishTour}
            >
              <X size={14} weight="bold" aria-hidden="true" />
            </IconButton>
          </div>

          <p
            className="text-xs leading-relaxed"
            style={{ color: 'var(--omt-on-surface-variant)' }}
          >
            {t(currentStep.descKey)}
          </p>

          <div className="flex items-center justify-between gap-2 pt-1">
            <Button variant="ghost" size="sm" pill onClick={finishTour}>
              {t('tour.skip')}
            </Button>
            <div className="flex items-center gap-1.5">
              {!isFirst ? (
                <Button
                  variant="secondary"
                  size="sm"
                  pill
                  onClick={() => setIndex((i) => Math.max(0, i - 1))}
                >
                  <ArrowLeft size={13} aria-hidden="true" />
                  {t('tour.back')}
                </Button>
              ) : null}
              <Button
                variant="primary"
                size="sm"
                pill
                onClick={() => {
                  if (isLast) finishTour();
                  else setIndex((i) => Math.min(steps.length - 1, i + 1));
                }}
              >
                {isLast ? t('tour.done') : t('tour.next')}
                {!isLast ? <ArrowRight size={13} aria-hidden="true" /> : null}
              </Button>
            </div>
          </div>
        </Surface>
      </div>
    </PortalOverlay>
  );
}
