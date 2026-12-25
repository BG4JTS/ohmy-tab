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

  it('blocks image-set() external URLs, non-allowlisted schemes, and CSS backslash escapes while allowing safe data:image and #fragment refs', () => {
    // Allowlisted targets remain permitted
    expect(sanitizeCssValue('url(#glow-filter)')).toBe('url(#glow-filter)');
    expect(sanitizeCssValue('url(data:image/png;base64,iVBORw0KGgo=)')).toBe(
      'url(data:image/png;base64,iVBORw0KGgo=)',
    );
    expect(
      sanitizeCssValue('url(data:image/png;base64,iVBORw0KGgo=); color: red'),
    ).toBeNull();
    expect(sanitizeCssValue('image-set("data:image/png;base64,iVBORw0KGgo=" 1x)')).toBe(
      'image-set("data:image/png;base64,iVBORw0KGgo=" 1x)',
    );
    expect(
      sanitizeCssValue(
        'image-set(url(data:image/webp;base64,AAAA) 1x type("image/webp"))',
      ),
    ).toBe('image-set(url(data:image/webp;base64,AAAA) 1x type("image/webp"))');

    // Non-allowlisted schemes and SVG data URI blocked
    expect(sanitizeCssValue('url(file:///etc/passwd)')).toBeNull();
    expect(sanitizeCssValue('url(ftp://evil.example/a.png)')).toBeNull();
    expect(sanitizeCssValue('url(chrome-extension://abcdef/icon.png)')).toBeNull();
    expect(sanitizeCssValue('url(data:image/svg+xml;base64,PHN2Zz4=)')).toBeNull();

    // image-set() external string URLs blocked
    expect(
      sanitizeCssValue('image-set("https://evil.example/pixel.png" 1x)'),
    ).toBeNull();
    expect(
      sanitizeCssValue('-webkit-image-set("https://evil.example/pixel.png" 1x)'),
    ).toBeNull();
    expect(
      sanitizeCssValue('image-set(url(https://evil.example/pixel.png) 1x)'),
    ).toBeNull();

    // CSS backslash escape bypasses blocked
    expect(sanitizeCssValue('url(\\68 ttps://evil.example/pixel.png)')).toBeNull();
    expect(sanitizeCssValue('ur\\6c(https://evil.example/pixel.png)')).toBeNull();
    expect(
      sanitizeCssValue('image-set("\\68 ttps://evil.example/pixel.png" 1x)'),
    ).toBeNull();
    expect(sanitizeCssValue('ex\\70 ression(alert(1))')).toBeNull();
    expect(sanitizeCssValue('be\\68 avior: url(x.htc)')).toBeNull();

    const bypassed = [
      '@\\69 mport url("https://evil.example/a.css");',
      '[data-omt-part="dock"] {',
      '  background-image: image-set("https://tracker.invalid/p.png" 1x);',
      '  background: ur\\6c("\\68 ttps://tracker.invalid/e.png");',
      '  mask-image: url(file:///etc/passwd);',
      '  width: ex\\70 ression(1);',
      '  be\\68 avior: url(x.htc);',
      '  filter: url(#keep-me);',
      '}',
    ].join('\n');

    const cleaned = sanitizeCustomCss(bypassed);
    expect(cleaned).not.toContain('tracker.invalid');
    expect(cleaned).not.toContain('evil.example');
    expect(cleaned).not.toContain('file:///etc/passwd');
    expect(cleaned).not.toMatch(/expression\s*\(/i);
    expect(cleaned).not.toMatch(/ex\\70\s*ression/i);
    expect(cleaned).not.toMatch(/be\\68 avior/i);
    expect(cleaned).toContain('filter: url(#keep-me);');

    const diags = diagnoseCustomCss(bypassed);
    expect(diags.some((d) => d.code === 'blocked-at-rule')).toBe(true);
    expect(diags.some((d) => d.code === 'external-url')).toBe(true);
    expect(diags.some((d) => d.code === 'legacy-expression')).toBe(true);
  });
});
