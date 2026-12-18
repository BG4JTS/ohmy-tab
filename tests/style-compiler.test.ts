import { describe, expect, it } from 'vitest';
import type { ElementStyleRule } from '@/schemas/dotfiles-defaults';
import {
  computeContrastRatio,
  evaluateContrast,
  suggestAccessibleColor,
} from '@/themes/contrast-advisor';
import { buildZenBentoTokens } from '@/themes/presets';
import {
  buildElementRuleSelector,
  compileElementStyleRules,
  compileStyleSheet,
  encodeScopedTokenKey,
  parseElementRuleSelector,
  parseScopedTokenKey,
  resolveEffectiveTokenOverrides,
} from '@/themes/style-compiler';

describe('6-Tier Style Compiler & Contrast Advisor (C1)', () => {
  it('resolves all-scope and mode-specific tokenOverrides with mode taking precedence', () => {
    const overrides = {
      '--omt-card-radius': '20px',
      'light:--omt-card-radius': '12px',
      'dark:--omt-card-radius': '28px',
      'dark:--omt-omnibar-blur': '24px',
    };

    const lightEffective = resolveEffectiveTokenOverrides(overrides, 'light');
    expect(lightEffective['--omt-card-radius']).toBe('12px');
    expect(lightEffective['--omt-omnibar-blur']).toBeUndefined();

    const darkEffective = resolveEffectiveTokenOverrides(overrides, 'dark');
    expect(darkEffective['--omt-card-radius']).toBe('28px');
    expect(darkEffective['--omt-omnibar-blur']).toBe('24px');
  });

  it('encodes and parses scoped token keys cleanly', () => {
    const key = encodeScopedTokenKey('--omt-omnibar-radius', 'dark');
    expect(key).toBe('dark:--omt-omnibar-radius');
    expect(parseScopedTokenKey(key)).toEqual({
      scope: 'dark',
      token: '--omt-omnibar-radius',
    });
    expect(parseScopedTokenKey('invalid-key')).toBeNull();
  });

  it('compiles elementStyles deterministically ordered part < widget-type < item with chrome guards', () => {
    const rules: ElementStyleRule[] = [
      {
        id: 'r-item',
        part: 'widget-card',
        selector: buildElementRuleSelector({
          part: 'widget-card',
          scope: 'item',
          targetId: 'w-todo',
        }),
        enabled: true,
        styles: { opacity: '0.9' },
      },
      {
        id: 'r-disabled',
        part: 'dock',
        enabled: false,
        styles: { opacity: '0.2' },
      },
      {
        id: 'r-part',
        part: 'widget-card',
        selector: buildElementRuleSelector({ part: 'widget-card', scope: 'part' }),
        enabled: true,
        styles: { 'border-radius': '24px' },
      },
      {
        id: 'r-type',
        part: 'widget-card',
        selector: buildElementRuleSelector({
          part: 'widget-card',
          scope: 'widget-type',
          targetId: 'todo',
          pseudo: ':hover',
        }),
        enabled: true,
        styles: { transform: 'translateY(-2px)' },
      },
    ];

    const firstRule = rules[0];
    const fourthRule = rules[3];
    expect(firstRule).toBeDefined();
    expect(fourthRule).toBeDefined();
    if (!firstRule || !fourthRule) return;

    expect(parseElementRuleSelector(firstRule)).toEqual({
      scope: 'item',
      targetId: 'w-todo',
      pseudo: 'default',
      mode: 'all',
    });
    expect(parseElementRuleSelector(fourthRule)).toEqual({
      scope: 'widget-type',
      targetId: 'todo',
      pseudo: ':hover',
      mode: 'all',
    });

    const css = compileElementStyleRules(rules, 'dark');
    const idxPart = css.indexOf('border-radius: 24px');
    const idxType = css.indexOf('transform: translateY(-2px)');
    const idxItem = css.indexOf('opacity: 0.9');

    expect(idxPart).toBeGreaterThan(-1);
    expect(idxType).toBeGreaterThan(idxPart);
    expect(idxItem).toBeGreaterThan(idxType);
    expect(css).not.toContain('opacity: 0.2');
    expect(css).toContain(':not([data-omt-chrome="true"])');
  });

  it('orders compiled customCss after elementStyles in the 6-tier cascade', () => {
    const base = buildZenBentoTokens('#2f6f5e', 'dark', 'sans');
    const result = compileStyleSheet(
      base,
      {
        tokenOverrides: { '--omt-primary': '#38bdf8' },
        elementStyles: [
          {
            id: 'r1',
            part: 'omnibar',
            styles: { 'border-radius': '20px' },
          },
        ],
        customCss: '[data-omt-part="omnibar"] { border-radius: 9999px; }',
      },
      'dark',
    );

    expect(result.effectiveTokens['--omt-primary']).toBe('#38bdf8');
    expect(result.hasOverrides).toBe(true);
    expect(result.compiledCss.indexOf('border-radius: 9999px')).toBeGreaterThan(
      result.compiledCss.indexOf('border-radius: 20px'),
    );
  });

  it('evaluates WCAG AA contrast and nudges low-contrast colors to accessible alternatives', () => {
    const pass = evaluateContrast('#f1f5f4', '#0f1214');
    expect(pass?.passesAA).toBe(true);
    expect(pass?.ratio).toBeGreaterThan(10);

    const fail = evaluateContrast('#33383b', '#1a1e21');
    expect(fail?.passesAA).toBe(false);

    const nudged = suggestAccessibleColor('#33383b', '#1a1e21', 4.5);
    expect(nudged).toBeTruthy();
    const nudgedRatio = computeContrastRatio(nudged ?? '#ffffff', '#1a1e21');
    expect(nudgedRatio).toBeGreaterThanOrEqual(4.5);
  });
});
