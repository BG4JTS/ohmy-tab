import { describe, expect, it } from 'vitest';
import {
  decodeStylePackCode,
  encodeStylePackCode,
  parseStylePackJson,
  type StylePackDocument,
} from '@/schemas/theme-style';
import { DEFAULT_THEME_CONFIG } from '@/themes/presets';
import { STYLE_RECIPES } from '@/themes/style-recipes';

describe('StylePack (omt-style1:) & Style Recipes (C2/C5)', () => {
  it('round-trips a full StylePack with slot tokens, scoped overrides, and elementStyles', () => {
    const pack: StylePackDocument = {
      format: 'omt-style1',
      version: 1,
      name: 'Glass Workspace',
      author: 'OhMyTab',
      theme: {
        ...DEFAULT_THEME_CONFIG,
        tokenOverrides: {
          '--omt-omnibar-radius': '9999px',
          'dark:--omt-card-blur': '24px',
          'light:--omt-card-blur': '12px',
        },
        elementStyles: [
          {
            id: 'r-omni',
            part: 'omnibar',
            selector: '[data-omt-part="omnibar"]:focus-within',
            enabled: true,
            styles: { 'border-color': 'var(--omt-primary)' },
          },
        ],
        customCss: '[data-omt-part="dock"] { opacity: 0.95; }',
      },
    };

    const code = encodeStylePackCode(pack);
    expect(code.startsWith('omt-style1:')).toBe(true);

    const decoded = decodeStylePackCode(code);
    expect(decoded.ok).toBe(true);
    if (decoded.ok) {
      expect(decoded.data.name).toBe('Glass Workspace');
      expect(decoded.data.theme.tokenOverrides?.['--omt-omnibar-radius']).toBe(
        '9999px',
      );
      expect(decoded.data.theme.tokenOverrides?.['dark:--omt-card-blur']).toBe('24px');
      expect(decoded.data.theme.elementStyles?.[0]?.part).toBe('omnibar');
    }
  });

  it('rejects malformed style packs and unsafe token override values', () => {
    expect(decodeStylePackCode('omt-bad:123').ok).toBe(false);
    expect(parseStylePackJson('{not valid json').ok).toBe(false);

    const unsafe = parseStylePackJson(
      JSON.stringify({
        format: 'omt-style1',
        version: 1,
        name: 'Bad Pack',
        theme: {
          ...DEFAULT_THEME_CONFIG,
          tokenOverrides: {
            '--omt-card-radius': '12px; background: url(https://evil.test/x)',
          },
          elementStyles: [],
          customCss: '',
        },
      }),
    );
    expect(unsafe.ok).toBe(false);
  });

  it('validates all 6 built-in zero-tracking style recipes against StylePackDocumentSchema', () => {
    expect(STYLE_RECIPES).toHaveLength(6);

    for (const recipe of STYLE_RECIPES) {
      const parsed = parseStylePackJson(
        JSON.stringify({
          format: 'omt-style1',
          version: 1,
          id: recipe.id,
          name: recipe.id,
          theme: {
            ...DEFAULT_THEME_CONFIG,
            tokenOverrides: recipe.tokenOverrides,
            elementStyles: recipe.elementStyles,
            customCss: recipe.customCss,
          },
        }),
      );
      expect(parsed.ok).toBe(true);
      expect(recipe.customCss).not.toMatch(/https?:\/\//i);
      expect(recipe.customCss).not.toMatch(/@import/i);
    }
  });
});
