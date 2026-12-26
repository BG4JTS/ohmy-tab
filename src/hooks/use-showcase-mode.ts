import { useCallback, useEffect, useRef, useState } from 'react';
import {
  matchShortcutEvent,
  resolveShortcutBinding,
} from '@/commands/shortcut-matcher';
import {
  DEFAULT_WALLPAPER_SHOWCASE,
  type WallpaperShowcaseConfig,
} from '@/schemas/dotfiles-defaults';
import { useSettingsStore } from '@/stores/use-settings-store';

export type ShowcaseTrigger = 'manual' | 'idle' | 'quick-look' | 'dblclick' | 'hotkey';
export type ShowcaseVisualMode = 'minimal-clock' | 'pure-canvas' | 'mist-fade';

const SHOWCASE_MOUSE_DEADZONE_PX = 12;
export const SHOWCASE_SPACE_HOLD_MS = 350;

export interface UseShowcaseModeOptions {
  isEditMode?: boolean;
  hasOpenModal?: boolean;
  onTypeaheadChar?: (char: string) => void;
}

export interface UseShowcaseModeReturn {
  active: boolean;
  locked: boolean;
  trigger: ShowcaseTrigger | null;
  visualMode: ShowcaseVisualMode;
  config: WallpaperShowcaseConfig;
  enterShowcase: (trigger?: ShowcaseTrigger) => void;
  exitShowcase: () => void;
  toggleShowcaseLock: () => void;
  setVisualMode: (mode: ShowcaseVisualMode) => void;
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!target || !(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return target.isContentEditable;
}

function isModalPresentInDom(): boolean {
  if (typeof document === 'undefined') return false;
  return Boolean(
    document.querySelector('[role="dialog"][aria-modal="true"], [role="dialog"]'),
  );
}

function isBlankDesktopTarget(target: EventTarget | null): boolean {
  if (!target || !(target instanceof Element)) return false;
  if (
    target.closest(
      'button, a, input, textarea, select, [role="dialog"], [data-omt-widget="true"], [data-omt-chrome="true"], [data-omt-part="omnibar"], [data-omt-part="dock"]',
    )
  ) {
    return false;
  }
  return true;
}

function deriveInitialVisualMode(cfg: WallpaperShowcaseConfig): ShowcaseVisualMode {
  if (cfg.hideClock) return 'pure-canvas';
  return 'minimal-clock';
}

export function useShowcaseMode(
  options: UseShowcaseModeOptions = {},
): UseShowcaseModeReturn {
  const persistedConfig = useSettingsStore(
    (s) => s.wallpaper.showcase ?? DEFAULT_WALLPAPER_SHOWCASE,
  );
  const config: WallpaperShowcaseConfig = {
    ...DEFAULT_WALLPAPER_SHOWCASE,
    ...persistedConfig,
  };

  const [active, setActive] = useState(false);
  const [locked, setLocked] = useState(false);
  const [trigger, setTrigger] = useState<ShowcaseTrigger | null>(null);
  const [visualMode, setVisualMode] = useState<ShowcaseVisualMode>(() =>
    deriveInitialVisualMode(config),
  );

  const activeRef = useRef(active);
  activeRef.current = active;
  const lockedRef = useRef(locked);
  lockedRef.current = locked;
  const triggerRef = useRef(trigger);
  triggerRef.current = trigger;
  const anchorPosRef = useRef<{ x: number; y: number } | null>(null);
  const spaceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const idleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const enterShowcase = useCallback((nextTrigger: ShowcaseTrigger = 'manual') => {
    anchorPosRef.current = null;
    setActive(true);
    setTrigger(nextTrigger);
    setLocked(nextTrigger === 'hotkey');
  }, []);

  const exitShowcase = useCallback(() => {
    anchorPosRef.current = null;
    setActive(false);
    setLocked(false);
    setTrigger(null);
  }, []);

  const toggleShowcaseLock = useCallback(() => {
    if (activeRef.current && lockedRef.current) {
      exitShowcase();
    } else {
      enterShowcase('hotkey');
    }
  }, [enterShowcase, exitShowcase]);

  // Sync <html> data attributes for showcase.css 420ms M3 Emphasized Decelerate transitions
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (active) {
      root.dataset.omtShowcase = 'true';
      root.dataset.omtShowcaseVisual = visualMode;
    } else {
      delete root.dataset.omtShowcase;
      delete root.dataset.omtShowcaseVisual;
    }
    return () => {
      delete root.dataset.omtShowcase;
      delete root.dataset.omtShowcaseVisual;
    };
  }, [active, visualMode]);

  // Smart idle timer (visible + not typing + no modal + not in edit mode)
  useEffect(() => {
    const idleSecs = config.autoIdleSeconds;
    if (!config.enabled || idleSecs <= 0) return;

    const resetIdleTimer = () => {
      if (idleTimerRef.current !== null) {
        clearTimeout(idleTimerRef.current);
      }
      idleTimerRef.current = setTimeout(() => {
        if (
          activeRef.current ||
          options.isEditMode ||
          options.hasOpenModal ||
          document.visibilityState !== 'visible' ||
          isEditableElement(document.activeElement) ||
          isModalPresentInDom()
        ) {
          return;
        }
        enterShowcase('idle');
      }, idleSecs * 1000);
    };

    resetIdleTimer();
    const events: Array<keyof WindowEventMap> = [
      'pointermove',
      'pointerdown',
      'keydown',
      'wheel',
    ];
    for (const ev of events) {
      window.addEventListener(ev, resetIdleTimer, { passive: true });
    }
    document.addEventListener('visibilitychange', resetIdleTimer);

    return () => {
      if (idleTimerRef.current !== null) {
        clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
      for (const ev of events) {
        window.removeEventListener(ev, resetIdleTimer);
      }
      document.removeEventListener('visibilitychange', resetIdleTimer);
    };
  }, [
    config.enabled,
    config.autoIdleSeconds,
    options.isEditMode,
    options.hasOpenModal,
    enterShowcase,
  ]);

  // Double-click blank desktop, long-press Space (>= 350ms Quick Look), Alt+W lock,
  // 12px mouse deadzone exit, and first-char typing passthrough to OmniBar
  useEffect(() => {
    const onDblClick = (e: MouseEvent) => {
      if (options.isEditMode || options.hasOpenModal || isModalPresentInDom()) return;
      if (!isBlankDesktopTarget(e.target)) return;
      if (activeRef.current) {
        exitShowcase();
      } else {
        enterShowcase('dblclick');
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const showcaseBinding = resolveShortcutBinding(
        'view.toggleShowcase',
        useSettingsStore.getState().shortcuts,
      );
      if (matchShortcutEvent(e, showcaseBinding)) {
        e.preventDefault();
        toggleShowcaseLock();
        return;
      }

      if (activeRef.current) {
        if (e.key === 'Escape') {
          e.preventDefault();
          exitShowcase();
          return;
        }
        // Keep Quick Look active while Space is held (ignore OS key auto-repeat)
        if (triggerRef.current === 'quick-look' && e.code === 'Space') {
          e.preventDefault();
          return;
        }
        // First-char typing passthrough in auto-idle showcase -> focus OmniBar
        if (
          !lockedRef.current &&
          config.exitOnKeyPress &&
          !e.repeat &&
          e.key.length === 1 &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey
        ) {
          const wasIdle = triggerRef.current === 'idle';
          exitShowcase();
          if (wasIdle) {
            options.onTypeaheadChar?.(e.key);
            const omniInput = document.querySelector<HTMLInputElement>(
              '[data-omt-part="omnibar"] input, input[type="search"]',
            );
            if (omniInput) {
              omniInput.focus();
            }
            window.dispatchEvent(
              new CustomEvent('omt:showcase-typeahead', { detail: { char: e.key } }),
            );
          }
          return;
        }
      } else {
        // Long-press Space (>= 350ms) Quick Look
        if (
          e.code === 'Space' &&
          !e.repeat &&
          !e.ctrlKey &&
          !e.metaKey &&
          !e.altKey &&
          !options.isEditMode &&
          !options.hasOpenModal &&
          !isEditableElement(e.target) &&
          !isModalPresentInDom()
        ) {
          if (spaceTimerRef.current !== null) clearTimeout(spaceTimerRef.current);
          spaceTimerRef.current = setTimeout(() => {
            spaceTimerRef.current = null;
            if (!activeRef.current) {
              enterShowcase('quick-look');
            }
          }, SHOWCASE_SPACE_HOLD_MS);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        if (spaceTimerRef.current !== null) {
          clearTimeout(spaceTimerRef.current);
          spaceTimerRef.current = null;
        }
        if (activeRef.current && triggerRef.current === 'quick-look') {
          exitShowcase();
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!activeRef.current || lockedRef.current || !config.exitOnPointerMove) return;
      if (triggerRef.current === 'quick-look') return;
      if (!anchorPosRef.current) {
        anchorPosRef.current = { x: e.clientX, y: e.clientY };
        return;
      }
      const dx = e.clientX - anchorPosRef.current.x;
      const dy = e.clientY - anchorPosRef.current.y;
      if (Math.hypot(dx, dy) >= SHOWCASE_MOUSE_DEADZONE_PX) {
        exitShowcase();
      }
    };

    window.addEventListener('dblclick', onDblClick);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('pointermove', onPointerMove, { passive: true });

    return () => {
      if (spaceTimerRef.current !== null) {
        clearTimeout(spaceTimerRef.current);
        spaceTimerRef.current = null;
      }
      window.removeEventListener('dblclick', onDblClick);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('pointermove', onPointerMove);
    };
  }, [
    config.exitOnKeyPress,
    config.exitOnPointerMove,
    options.isEditMode,
    options.hasOpenModal,
    options.onTypeaheadChar,
    enterShowcase,
    exitShowcase,
    toggleShowcaseLock,
  ]);

  return {
    active,
    locked,
    trigger,
    visualMode,
    config,
    enterShowcase,
    exitShowcase,
    toggleShowcaseLock,
    setVisualMode,
  };
}
