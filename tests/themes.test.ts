import { describe, expect, it } from 'vitest';
import {
  applyAndPersistTheme,
  buildMaterialYouM3Tokens,
  DEFAULT_THEME_CONFIG,
  L1_SNAPSHOT_STORAGE_KEY,
  THEME_CSS_VARS,
} from '@/themes';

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

  it('persists L1 Zero-FOUC snapshot synchronously and sanitizes Custom CSS', () => {
    const snapshot = applyAndPersistTheme({
      paradigm: 'material-you-m3',
      mode: 'light',
      seedColor: '#c25e3e',
      m3Variant: 'expressive',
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
});
