import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import {
  applyAndPersistTheme,
  applyAndPersistThemeAsync,
  buildMaterialYouM3Tokens,
  buildTerminalMonoTokens,
  buildZenBentoTokens,
  DEFAULT_THEME_CONFIG,
  L1_SNAPSHOT_STORAGE_KEY,
  THEME_CSS_VARS,
  type ThemeTokens,
} from '@/themes';
import {
  computeContrastRatio,
  evaluateContrast,
  parseCssColor,
  suggestAccessibleColor,
} from '@/themes/contrast-advisor';
import { SEED_COLOR_PRESETS } from '@/themes/studio-presets';
import { previewRootTokenOverride } from '@/themes/theme-bridge';

type Rgba = readonly [number, number, number, number];

function parseColor(raw: string): Rgba {
  const s = raw.trim();
  const hex6 = /^#([0-9a-f]{6})$/i.exec(s);
  if (hex6?.[1]) {
    const h = hex6[1];
    return [
      Number.parseInt(h.slice(0, 2), 16),
      Number.parseInt(h.slice(2, 4), 16),
      Number.parseInt(h.slice(4, 6), 16),
      1,
    ];
  }
  const rgba =
    /^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(
      s,
    );
  if (rgba?.[1] && rgba[2] && rgba[3]) {
    return [
      Number(rgba[1]),
      Number(rgba[2]),
      Number(rgba[3]),
      rgba[4] !== undefined ? Number(rgba[4]) : 1,
    ];
  }
  throw new Error(`Unsupported color token format: "${raw}"`);
}

function compositeOver(fg: Rgba, bg: Rgba): Rgba {
  const a = fg[3];
  return [
    fg[0] * a + bg[0] * (1 - a),
    fg[1] * a + bg[1] * (1 - a),
    fg[2] * a + bg[2] * (1 - a),
    1,
  ];
}

