import type { StyleTokenVar } from './types';

export type StyleControlKind = 'range' | 'color' | 'select' | 'text';

export type StyleControlGroupId =
  | 'omnibar'
  | 'clock'
  | 'cards-grid'
  | 'dock-motion'
  | 'colors-typography';

export interface StyleControlOption {
  value: string;
  label: string;
}

export interface StyleControlDescriptor {
  token: StyleTokenVar;
  labelKey: string;
  kind: StyleControlKind;
  unit?: string;
  min?: number;
  max?: number;
  step?: number;
  placeholder?: string;
  options?: readonly StyleControlOption[];
  /** Paired background/foreground token used to evaluate WCAG AA contrast. */
  contrastAgainstToken?: StyleTokenVar;
  largeText?: boolean;
  defaultValue: string;
}

export interface StyleControlGroup {
  id: StyleControlGroupId;
  titleKey: string;
  controls: readonly StyleControlDescriptor[];
}

export const STYLE_CONTROL_GROUPS: readonly StyleControlGroup[] = [
  {
    id: 'omnibar',
    titleKey: 'styleEditor.group.omnibar',
    controls: [
      {
        token: '--omt-omnibar-radius',
        labelKey: 'styleEditor.ctrl.omnibarRadius',
        kind: 'range',
        unit: 'px',
        min: 0,
        max: 48,
        step: 1,
        defaultValue: '12px',
      },
      {
        token: '--omt-omnibar-max-width',
        labelKey: 'styleEditor.ctrl.omnibarMaxWidth',
        kind: 'range',
        unit: 'px',
        min: 360,
        max: 960,
        step: 8,
        defaultValue: '672px',
      },
      {
        token: '--omt-omnibar-blur',
        labelKey: 'styleEditor.ctrl.omnibarBlur',
        kind: 'range',
        unit: 'px',
        min: 0,
        max: 40,
        step: 1,
        defaultValue: '14px',
      },
      {
        token: '--omt-omnibar-border-width',
        labelKey: 'styleEditor.ctrl.omnibarBorderWidth',
        kind: 'range',
        unit: 'px',
        min: 0,
        max: 4,
        step: 1,
        defaultValue: '1px',
      },
      {
        token: '--omt-omnibar-font-size',
        labelKey: 'styleEditor.ctrl.omnibarFontSize',
        kind: 'range',
        unit: 'px',
        min: 12,
        max: 24,
        step: 1,
        defaultValue: '15px',
      },
      {
        token: '--omt-omnibar-bg',
        labelKey: 'styleEditor.ctrl.omnibarBg',
        kind: 'color',
        contrastAgainstToken: '--omt-on-surface',
        defaultValue: '#232a30',
      },
    ],
  },
  {
    id: 'clock',
    titleKey: 'styleEditor.group.clock',
    controls: [
      {
        token: '--omt-clock-size',
        labelKey: 'styleEditor.ctrl.clockSize',
        kind: 'range',
        unit: 'px',
        min: 36,
        max: 128,
        step: 2,
        defaultValue: '68px',
      },
      {
        token: '--omt-clock-weight',
        labelKey: 'styleEditor.ctrl.clockWeight',
        kind: 'select',
        options: [
          { value: '200', label: '200 Thin' },
          { value: '300', label: '300 Light' },
          { value: '400', label: '400 Regular' },
          { value: '600', label: '600 SemiBold' },
          { value: '700', label: '700 Bold' },
        ],
        defaultValue: '300',
      },
      {
        token: '--omt-clock-letter-spacing',
        labelKey: 'styleEditor.ctrl.clockTracking',
        kind: 'range',
        unit: 'em',
        min: -0.08,
        max: 0.16,
        step: 0.01,
        defaultValue: '-0.02em',
      },
      {
        token: '--omt-clock-meta-size',
        labelKey: 'styleEditor.ctrl.clockMetaSize',
        kind: 'range',
        unit: 'px',
        min: 11,
        max: 24,
        step: 1,
        defaultValue: '14px',
      },
      {
        token: '--omt-clock-color',
        labelKey: 'styleEditor.ctrl.clockColor',
        kind: 'color',
        contrastAgainstToken: '--omt-bg',
        largeText: true,
        defaultValue: '#f1f5f4',
      },
    ],
  },
  {
    id: 'cards-grid',
    titleKey: 'styleEditor.group.cardsGrid',
    controls: [
      {
        token: '--omt-card-radius',
        labelKey: 'styleEditor.ctrl.cardRadius',
        kind: 'range',
        unit: 'px',
        min: 0,
        max: 40,
        step: 1,
        defaultValue: '16px',
      },
      {
        token: '--omt-card-blur',
        labelKey: 'styleEditor.ctrl.cardBlur',
        kind: 'range',
        unit: 'px',
        min: 0,
        max: 40,
        step: 1,
        defaultValue: '14px',
      },
      {
        token: '--omt-card-border-width',
        labelKey: 'styleEditor.ctrl.cardBorderWidth',
        kind: 'range',
        unit: 'px',
        min: 0,
        max: 4,
        step: 1,
        defaultValue: '1px',
      },
      {
        token: '--omt-card-padding',
        labelKey: 'styleEditor.ctrl.cardPadding',
        kind: 'range',
        unit: 'px',
        min: 8,
        max: 32,
        step: 2,
        defaultValue: '16px',
      },
      {
        token: '--omt-grid-gap',
        labelKey: 'styleEditor.ctrl.gridGap',
        kind: 'range',
        unit: 'px',
        min: 6,
        max: 32,
        step: 2,
        defaultValue: '16px',
      },
      {
        token: '--omt-grid-row-height',
        labelKey: 'styleEditor.ctrl.gridRowHeight',
        kind: 'range',
        unit: 'px',
        min: 88,
        max: 168,
        step: 4,
        defaultValue: '120px',
      },
      {
        token: '--omt-app-icon-size',
        labelKey: 'styleEditor.ctrl.appIconSize',
        kind: 'range',
        unit: 'px',
        min: 40,
        max: 76,
        step: 2,
        defaultValue: '56px',
      },
      {
        token: '--omt-app-icon-radius',
        labelKey: 'styleEditor.ctrl.appIconRadius',
        kind: 'range',
        unit: '%',
        min: 0,
        max: 50,
        step: 2,
        defaultValue: '24%',
      },
    ],
  },
  {
    id: 'dock-motion',
    titleKey: 'styleEditor.group.dockMotion',
    controls: [
      {
        token: '--omt-dock-radius',
        labelKey: 'styleEditor.ctrl.dockRadius',
        kind: 'range',
        unit: 'px',
        min: 0,
        max: 48,
        step: 1,
        defaultValue: '16px',
      },
      {
        token: '--omt-dock-blur',
        labelKey: 'styleEditor.ctrl.dockBlur',
        kind: 'range',
        unit: 'px',
        min: 0,
        max: 40,
        step: 1,
        defaultValue: '18px',
      },
      {
        token: '--omt-dock-offset-bottom',
        labelKey: 'styleEditor.ctrl.dockOffsetBottom',
        kind: 'range',
        unit: 'px',
        min: 4,
        max: 56,
        step: 2,
        defaultValue: '20px',
      },
      {
        token: '--omt-dock-scale',
        labelKey: 'styleEditor.ctrl.dockScale',
        kind: 'range',
        unit: '',
        min: 0.8,
        max: 1.25,
        step: 0.05,
        defaultValue: '1',
      },
      {
        token: '--omt-duration',
        labelKey: 'styleEditor.ctrl.motionDuration',
        kind: 'range',
        unit: 'ms',
        min: 0,
        max: 500,
        step: 10,
        defaultValue: '180ms',
      },
      {
        token: '--omt-ease',
        labelKey: 'styleEditor.ctrl.motionEase',
        kind: 'select',
        options: [
          { value: 'cubic-bezier(0.2, 0, 0, 1)', label: 'Zen Standard' },
          { value: 'cubic-bezier(0.05, 0.7, 0.1, 1)', label: 'M3 Emphasized' },
          { value: 'cubic-bezier(0.34, 1.56, 0.64, 1)', label: 'Spring Overshoot' },
          { value: 'linear', label: 'Linear' },
        ],
        defaultValue: 'cubic-bezier(0.2, 0, 0, 1)',
      },
    ],
  },
  {
    id: 'colors-typography',
    titleKey: 'styleEditor.group.colorsTypography',
    controls: [
      {
        token: '--omt-primary',
        labelKey: 'styleEditor.ctrl.primaryColor',
        kind: 'color',
        contrastAgainstToken: '--omt-on-primary',
        defaultValue: '#3b8f77',
      },
      {
        token: '--omt-bg',
        labelKey: 'styleEditor.ctrl.bgColor',
        kind: 'color',
        contrastAgainstToken: '--omt-on-bg',
        defaultValue: '#0f1214',
      },
      {
        token: '--omt-surface-low',
        labelKey: 'styleEditor.ctrl.surfaceColor',
        kind: 'color',
        contrastAgainstToken: '--omt-on-surface',
        defaultValue: '#161b1f',
      },
      {
        token: '--omt-on-surface',
        labelKey: 'styleEditor.ctrl.textColor',
        kind: 'color',
        contrastAgainstToken: '--omt-surface-low',
        defaultValue: '#e6ecea',
      },
      {
        token: '--omt-outline-variant',
        labelKey: 'styleEditor.ctrl.borderColor',
        kind: 'color',
        defaultValue: '#4d5d58',
      },
      {
        token: '--omt-font-custom',
        labelKey: 'styleEditor.ctrl.customFont',
        kind: 'text',
        placeholder: '"Inter", system-ui, sans-serif',
        defaultValue: 'system-ui, sans-serif',
      },
    ],
  },
];

export const ALL_CONTROL_DESCRIPTORS: readonly StyleControlDescriptor[] =
  STYLE_CONTROL_GROUPS.flatMap((group) => group.controls);
