import type { LocalePreference } from '@/i18n/registry';
import { LOCALE_REGISTRY } from '@/i18n/registry';
import type { NoParamMessageKey } from '@/i18n/types';
import type { ColorMode, ThemeParadigm } from '@/themes/types';

export const ONBOARDING_PARADIGM_OPTIONS: readonly {
  id: ThemeParadigm;
  label: string;
  descKey:
    | 'onboarding.step1.paradigm.zen-bento.desc'
    | 'onboarding.step1.paradigm.material-you-m3.desc'
    | 'onboarding.step1.paradigm.terminal-mono.desc';
}[] = [
  {
    id: 'zen-bento',
    label: 'Zen Bento',
    descKey: 'onboarding.step1.paradigm.zen-bento.desc',
  },
  {
    id: 'material-you-m3',
    label: 'Material You (M3)',
    descKey: 'onboarding.step1.paradigm.material-you-m3.desc',
  },
  {
    id: 'terminal-mono',
    label: 'Terminal Mono',
    descKey: 'onboarding.step1.paradigm.terminal-mono.desc',
  },
];

export const ONBOARDING_MODE_OPTIONS: readonly {
  id: ColorMode;
  labelKey:
    | 'onboarding.step1.mode.system'
    | 'onboarding.step1.mode.light'
    | 'onboarding.step1.mode.dark';
}[] = [
  { id: 'system', labelKey: 'onboarding.step1.mode.system' },
  { id: 'light', labelKey: 'onboarding.step1.mode.light' },
  { id: 'dark', labelKey: 'onboarding.step1.mode.dark' },
];

export const ONBOARDING_LOCALE_OPTIONS: readonly {
  value: LocalePreference;
  label: string;
}[] = [
  { value: 'auto', label: 'Auto' },
  { value: 'zh-CN', label: LOCALE_REGISTRY['zh-CN'].nativeLabel },
  { value: 'en-US', label: LOCALE_REGISTRY['en-US'].nativeLabel },
];

export const ONBOARDING_TRICKS: readonly {
  id: 'omnibar' | 'canvas' | 'help';
  titleKey:
    | 'onboarding.step3.trick1.title'
    | 'onboarding.step3.trick2.title'
    | 'onboarding.step3.trick3.title';
  descKey:
    | 'onboarding.step3.trick1.desc'
    | 'onboarding.step3.trick2.desc'
    | 'onboarding.step3.trick3.desc';
}[] = [
  {
    id: 'omnibar',
    titleKey: 'onboarding.step3.trick1.title',
    descKey: 'onboarding.step3.trick1.desc',
  },
  {
    id: 'canvas',
    titleKey: 'onboarding.step3.trick2.title',
    descKey: 'onboarding.step3.trick2.desc',
  },
  {
    id: 'help',
    titleKey: 'onboarding.step3.trick3.title',
    descKey: 'onboarding.step3.trick3.desc',
  },
];

export interface TourStepConfig {
  id: string;
  selector: string | null;
  titleKey: NoParamMessageKey<'help'>;
  descKey: NoParamMessageKey<'help'>;
  preferredSide?: 'top' | 'bottom';
  forceDockReveal?: boolean;
}

export const TOUR_STEPS: readonly TourStepConfig[] = [
  {
    id: 'omnibar',
    selector: '[data-omt-part="omnibar"]',
    titleKey: 'tour.step.omnibar.title',
    descKey: 'tour.step.omnibar.desc',
    preferredSide: 'bottom',
  },
  {
    id: 'grid',
    selector: '[data-omt-part="desktop-grid"]',
    titleKey: 'tour.step.grid.title',
    descKey: 'tour.step.grid.desc',
    preferredSide: 'top',
  },
  {
    id: 'dock',
    selector: '[data-omt-part="dock"]',
    titleKey: 'tour.step.dock.title',
    descKey: 'tour.step.dock.desc',
    preferredSide: 'top',
    forceDockReveal: true,
  },
  {
    id: 'clock',
    selector: '[data-omt-part="hero-clock"]',
    titleKey: 'tour.step.clock.title',
    descKey: 'tour.step.clock.desc',
    preferredSide: 'bottom',
  },
  {
    id: 'finish',
    selector: null,
    titleKey: 'tour.step.finish.title',
    descKey: 'tour.step.finish.desc',
  },
] as const;

export function isTourTargetVisible(selector: string | null): boolean {
  if (!selector) return true;
  if (typeof document === 'undefined') return false;
  const el = document.querySelector(selector);
  if (!(el instanceof HTMLElement)) return false;
  const rect = el.getBoundingClientRect();
  return rect.width > 0 && rect.height > 0;
}

export function resolveActiveTourSteps(
  steps: readonly TourStepConfig[] = TOUR_STEPS,
): TourStepConfig[] {
  const active = steps.filter((step) => {
    if (!step.selector) return true;
    if (step.forceDockReveal && typeof document !== 'undefined') {
      return document.querySelector(step.selector) !== null;
    }
    return isTourTargetVisible(step.selector);
  });
  if (active.length > 0) return active;
  const fallback = steps[steps.length - 1];
  return fallback ? [fallback] : [];
}
