import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  applyAndPersistTheme,
  applyAndPersistThemeAsync,
  buildMaterialYouM3Tokens,
  buildTerminalMonoTokens,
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
});
