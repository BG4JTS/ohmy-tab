import { evaluateSafeMath } from '@/utils/safe-math';

const FORBIDDEN_SEGMENTS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_EACH_ITEMS = 100;

export interface ExprContext {
  data?: Record<string, unknown>;
  config?: Record<string, unknown>;
  system?: Record<string, unknown>;
  item?: unknown;
  index?: number;
  [key: string]: unknown;
}

/**
 * Splits a path like `sources.weather.items[0].temp` into safe lookup segments.
 */
function parsePathSegments(rawPath: string): string[] | null {
  const path = rawPath.trim();
  if (!path || path.length > 256) return null;

  const segments: string[] = [];
  let token = '';
  let i = 0;

  while (i < path.length) {
    const ch = path[i];
    if (ch === '.') {
      if (token) {
        segments.push(token);
        token = '';
      }
      i += 1;
    } else if (ch === '[') {
      if (token) {
        segments.push(token);
        token = '';
      }
      const close = path.indexOf(']', i + 1);
      if (close === -1) return null;
      const inner = path.slice(i + 1, close).trim();
      const unquoted =
        (inner.startsWith('"') && inner.endsWith('"')) ||
        (inner.startsWith("'") && inner.endsWith("'"))
          ? inner.slice(1, -1)
          : inner;
      if (!unquoted) return null;
      segments.push(unquoted);
      i = close + 1;
    } else {
      token += ch;
      i += 1;
    }
  }
  if (token) segments.push(token);

  for (const seg of segments) {
    if (FORBIDDEN_SEGMENTS.has(seg)) return null;
  }
  return segments;
}

/**
 * Zero-eval property lookup with strict prototype-pollution blocking.
 */
export function resolvePath(ctx: ExprContext, rawPath: string): unknown {
  const trimmed = rawPath.trim();
  if (trimmed === '$item') return ctx.item;
  if (trimmed === '$index') return ctx.index;

  const segments = parsePathSegments(trimmed);
  if (!segments || segments.length === 0) return undefined;

  let current: unknown = ctx;
  for (const seg of segments) {
    if (current === null || current === undefined) return undefined;
    if (Array.isArray(current)) {
      if (seg === 'length') {
        current = current.length;
        continue;
      }
      const idx = Number(seg);
      if (!Number.isInteger(idx) || idx < 0 || idx >= current.length) {
        return undefined;
      }
      current = current[idx];
      continue;
    }
    if (typeof current === 'object') {
      if (!Object.hasOwn(current, seg)) return undefined;
      current = (current as Record<string, unknown>)[seg];
      continue;
    }
    if (typeof current === 'string' && seg === 'length') {
      current = current.length;
      continue;
    }
    return undefined;
  }
  return current;
}

function parseLiteral(expr: string): { matched: boolean; value: unknown } {
  const trimmed = expr.trim();
  if (trimmed === 'true') return { matched: true, value: true };
  if (trimmed === 'false') return { matched: true, value: false };
  if (trimmed === 'null') return { matched: true, value: null };
  if (trimmed === 'undefined') return { matched: true, value: undefined };
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return { matched: true, value: trimmed.slice(1, -1) };
  }
  if (/^-?\d+(?:\.\d+)?$/.test(trimmed)) {
    return { matched: true, value: Number(trimmed) };
  }
  return { matched: false, value: undefined };
}

