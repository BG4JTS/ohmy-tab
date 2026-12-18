import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import {
  applyAndPersistTheme,
  isSafeStyleModeActive,
  setSafeStyleMode,
} from '@/themes/apply-theme';
import { DEFAULT_THEME_CONFIG } from '@/themes/presets';
import { L1_SNAPSHOT_STORAGE_KEY, SAFE_STYLE_SESSION_KEY } from '@/themes/types';
import { extractSandboxThemePayload } from '@/widgets/sandbox/theme-bridge';

const BOOT_JS_PATH = join(process.cwd(), 'public', 'boot.js');

afterEach(() => {
  setSafeStyleMode(false);
  sessionStorage.removeItem(SAFE_STYLE_SESSION_KEY);
  localStorage.removeItem(L1_SNAPSHOT_STORAGE_KEY);
  document.documentElement.removeAttribute('style');
  delete document.documentElement.dataset.omtHasOverrides;
  const styleEl = document.getElementById('omt-custom-css');
  if (styleEl) styleEl.remove();
});

describe('Zero-FOUC Token Overrides, Safe Mode & Boot Script (C1)', () => {
  it('keeps public/boot.js strictly <= 1.25 KB raw (well under 1.5 KB Gate 5 budget)', () => {
    const raw = readFileSync(BOOT_JS_PATH, 'utf8');
    const bytes = Buffer.byteLength(raw, 'utf8');
    expect(bytes).toBeLessThanOrEqual(1280);
  });

  it('restores tokenOverrides and compiledCss synchronously on Frame 1 via boot.js', () => {
    applyAndPersistTheme({
      ...DEFAULT_THEME_CONFIG,
      tokenOverrides: {
        '--omt-omnibar-radius': '24px',
        '--omt-primary': '#38bdf8',
      },
      elementStyles: [
        {
          id: 'r1',
          part: 'widget-card',
          enabled: true,
          styles: { 'border-radius': '22px' },
        },
      ],
      customCss: '[data-omt-part="dock"] { opacity: 0.92; }',
    });

    // Clear DOM to simulate fresh cold start before React mounts
    document.documentElement.removeAttribute('style');
    delete document.documentElement.dataset.omtHasOverrides;
    document.getElementById('omt-custom-css')?.remove();

    const bootScript = readFileSync(BOOT_JS_PATH, 'utf8');
    new Function(bootScript)();

    expect(
      document.documentElement.style.getPropertyValue('--omt-omnibar-radius'),
    ).toBe('24px');
    expect(document.documentElement.style.getPropertyValue('--omt-primary')).toBe(
      '#38bdf8',
    );
    expect(document.documentElement.dataset.omtHasOverrides).toBe('true');

    const styleEl = document.getElementById('omt-custom-css');
    expect(styleEl?.textContent).toContain('border-radius: 22px');
    expect(styleEl?.textContent).toContain('opacity: 0.92');

    // Sandbox theme bridge picks up the overridden --omt-primary token
    const payload = extractSandboxThemePayload(document);
    expect(payload.tokens['--omt-primary']).toBe('#38bdf8');
  });

  it('bypasses custom overrides & CSS in boot.js and applyAndPersistTheme when Safe Mode is active', () => {
    applyAndPersistTheme({
      ...DEFAULT_THEME_CONFIG,
      tokenOverrides: { '--omt-omnibar-radius': '32px' },
      elementStyles: [],
      customCss: 'body { display: none; }',
    });

    // Enable Safe Mode via sessionStorage
    sessionStorage.setItem(SAFE_STYLE_SESSION_KEY, '1');
    expect(isSafeStyleModeActive()).toBe(true);

    document.documentElement.removeAttribute('style');
    delete document.documentElement.dataset.omtHasOverrides;
    document.getElementById('omt-custom-css')?.remove();

    const bootScript = readFileSync(BOOT_JS_PATH, 'utf8');
    new Function(bootScript)();

    expect(
      document.documentElement.style.getPropertyValue('--omt-omnibar-radius'),
    ).toBe('');
    expect(document.documentElement.dataset.omtHasOverrides).toBeUndefined();
    expect(document.getElementById('omt-custom-css')).toBeNull();
  });
});
