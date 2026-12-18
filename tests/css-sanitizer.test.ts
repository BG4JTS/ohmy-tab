import { describe, expect, it } from 'vitest';
import {
  diagnoseCustomCss,
  isSafeCssValue,
  isValidCssPropertyName,
  sanitizeCssValue,
  sanitizeCustomCss,
} from '@/themes/css-sanitizer';

describe('CSS Sanitizer & Static Diagnostics (C1)', () => {
  it('validates CSS property names and blocks prototype pollution keys', () => {
    expect(isValidCssPropertyName('border-radius')).toBe(true);
    expect(isValidCssPropertyName('--omt-card-radius')).toBe(true);
    expect(isValidCssPropertyName('--custom-var_1')).toBe(true);

    expect(isValidCssPropertyName('__proto__')).toBe(false);
    expect(isValidCssPropertyName('constructor')).toBe(false);
    expect(isValidCssPropertyName('prototype')).toBe(false);
    expect(isValidCssPropertyName('')).toBe(false);
    expect(isValidCssPropertyName('color; background')).toBe(false);
    expect(isValidCssPropertyName('123-invalid')).toBe(false);
  });

  it('sanitizes declaration values and rejects unsafe payloads', () => {
    expect(sanitizeCssValue('  20px  ')).toBe('20px');
    expect(sanitizeCssValue('blur(16px) saturate(140%)')).toBe(
      'blur(16px) saturate(140%)',
    );
    expect(sanitizeCssValue('var(--omt-primary)')).toBe('var(--omt-primary)');

    expect(isSafeCssValue('16px; color: red')).toBe(false);
    expect(sanitizeCssValue('</style><script>alert(1)</script>')).toBeNull();
    expect(sanitizeCssValue('url(https://evil.example/track.png)')).toBeNull();
    expect(sanitizeCssValue('url(//evil.example/track.png)')).toBeNull();
    expect(sanitizeCssValue('url(javascript:alert(1))')).toBeNull();
    expect(sanitizeCssValue('url(data:text/html,<script>1</script>)')).toBeNull();
    expect(sanitizeCssValue('expression(alert(1))')).toBeNull();
    expect(sanitizeCssValue('behavior: url(x.htc)')).toBeNull();
  });

  it('strips dangerous constructs from L3 Custom CSS while keeping valid rules', () => {
    const dirty = [
      '@import url("https://fonts.googleapis.com/css2?family=Inter");',
      '@charset "UTF-8";',
      '@namespace svg url(http://www.w3.org/2000/svg);',
      '[data-omt-part="omnibar"] {',
      '  border-radius: 24px;',
      '  background-image: url(https://tracker.invalid/pixel.gif);',
      '  width: expression(document.body.clientWidth);',
      '  behavior: url(evil.htc);',
      '}',
      '</style><script>alert(1)</script>',
    ].join('\n');

    const cleaned = sanitizeCustomCss(dirty);
    expect(cleaned).not.toMatch(/<\/style/i);
    expect(cleaned).not.toMatch(/@import/i);
    expect(cleaned).not.toMatch(/@charset/i);
    expect(cleaned).not.toMatch(/@namespace/i);
    expect(cleaned).not.toContain('tracker.invalid');
    expect(cleaned).not.toMatch(/expression\s*\(/i);
    expect(cleaned).not.toMatch(/behavior\s*:/i);
    expect(cleaned).toContain('border-radius: 24px;');
  });

  it('reports live diagnostics for blocked rules, external URLs, and unbalanced braces', () => {
    const badCss = [
      '@import url("https://evil.test/a.css");',
      '[data-omt-part="dock"] {',
      '  background: url(https://evil.test/bg.png);',
      '  border-radius: 16px;',
    ].join('\n');

    const diags = diagnoseCustomCss(badCss);
    const codes = diags.map((d) => d.code);
    expect(codes).toContain('blocked-at-rule');
    expect(codes).toContain('external-url');
    expect(codes).toContain('unbalanced-braces');
  });

  it('returns zero diagnostics for clean CSS', () => {
    const clean = '[data-omt-part="widget-card"] {\n  border-radius: 24px;\n}';
    expect(diagnoseCustomCss(clean)).toEqual([]);
  });
});