function splitTopLevel(input: string, delimiter: string): string[] {
  const parts: string[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  let parenDepth = 0;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i] ?? '';
    if (quote) {
      current += ch;
      if (ch === quote && input[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === '(') {
      parenDepth += 1;
      current += ch;
      continue;
    }
    if (ch === ')') {
      parenDepth = Math.max(0, parenDepth - 1);
      current += ch;
      continue;
    }
    if (parenDepth === 0 && input.slice(i, i + delimiter.length) === delimiter) {
      parts.push(current.trim());
      current = '';
      i += delimiter.length - 1;
      continue;
    }
    current += ch;
  }
  if (current.trim() || parts.length > 0) {
    parts.push(current.trim());
  }
  return parts;
}

function formatCompactNumber(val: unknown): string {
  const num = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(num)) return String(val ?? '');
  const abs = Math.abs(num);
  if (abs >= 1_000_000_000)
    return `${(num / 1_000_000_000).toFixed(1).replace(/\.0$/, '')}B`;
  if (abs >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  if (abs >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  return String(Math.round(num * 100) / 100);
}

function formatRelativeTime(val: unknown): string {
  if (val === null || val === undefined || val === '') return '';
  const ts =
    typeof val === 'number' ? (val < 1e12 ? val * 1000 : val) : Date.parse(String(val));
  if (!Number.isFinite(ts)) return String(val);
  const diffSec = Math.round((ts - Date.now()) / 1000);
  const abs = Math.abs(diffSec);
  const suffix = diffSec < 0 ? 'ago' : '';
  const prefix = diffSec >= 0 ? 'in ' : '';

  if (abs < 60) return diffSec < 0 ? 'just now' : 'in <1m';
  if (abs < 3600) {
    const m = Math.floor(abs / 60);
    return diffSec < 0 ? `${m}m ${suffix}` : `${prefix}${m}m`;
  }
  if (abs < 86400) {
    const h = Math.floor(abs / 3600);
    return diffSec < 0 ? `${h}h ${suffix}` : `${prefix}${h}h`;
  }
  const d = Math.floor(abs / 86400);
  return diffSec < 0 ? `${d}d ${suffix}` : `${prefix}${d}d`;
}

function formatDateValue(val: unknown, pattern = 'YYYY-MM-DD'): string {
  if (val === null || val === undefined || val === '') return '';
  const date =
    typeof val === 'number'
      ? new Date(val < 1e12 ? val * 1000 : val)
      : new Date(String(val));
  if (Number.isNaN(date.getTime())) return String(val);

  const yyyy = String(date.getFullYear());
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const hh = String(date.getHours()).padStart(2, '0');
  const min = String(date.getMinutes()).padStart(2, '0');

  if (pattern === 'short') return `${mm}/${dd}`;
  if (pattern === 'time') return `${hh}:${min}`;
  return pattern
    .replaceAll('YYYY', yyyy)
    .replaceAll('MM', mm)
    .replaceAll('DD', dd)
    .replaceAll('HH', hh)
    .replaceAll('mm', min);
}

function stripQuotes(raw: string): string {
  const t = raw.trim();
  if (
    (t.startsWith('"') && t.endsWith('"')) ||
    (t.startsWith("'") && t.endsWith("'"))
  ) {
    return t.slice(1, -1);
  }
  return t;
}

function applyPipe(value: unknown, pipeExpr: string): unknown {
  const colonIdx = pipeExpr.indexOf(':');
  const name = (colonIdx === -1 ? pipeExpr : pipeExpr.slice(0, colonIdx)).trim();
  const rawArg =
    colonIdx === -1 ? undefined : stripQuotes(pipeExpr.slice(colonIdx + 1));

  switch (name) {
    case 'compactNumber':
      return formatCompactNumber(value);
    case 'fixed': {
      const num = typeof value === 'number' ? value : Number(value);
      const digits = Math.max(0, Math.min(6, Number.parseInt(rawArg ?? '2', 10) || 0));
      return Number.isFinite(num) ? num.toFixed(digits) : String(value ?? '');
    }
    case 'round': {
      const num = typeof value === 'number' ? value : Number(value);
      return Number.isFinite(num) ? Math.round(num) : value;
    }
    case 'percent': {
      const num = typeof value === 'number' ? value : Number(value);
      return Number.isFinite(num) ? `${Math.round(num)}%` : String(value ?? '');
    }
    case 'relativeTime':
      return formatRelativeTime(value);
    case 'dateFormat':
      return formatDateValue(value, rawArg || 'YYYY-MM-DD');
    case 'truncate': {
      const str = String(value ?? '');
      const maxLen = Math.max(
        4,
        Math.min(500, Number.parseInt(rawArg ?? '60', 10) || 60),
      );
      return str.length > maxLen ? `${str.slice(0, maxLen - 1)}…` : str;
    }
    case 'default': {
      const empty =
        value === null ||
        value === undefined ||
        value === '' ||
        (typeof value === 'number' && Number.isNaN(value));
      return empty ? (rawArg ?? '') : value;
    }
    case 'upper':
      return String(value ?? '').toUpperCase();
    case 'lower':
      return String(value ?? '').toLowerCase();
    case 'length':
      if (Array.isArray(value) || typeof value === 'string') return value.length;
      return 0;
    case 'pickByDay': {
      const pool = Array.isArray(value)
        ? value
        : String(value ?? '')
            .split(/[,，|]/)
            .map((s) => s.trim())
            .filter(Boolean);
      if (pool.length === 0) return rawArg ?? '';
      const now = new Date();
      const dayKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
      let hash = 2166136261;
      const salt = rawArg ?? '';
      const seedStr = `${dayKey}:${salt}`;
      for (let i = 0; i < seedStr.length; i += 1) {
        hash ^= seedStr.charCodeAt(i);
        hash = Math.imul(hash, 16777619);
      }
      return pool[(hash >>> 0) % pool.length];
    }
    case 'pickByIndex': {
      const pool = String(rawArg ?? '')
        .split(/[,，|]/)
        .map((s) => s.trim())
        .filter(Boolean);
      if (pool.length === 0) return value ?? '';
      const idx = Math.abs(Math.floor(Number(value) || 0));
      return pool[idx % pool.length];
    }
    case 'split':
      return String(value ?? '')
        .split(rawArg || ',')
        .map((s) => s.trim())
        .filter(Boolean);
    default:
      return value;
  }
}

function evaluateCalc(inner: string, ctx: ExprContext): number | null {
  const replaced = inner.replace(/\b([a-zA-Z_$][a-zA-Z0-9_$.[\]]*)\b/g, (match) => {
    const resolved = resolvePath(ctx, match);
    const num = typeof resolved === 'number' ? resolved : Number(resolved);
    return Number.isFinite(num) ? String(num) : '0';
  });
  const result = evaluateSafeMath(replaced);
  if (result === null) return null;
  const num = Number(result);
  return Number.isFinite(num) ? num : null;
}

/**
 * Evaluates a single declarative expression (literal, path, `calc(...)`, or pipe chain).
 */
export function evaluateExpr(rawExpr: string, ctx: ExprContext): unknown {
  const expr = rawExpr.trim();
  if (!expr) return '';

  const segments = splitTopLevel(expr, '|');
  const head = segments[0] ?? '';

  let value: unknown;
  if (head.startsWith('calc(') && head.endsWith(')')) {
    value = evaluateCalc(head.slice(5, -1), ctx);
  } else {
    const lit = parseLiteral(head);
    value = lit.matched ? lit.value : resolvePath(ctx, head);
  }

  for (let i = 1; i < segments.length; i += 1) {
    const pipe = segments[i];
    if (pipe) {
      value = applyPipe(value, pipe);
    }
  }
  return value;
}

/**
 * Interpolates all `{{ ... }}` placeholders inside a template string.
 */
export function interpolateTemplate(template: string, ctx: ExprContext): string {
  if (!template.includes('{{')) return template;
  return template.replace(/\{\{([^}]+)\}\}/g, (_match, inner: string) => {
    const val = evaluateExpr(inner, ctx);
    if (val === null || val === undefined) return '';
    return String(val);
  });
}

function evaluateAtomicCondition(raw: string, ctx: ExprContext): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('!')) {
    return !evaluateAtomicCondition(trimmed.slice(1), ctx);
  }

  const operators = ['>=', '<=', '==', '!=', '>', '<'] as const;
  for (const op of operators) {
    const parts = splitTopLevel(trimmed, op);
    if (parts.length === 2) {
      const left = evaluateExpr(parts[0] ?? '', ctx);
      const right = evaluateExpr(parts[1] ?? '', ctx);
      switch (op) {
        case '==':
          return left === right || String(left) === String(right);
        case '!=':
          return left !== right && String(left) !== String(right);
        case '>':
          return Number(left) > Number(right);
        case '<':
          return Number(left) < Number(right);
        case '>=':
          return Number(left) >= Number(right);
        case '<=':
          return Number(left) <= Number(right);
      }
    }
  }

  const val = evaluateExpr(trimmed, ctx);
  if (Array.isArray(val)) return val.length > 0;
  return Boolean(val);
}

/**
 * Evaluates a `when` condition string with `||`, `&&`, `!`, and comparisons (zero eval).
 */
export function evaluateCondition(when: string | undefined, ctx: ExprContext): boolean {
  if (!when?.trim()) return true;
  const orBranches = splitTopLevel(when, '||');
  return orBranches.some((branch) => {
    const andClauses = splitTopLevel(branch, '&&');
    return andClauses.every((clause) => evaluateAtomicCondition(clause, ctx));
  });
}

/**
 * Resolves an `each` array expression with an enforced item limit.
 */
export function resolveEachItems(
  eachExpr: string,
  ctx: ExprContext,
  limit?: number,
): unknown[] {
  const resolved = evaluateExpr(eachExpr, ctx);
  if (!Array.isArray(resolved)) return [];
  const cap = Math.max(1, Math.min(limit ?? MAX_EACH_ITEMS, MAX_EACH_ITEMS));
  return resolved.slice(0, cap);
}
