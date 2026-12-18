const MAX_CSS_BYTES = 32_768;
const MAX_DECLARATION_VALUE_LEN = 256;

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const CSS_PROP_NAME_RE = /^(?:--[a-zA-Z0-9_-]{1,64}|[a-z][a-z0-9-]{0,47})$/;

const BLOCKED_AT_RULE_RE = /@(?:import|charset|namespace)\b[^;{}]*(?:;|\{[^}]*\})?/gi;
const CLOSING_STYLE_RE = /<\/\s*style/gi;
const EXPRESSION_RE = /\bexpression\s*\(/gi;
const LEGACY_BINDING_RE = /\b(?:behavior|-moz-binding)\s*:/gi;

/**
 * Matches `url(...)` with external protocols (`http:`, `https:`, protocol-relative `//`),
 * script protocols (`javascript:`, `vbscript:`), or HTML data URIs (`data:text/html`).
 * Safe local `data:image/` or SVG fragment `url(#id)` references remain permitted.
 */
const UNSAFE_URL_RE =
  /\burl\s*\(\s*(['"]?)\s*(?:https?:|\/\/|javascript:|vbscript:|data\s*:\s*(?:text\/html|application\/javascript|image\/svg\+xml))/gi;

const DECLARATION_UNSAFE_RE =
  /(?:<\/\s*style|@(?:import|charset|namespace)\b|\bexpression\s*\(|\b(?:javascript|vbscript):|\b(?:behavior|-moz-binding)\s*:|[{}<>])/i;

export interface CssDiagnostic {
  line: number;
  severity: 'error' | 'warning';
  code:
    | 'closing-style-tag'
    | 'blocked-at-rule'
    | 'external-url'
    | 'legacy-expression'
    | 'unbalanced-braces'
    | 'size-limit';
  message: string;
}

export function isValidCssPropertyName(name: string): boolean {
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 66) return false;
  if (FORBIDDEN_KEYS.has(trimmed)) return false;
  return CSS_PROP_NAME_RE.test(trimmed);
}

export function isSafeCssValue(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > MAX_DECLARATION_VALUE_LEN) return false;
  if (trimmed.includes(';')) return false;
  if (DECLARATION_UNSAFE_RE.test(trimmed)) return false;
  UNSAFE_URL_RE.lastIndex = 0;
  if (UNSAFE_URL_RE.test(trimmed)) return false;
  return true;
}

/**
 * Sanitizes a single CSS declaration value (used by L1 token overrides and L2
 * element rules). Returns `null` if the value is empty or unsafe.
 */
export function sanitizeCssValue(value: string): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!isSafeCssValue(trimmed)) return null;
  return trimmed;
}

/**
 * Sanitizes free-form L3 Custom CSS before injection into `<style id="omt-custom-css">`.
 * Neutralizes `</style` breakouts, `@import`/`@charset`/`@namespace`, external `url(...)`,
 * legacy `expression()`/`behavior:`/`-moz-binding:`, and enforces the 32 KB cap.
 */
export function sanitizeCustomCss(rawCss: string, maxLength = MAX_CSS_BYTES): string {
  if (typeof rawCss !== 'string' || rawCss.length === 0) return '';

  let css = rawCss.slice(0, maxLength);
  css = css.replace(CLOSING_STYLE_RE, '/* blocked-style-close */');
  css = css.replace(BLOCKED_AT_RULE_RE, '/* blocked-at-rule */');
  css = css.replace(EXPRESSION_RE, '/* blocked-expression */(');
  css = css.replace(LEGACY_BINDING_RE, '/* blocked-binding */:');
  css = css.replace(
    /\burl\s*\(\s*(['"]?)\s*(?:https?:|\/\/|javascript:|vbscript:|data\s*:\s*(?:text\/html|application\/javascript|image\/svg\+xml))[^)]*\)/gi,
    'url(/* blocked-external-url */)',
  );

  return css.slice(0, maxLength);
}

/**
 * Runs non-destructive static diagnostics over L3 Custom CSS for live editor feedback:
 * detects blocked security patterns, unbalanced `{}` braces, and 32 KB quota overflow.
 */
export function diagnoseCustomCss(rawCss: string): CssDiagnostic[] {
  const diagnostics: CssDiagnostic[] = [];
  if (!rawCss) return diagnostics;

  if (rawCss.length > MAX_CSS_BYTES) {
    diagnostics.push({
      line: 1,
      severity: 'error',
      code: 'size-limit',
      message: `CSS exceeds ${MAX_CSS_BYTES} character limit (${rawCss.length} chars).`,
    });
  }

  const lines = rawCss.split(/\r?\n/);
  let braceDepth = 0;
  let inBlockComment = false;

  for (let idx = 0; idx < lines.length; idx += 1) {
    const lineNum = idx + 1;
    const line = lines[idx] ?? '';

    CLOSING_STYLE_RE.lastIndex = 0;
    if (CLOSING_STYLE_RE.test(line)) {
      diagnostics.push({
        line: lineNum,
        severity: 'error',
        code: 'closing-style-tag',
        message: 'Closing </style> tag is blocked for security.',
      });
    }

    BLOCKED_AT_RULE_RE.lastIndex = 0;
    if (BLOCKED_AT_RULE_RE.test(line)) {
      diagnostics.push({
        line: lineNum,
        severity: 'error',
        code: 'blocked-at-rule',
        message: '@import, @charset, and @namespace rules are blocked.',
      });
    }

    UNSAFE_URL_RE.lastIndex = 0;
    if (UNSAFE_URL_RE.test(line)) {
      diagnostics.push({
        line: lineNum,
        severity: 'error',
        code: 'external-url',
        message: 'External or script url(...) references are blocked (zero tracking).',
      });
    }

    EXPRESSION_RE.lastIndex = 0;
    LEGACY_BINDING_RE.lastIndex = 0;
    if (EXPRESSION_RE.test(line) || LEGACY_BINDING_RE.test(line)) {
      diagnostics.push({
        line: lineNum,
        severity: 'error',
        code: 'legacy-expression',
        message: 'Legacy CSS expressions and bindings are blocked.',
      });
    }

    // Track brace balance outside /* ... */ comments and string literals
    let quote: '"' | "'" | null = null;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      const next = line[i + 1];

      if (inBlockComment) {
        if (ch === '*' && next === '/') {
          inBlockComment = false;
          i += 1;
        }
        continue;
      }

      if (quote) {
        if (ch === '\\') {
          i += 1;
        } else if (ch === quote) {
          quote = null;
        }
        continue;
      }

      if (ch === '/' && next === '*') {
        inBlockComment = true;
        i += 1;
        continue;
      }

      if (ch === '"' || ch === "'") {
        quote = ch;
        continue;
      }

      if (ch === '{') {
        braceDepth += 1;
      } else if (ch === '}') {
        braceDepth -= 1;
        if (braceDepth < 0) {
          diagnostics.push({
            line: lineNum,
            severity: 'error',
            code: 'unbalanced-braces',
            message: 'Unexpected closing brace "}".',
          });
          braceDepth = 0;
        }
      }
    }
  }

  if (braceDepth > 0) {
    diagnostics.push({
      line: lines.length,
      severity: 'warning',
      code: 'unbalanced-braces',
      message: `${braceDepth} unclosed "{" block(s).`,
    });
  }

  return diagnostics;
}
