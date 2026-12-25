const MAX_CSS_BYTES = 32_768;
const MAX_DECLARATION_VALUE_LEN = 256;

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const CSS_PROP_NAME_RE = /^(?:--[a-zA-Z0-9_-]{1,64}|[a-z][a-z0-9-]{0,47})$/;

const BLOCKED_AT_RULES = new Set(['import', 'charset', 'namespace']);
const LEGACY_BINDING_PROPS = new Set(['behavior', '-moz-binding']);
const CLOSING_STYLE_RE = /<\/\s*style/gi;
const CSS_ESCAPE_RE = /\\(?:\r?\n|([0-9a-fA-F]{1,6})(?:\r\n|[ \t\n\r\f])?|([\s\S]))/g;
const IDENT_WITH_ESCAPES_RE =
  /(?:[a-zA-Z_-]|\\(?:[0-9a-fA-F]{1,6}[ \t\n\r\f]?|.))(?:[a-zA-Z0-9_-]|\\(?:[0-9a-fA-F]{1,6}[ \t\n\r\f]?|.))*/g;

const AT_RULE_WITH_ESCAPES_RE =
  /@((?:[a-zA-Z0-9_-]|\\(?:[0-9a-fA-F]{1,6}[ \t\n\r\f]?|.))+)[^;{}]*(?:;|\{[^}]*\})?/gi;

const PROP_COLON_WITH_ESCAPES_RE =
  /((?:[a-zA-Z_-]|\\(?:[0-9a-fA-F]{1,6}[ \t\n\r\f]?|.))(?:[a-zA-Z0-9_-]|\\(?:[0-9a-fA-F]{1,6}[ \t\n\r\f]?|.))*)\s*:/gi;

/**
 * Strict allowlist for CSS `url(...)` and `image-set(...)` targets:
 * - Local SVG fragment references (`#id`)
 * - Safe base64 raster data URIs (`data:image/(png|jpeg|gif|webp|avif);base64,...`)
 * All external protocols (`http:`, `https:`, `//`, `file:`, `ftp:`, `chrome-extension:`),
 * script protocols, HTML/SVG data URIs, and backslash-escaped URLs are rejected.
 */
const SAFE_SVG_FRAGMENT_RE = /^#[a-zA-Z0-9._:-]+$/;
const SAFE_DATA_IMAGE_BASE64_RE =
  /^data:image\/(?:png|jpeg|gif|webp|avif);base64,[A-Za-z0-9+/=\s]+$/i;
const SAFE_IMAGE_MIME_RE = /^image\/(?:png|jpeg|gif|webp|avif)$/i;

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

/**
 * Decodes CSS Syntax Level 3 backslash escapes (`\68 `, `\\`, line continuations)
 * in a single pass so obfuscated directives/functions cannot bypass checks.
 */
function decodeCssEscapes(input: string): string {
  if (!input.includes('\\')) return input;
  return input.replace(
    CSS_ESCAPE_RE,
    (_match, hex: string | undefined, ch: string | undefined) => {
      if (hex) {
        const cp = Number.parseInt(hex, 16);
        if (
          !Number.isFinite(cp) ||
          cp === 0 ||
          cp > 0x10ffff ||
          (cp >= 0xd800 && cp <= 0xdfff)
        ) {
          return '\uFFFD';
        }
        return String.fromCodePoint(cp);
      }
      return ch ?? '';
    },
  );
}