function relativeLuminance(rgb: Rgba): number {
  const linearize = (channel: number) => {
    const c = channel / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return (
    0.2126 * linearize(rgb[0]) + 0.7152 * linearize(rgb[1]) + 0.0722 * linearize(rgb[2])
  );
}

function contrastRatio(fgRaw: string, bgRaw: string, backdropRaw: string): number {
  const backdrop = parseColor(backdropRaw);
  const bgParsed = parseColor(bgRaw);
  const bgOpaque = bgParsed[3] < 1 ? compositeOver(bgParsed, backdrop) : bgParsed;
  const fgParsed = parseColor(fgRaw);
  const fgOpaque = fgParsed[3] < 1 ? compositeOver(fgParsed, bgOpaque) : fgParsed;
  const l1 = relativeLuminance(fgOpaque);
  const l2 = relativeLuminance(bgOpaque);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

describe('Multi-Paradigm Theme Engine & Google Material Design 3', () => {
  it('keeps zen-bento (non-M3) as the out-of-the-box default theme', () => {
    expect(DEFAULT_THEME_CONFIG.paradigm).toBe('zen-bento');
  });

  it('generates full Google M3 HCT dynamic tokens across all variants and modes', () => {
    const variants = ['tonal-spot', 'vibrant', 'expressive', 'monochrome'] as const;
    const modes = ['dark', 'light'] as const;

    for (const variant of variants) {
      for (const mode of modes) {
        const tokens = buildMaterialYouM3Tokens('#2563eb', mode, variant);
        for (const cssVar of THEME_CSS_VARS) {
          expect(tokens[cssVar]).toBeTruthy();
        }
        // Authentic M3 geometry & tonal elevation invariants
        expect(tokens['--omt-radius-card']).toBe('28px');
        expect(tokens['--omt-radius-pill']).toBe('9999px');
        expect(tokens['--omt-surface-blur']).toBe('0px');
        expect(tokens['--omt-surface-lowest']).not.toBe(
          tokens['--omt-surface-highest'],
        );
      }
    }
  });

  it('persists L1 Zero-FOUC snapshot synchronously for Zen Bento and async-lazily for M3 while sanitizing Custom CSS', async () => {
    const zenSnapshot = applyAndPersistTheme({
      paradigm: 'zen-bento',
      mode: 'dark',
      seedColor: '#2f6f5e',
      m3Variant: 'tonal-spot',
      fontFamily: 'sans',
      customCss: '',
    });
    expect(zenSnapshot).not.toBeNull();
    expect(document.documentElement.dataset.paradigm).toBe('zen-bento');

    const snapshot = await applyAndPersistThemeAsync({
      paradigm: 'material-you-m3',
      mode: 'light',
      seedColor: '#c25e3e',
      m3Variant: 'expressive',
      fontFamily: 'sans',
      customCss: ':root { --test: 1; } </style><script>alert(1)</script>',
    });

    expect(document.documentElement.dataset.paradigm).toBe('material-you-m3');
    expect(document.documentElement.dataset.mode).toBe('light');
    expect(document.documentElement.style.getPropertyValue('--omt-radius-card')).toBe(
      '28px',
    );

    const storedRaw = localStorage.getItem(L1_SNAPSHOT_STORAGE_KEY);
    expect(storedRaw).toBeTruthy();
    const parsed = JSON.parse(storedRaw ?? '{}');
    expect(parsed.paradigm).toBe('material-you-m3');
    expect(snapshot.customCss).not.toContain('</style');
  });

  it('builds complete Terminal Mono paradigm tokens with crisp 4px corners and mono font', () => {
    const tokens = buildTerminalMonoTokens('#16a34a', 'dark', 'mono');
    for (const cssVar of THEME_CSS_VARS) {
      expect(tokens[cssVar]).toBeTruthy();
    }
    expect(tokens['--omt-radius-card']).toBe('4px');
    expect(tokens['--omt-surface-blur']).toBe('0px');
    expect(tokens['--omt-font-family']).toContain('monospace');
  });

  it('executes public/boot.js synchronously to restore L1 Zero-FOUC snapshot before React mounts', async () => {
    await applyAndPersistThemeAsync({
      paradigm: 'material-you-m3',
      mode: 'dark',
      seedColor: '#2563eb',
      m3Variant: 'vibrant',
      fontFamily: 'sans',
      customCss: '.omt-boot-check { opacity: 1; }',
    });

    // Simulate fresh tab DOM before React mounts
    document.documentElement.dataset.paradigm = 'zen-bento';
    document.documentElement.dataset.mode = 'light';
    document.documentElement.style.removeProperty('--omt-radius-card');
    document.getElementById('omt-custom-css')?.remove();

    const bootCode = readFileSync(join(process.cwd(), 'public', 'boot.js'), 'utf8');
    // Execute classic boot script against jsdom window/document
    new Function(bootCode)();

    expect(document.documentElement.dataset.paradigm).toBe('material-you-m3');
    expect(document.documentElement.dataset.mode).toBe('dark');
    expect(document.documentElement.style.getPropertyValue('--omt-radius-card')).toBe(
      '28px',
    );
    expect(document.getElementById('omt-custom-css')?.textContent).toContain(
      '.omt-boot-check',
    );
  });

  it('Gate 7: enforces WCAG AA (>= 4.5:1) contrast across all 36 paradigm × mode × seed combinations', () => {
    const paradigms = ['zen-bento', 'material-you-m3', 'terminal-mono'] as const;
    const modes = ['light', 'dark'] as const;
    const pairs: ReadonlyArray<readonly [keyof ThemeTokens, keyof ThemeTokens]> = [
      ['--omt-on-bg', '--omt-bg'],
      ['--omt-on-surface', '--omt-surface-low'],
      ['--omt-on-surface', '--omt-surface'],
      ['--omt-on-surface', '--omt-surface-high'],
      ['--omt-on-surface-variant', '--omt-surface'],
      ['--omt-on-primary', '--omt-primary'],
      ['--omt-on-primary-container', '--omt-primary-container'],
      ['--omt-on-danger', '--omt-danger'],
    ];

    let combinationsChecked = 0;
    const failures: string[] = [];

    for (const paradigm of paradigms) {
      for (const mode of modes) {
        for (const seed of SEED_COLOR_PRESETS) {
          combinationsChecked += 1;
          const tokens: ThemeTokens =
            paradigm === 'material-you-m3'
              ? buildMaterialYouM3Tokens(seed.hex, mode, 'tonal-spot')
              : paradigm === 'terminal-mono'
                ? buildTerminalMonoTokens(seed.hex, mode)
                : buildZenBentoTokens(seed.hex, mode);

          for (const cssVar of THEME_CSS_VARS) {
            expect(
              tokens[cssVar],
              `${paradigm}/${mode}/${seed.id} ${cssVar}`,
            ).toBeTruthy();
          }

          for (const [fgKey, bgKey] of pairs) {
            const ratio = contrastRatio(
              tokens[fgKey],
              tokens[bgKey],
              tokens['--omt-bg'],
            );
            if (ratio < 4.5) {
              failures.push(
                `${paradigm}/${mode}/${seed.id} (${seed.hex}): ${fgKey} (${tokens[fgKey]}) on ${bgKey} (${tokens[bgKey]}) = ${ratio.toFixed(2)}:1 (< 4.5:1)`,
              );
            }
          }
        }
      }
    }

    expect(combinationsChecked).toBe(36);
    expect(failures).toEqual([]);
  });

  it('parses colors, evaluates WCAG contrast, and suggests accessible colors (SLOP-P1-09)', () => {
    expect(parseCssColor('#fff')).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseCssColor('#00ff00')).toEqual({ r: 0, g: 255, b: 0, a: 1 });
    expect(parseCssColor('#0000ff80')?.a).toBeCloseTo(128 / 255, 3);
    expect(parseCssColor('rgba(10, 20, 30, 50%)')).toEqual({
      r: 10,
      g: 20,
      b: 30,
      a: 0.5,
    });
    expect(parseCssColor('rgb(300, 0, 0)')).toEqual({ r: 255, g: 0, b: 0, a: 1 });
    expect(parseCssColor('not-a-color')).toBeNull();

    expect(computeContrastRatio('bad', '#000')).toBeNull();
    expect(
      computeContrastRatio('rgba(255,255,255,0.5)', 'rgba(0,0,0,0.8)', 'bad'),
    ).toBeGreaterThan(1);

    expect(evaluateContrast('bad', '#000')).toBeNull();
    expect(evaluateContrast('#ffffff', '#000000')?.level).toBe('AAA');
    expect(evaluateContrast('#767676', '#ffffff')?.level).toBe('AA');
    expect(evaluateContrast('#aaaaaa', '#ffffff')?.level).toBe('fail');
    expect(evaluateContrast('#888888', '#ffffff', { largeText: true })?.passesAA).toBe(
      true,
    );
    expect(evaluateContrast('#767676', '#ffffff', { largeText: true })?.level).toBe(
      'AAA',
    );

    expect(suggestAccessibleColor('bad', '#000')).toBeNull();
    const lightFix = suggestAccessibleColor('#444444', '#111111', 4.5);
    expect(lightFix).not.toBeNull();
    expect(computeContrastRatio(lightFix ?? '', '#111111')).toBeGreaterThanOrEqual(4.5);

    const darkFix = suggestAccessibleColor('#cccccc', '#ffffff', 4.5);
    expect(darkFix).not.toBeNull();
    expect(computeContrastRatio(darkFix ?? '', '#ffffff')).toBeGreaterThanOrEqual(4.5);

    const translucentBgFix = suggestAccessibleColor(
      '#888888',
      'rgba(0, 0, 0, 0.5)',
      7,
      'invalid-backdrop',
    );
    expect(translucentBgFix).not.toBeNull();
  });

  it('skips redundant DOM and localStorage writes when theme config is unchanged or already applied by boot.js', () => {
    const config = {
      paradigm: 'zen-bento' as const,
      mode: 'dark' as const,
      seedColor: '#2f6f5e',
      m3Variant: 'tonal-spot' as const,
      fontFamily: 'sans' as const,
      customCss: '.omt-dedup-test { opacity: 1; }',
    };

    applyAndPersistTheme(config);

    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    const setPropSpy = vi.spyOn(document.documentElement.style, 'setProperty');

    applyAndPersistTheme(config);
    expect(setItemSpy).not.toHaveBeenCalled();
    expect(setPropSpy).not.toHaveBeenCalled();

    // Live preview mutates :root so subsequent apply must restore token state
    previewRootTokenOverride('--omt-primary', '#ff0000');
    applyAndPersistTheme(config);
    expect(setPropSpy).toHaveBeenCalled();
    expect(document.documentElement.style.getPropertyValue('--omt-primary')).not.toBe(
      '#ff0000',
    );

    setItemSpy.mockRestore();
    setPropSpy.mockRestore();
  });

  it('restores snapshot via boot.js and skips redundant writes on a fresh cold-start module', async () => {
    const config = {
      paradigm: 'zen-bento' as const,
      mode: 'dark' as const,
      seedColor: '#2563eb',
      m3Variant: 'tonal-spot' as const,
      fontFamily: 'sans' as const,
      customCss: '.omt-boot-dedup { opacity: 0.95; }',
    };

    applyAndPersistTheme(config);

    // Simulate a fresh cold start tab: reset DOM, replay boot.js, and load a fresh module instance
    document.documentElement.removeAttribute('style');
    delete document.documentElement.dataset.omtHasOverrides;
    document.getElementById('omt-custom-css')?.remove();
    const bootCode = readFileSync(join(process.cwd(), 'public', 'boot.js'), 'utf8');
    new Function(bootCode)();

    vi.resetModules();
    const freshApplyTheme = await import('@/themes/apply-theme');
    const setItemSpy = vi.spyOn(Storage.prototype, 'setItem');
    const setPropSpy = vi.spyOn(document.documentElement.style, 'setProperty');

    freshApplyTheme.applyAndPersistTheme(config);
    expect(setItemSpy).not.toHaveBeenCalled();
    expect(setPropSpy).not.toHaveBeenCalled();

    setItemSpy.mockRestore();
    setPropSpy.mockRestore();
  });
});