function unquoteCssString(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const first = trimmed[0];
  const last = trimmed[trimmed.length - 1];
  if ((first === '"' || first === "'") && trimmed.length >= 2 && last === first) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

function isSafeUrlTarget(rawArg: string): boolean {
  if (rawArg.includes('\\')) return false;
  const target = unquoteCssString(rawArg);
  if (!target) return false;
  return SAFE_SVG_FRAGMENT_RE.test(target) || SAFE_DATA_IMAGE_BASE64_RE.test(target);
}

/**
 * Finds the index of the matching `)` for an opening `(` at `openIdx`,
 * respecting quotes, escapes, and nested parentheses. Returns -1 if unclosed.
 */
function findMatchingParen(input: string, openIdx: number): number {
  let depth = 0;
  let quote: '"' | "'" | null = null;
  for (let i = openIdx; i < input.length; i += 1) {
    const ch = input[i];
    if (quote) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '(') {
      depth += 1;
    } else if (ch === ')') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function isSafeImageSetArgs(rawArgs: string): boolean {
  if (rawArgs.includes('\\')) return false;

  let i = 0;
  let parenDepth = 0;
  let inTypeFnDepth = -1;

  while (i < rawArgs.length) {
    const ch = rawArgs[i];
    if (ch === '"' || ch === "'") {
      const quote = ch;
      let end = i + 1;
      while (end < rawArgs.length && rawArgs[end] !== quote) {
        if (rawArgs[end] === '\\') return false;
        end += 1;
      }
      if (end >= rawArgs.length) return false;
      const value = rawArgs.slice(i + 1, end).trim();
      if (inTypeFnDepth === parenDepth) {
        if (!SAFE_IMAGE_MIME_RE.test(value)) return false;
      } else if (!isSafeUrlTarget(value)) {
        return false;
      }
      i = end + 1;
      continue;
    }

    if (/[a-zA-Z_-]/.test(ch ?? '')) {
      let end = i + 1;
      while (end < rawArgs.length && /[a-zA-Z0-9_-]/.test(rawArgs[end] ?? '')) {
        end += 1;
      }
      const name = rawArgs.slice(i, end).toLowerCase();
      let ws = end;
      while (ws < rawArgs.length && /\s/.test(rawArgs[ws] ?? '')) ws += 1;
      if (rawArgs[ws] === '(') {
        const closeIdx = findMatchingParen(rawArgs, ws);
        if (closeIdx === -1) return false;
        const inner = rawArgs.slice(ws + 1, closeIdx);
        if (name === 'url') {
          if (!isSafeUrlTarget(inner)) return false;
          i = closeIdx + 1;
          continue;
        }
        if (name === 'image-set' || name === '-webkit-image-set') {
          if (!isSafeImageSetArgs(inner)) return false;
          i = closeIdx + 1;
          continue;
        }
        if (name === 'type') {
          inTypeFnDepth = parenDepth + 1;
          parenDepth += 1;
          i = ws + 1;
          continue;
        }
      }
      i = end;
      continue;
    }

    if (ch === '(') {
      parenDepth += 1;
    } else if (ch === ')') {
      if (inTypeFnDepth === parenDepth) inTypeFnDepth = -1;
      parenDepth = Math.max(0, parenDepth - 1);
    }
    i += 1;
  }

  return true;
}

function isBlockedAtRuleMatch(rawAtName: string): boolean {
  return BLOCKED_AT_RULES.has(decodeCssEscapes(rawAtName).toLowerCase());
}

function isBlockedBindingProp(rawPropName: string): boolean {
  return LEGACY_BINDING_PROPS.has(decodeCssEscapes(rawPropName).toLowerCase());
}

function processCssFunctions(
  input: string,
  mode: 'sanitize' | 'inspect',
): {
  output: string;
  masked: string;
  hasUnsafeUrl: boolean;
  hasLegacyExpression: boolean;
} {
  let output = '';
  let masked = '';
  let lastIndex = 0;
  let maskedLastIndex = 0;
  let hasUnsafeUrl = false;
  let hasLegacyExpression = false;

  IDENT_WITH_ESCAPES_RE.lastIndex = 0;
  while (true) {
    const match = IDENT_WITH_ESCAPES_RE.exec(input);
    if (!match) break;

    const rawName = match[0];
    const startIdx = match.index;
    let wsEnd = startIdx + rawName.length;
    while (wsEnd < input.length && /\s/.test(input[wsEnd] ?? '')) wsEnd += 1;
    if (input[wsEnd] !== '(') continue;

    const decodedName = decodeCssEscapes(rawName).toLowerCase();
    const isUrl = decodedName === 'url';
    const isImageSet =
      decodedName === 'image-set' || decodedName === '-webkit-image-set';
    const isExpression = decodedName === 'expression';
    if (!isUrl && !isImageSet && !isExpression) continue;

    if (isExpression) {
      hasLegacyExpression = true;
      if (mode === 'sanitize') {
        output += `${input.slice(lastIndex, startIdx)}/* blocked-expression */(`;
        lastIndex = wsEnd + 1;
      }
      continue;
    }

    const closeIdx = findMatchingParen(input, wsEnd);
    if (closeIdx === -1) {
      hasUnsafeUrl = true;
      if (mode === 'sanitize') {
        output += `${input.slice(lastIndex, startIdx)}${isUrl ? 'url(/* blocked-external-url */)' : '/* blocked-external-url */'}`;
        lastIndex = input.length;
      }
      break;
    }

    const inner = input.slice(wsEnd + 1, closeIdx);
    const hasEscapedName = rawName.includes('\\');
    const isSafe =
      !hasEscapedName && (isUrl ? isSafeUrlTarget(inner) : isSafeImageSetArgs(inner));

    if (!isSafe) {
      hasUnsafeUrl = true;
      if (mode === 'sanitize') {
        output += `${input.slice(lastIndex, startIdx)}${isUrl ? 'url(/* blocked-external-url */)' : '/* blocked-external-url */'}`;
        lastIndex = closeIdx + 1;
      }
    } else if (mode === 'inspect') {
      masked += `${input.slice(maskedLastIndex, startIdx)}/*safe*/`;
      maskedLastIndex = closeIdx + 1;
    }
    IDENT_WITH_ESCAPES_RE.lastIndex = closeIdx + 1;
  }

  if (mode === 'sanitize') {
    output += input.slice(lastIndex);
  } else {
    masked += input.slice(maskedLastIndex);
  }
  return { output, masked, hasUnsafeUrl, hasLegacyExpression };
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

  const decoded = decodeCssEscapes(trimmed);
  if (DECLARATION_UNSAFE_RE.test(trimmed) || DECLARATION_UNSAFE_RE.test(decoded)) {
    return false;
  }

  const check = processCssFunctions(trimmed, 'inspect');
  if (check.hasUnsafeUrl || check.hasLegacyExpression) {
    return false;
  }
  // Reject declaration-splitting semicolons outside allowlisted data:image/...;base64, URIs
  if (check.masked.includes(';')) return false;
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
 * Neutralizes `</style` breakouts, `@import`/`@charset`/`@namespace` (including backslash-escaped),
 * non-allowlisted `url(...)` / `image-set(...)` references, legacy `expression()`/`behavior:`/`-moz-binding:`,
 * and enforces the 32 KB cap.
 */
export function sanitizeCustomCss(rawCss: string, maxLength = MAX_CSS_BYTES): string {
  if (typeof rawCss !== 'string' || rawCss.length === 0) return '';

  let css = rawCss.slice(0, maxLength);
  css = css.replace(CLOSING_STYLE_RE, '/* blocked-style-close */');
  css = css.replace(AT_RULE_WITH_ESCAPES_RE, (full, atName: string) =>
    isBlockedAtRuleMatch(atName) ? '/* blocked-at-rule */' : full,
  );
  css = css.replace(PROP_COLON_WITH_ESCAPES_RE, (full, propName: string) =>
    isBlockedBindingProp(propName) ? '/* blocked-binding */:' : full,
  );
  css = processCssFunctions(css, 'sanitize').output;

  return css.slice(0, maxLength);
}

function lineHasBlockedAtRule(line: string): boolean {
  AT_RULE_WITH_ESCAPES_RE.lastIndex = 0;
  while (true) {
    const match = AT_RULE_WITH_ESCAPES_RE.exec(line);
    if (!match) return false;
    if (isBlockedAtRuleMatch(match[1] ?? '')) return true;
  }
}

function lineHasBlockedBinding(line: string): boolean {
  PROP_COLON_WITH_ESCAPES_RE.lastIndex = 0;
  while (true) {
    const match = PROP_COLON_WITH_ESCAPES_RE.exec(line);
    if (!match) return false;
    if (isBlockedBindingProp(match[1] ?? '')) return true;
  }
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

    if (lineHasBlockedAtRule(line)) {
      diagnostics.push({
        line: lineNum,
        severity: 'error',
        code: 'blocked-at-rule',
        message: '@import, @charset, and @namespace rules are blocked.',
      });
    }

    const fnCheck = processCssFunctions(line, 'inspect');
    if (fnCheck.hasUnsafeUrl) {
      diagnostics.push({
        line: lineNum,
        severity: 'error',
        code: 'external-url',
        message:
          'External, escaped, or non-allowlisted url()/image-set() references are blocked (zero tracking).',
      });
    }

    if (fnCheck.hasLegacyExpression || lineHasBlockedBinding(line)) {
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
