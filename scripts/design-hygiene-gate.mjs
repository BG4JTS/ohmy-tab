import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import {
  createDiagnostic,
  printDiagnostics,
  readSourceLine,
} from './lib/gate-reporter.mjs';

const ROOT = process.cwd();
const SRC_DIR = join(ROOT, 'src');
const UI_SCAN_DIRS = ['components', 'widgets', 'ui', 'entrypoints'];
const LINE_CAP_DIRS = ['components', 'widgets'];
const MAX_COMPONENT_LINES = 400;

const COLOR_ALLOWLIST = new Set(['src/components/widget-store-catalog.ts']);
const COLOR_ALLOW_PREFIXES = ['src/themes/'];

const CODE_EXTS = new Set(['.ts', '.tsx', '.css']);
const TSX_TS_EXTS = new Set(['.ts', '.tsx']);

function collectFiles(dir, allowedExts) {
  if (!existsSync(dir)) return [];
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(fullPath, allowedExts));
    } else if (allowedExts.has(extname(entry.name))) {
      results.push(fullPath);
    }
  }
  return results;
}

function toRelPosix(fullPath) {
  return relative(ROOT, fullPath).replaceAll('\\', '/');
}

function isColorAllowlisted(relPath) {
  if (COLOR_ALLOWLIST.has(relPath)) return true;
  return COLOR_ALLOW_PREFIXES.some((prefix) => relPath.startsWith(prefix));
}

/**
 * Strip // and /* ... *\/ comments while preserving string literals and newlines
 * so reported line numbers remain exact.
 */
function stripCommentsPreserveLines(source) {
  let out = '';
  let i = 0;
  const len = source.length;

  while (i < len) {
    const ch = source[i];
    const next = source[i + 1];

    // String literals: single, double, template
    if (ch === "'" || ch === '"' || ch === '`') {
      const quote = ch;
      out += ch;
      i += 1;
      while (i < len) {
        const c = source[i];
        out += c;
        i += 1;
        if (c === '\\' && i < len) {
          out += source[i];
          i += 1;
          continue;
        }
        if (c === quote || (quote !== '`' && c === '\n')) break;
      }
      continue;
    }

    // Line comment
    if (ch === '/' && next === '/') {
      i += 2;
      while (i < len && source[i] !== '\n') {
        i += 1;
      }
      continue;
    }

    // Block comment
    if (ch === '/' && next === '*') {
      i += 2;
      while (i < len && !(source[i] === '*' && source[i + 1] === '/')) {
        if (source[i] === '\n') out += '\n';
        i += 1;
      }
      i += 2;
      continue;
    }

    out += ch;
    i += 1;
  }

  return out;
}

const HEX_COLOR_RE =
  /(?<![&\w/-])#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})(?![0-9a-fA-F\w-])/g;
const FUNC_COLOR_RE = /\b(?:rgba?|hsla?)\s*\(/gi;
const TRANSITION_ALL_RE = /\btransition-all\b/g;
const STATIC_WIDGET_ID_RE =
  /\bid\s*=\s*(?:"omt-[^"]*"|'omt-[^']*'|\{\s*(?:"omt-[^"]*"|'omt-[^']*'|`omt-[^`$]*`)\s*\})/g;
const ARBITRARY_Z_CLASS_RE = /\bz-\[[^\]]+\]/g;
const RAW_Z_INDEX_STYLE_RE = /\bzIndex\s*:\s*(?:-?\d+|['"]-?\d+['"])/g;

const Z_INDEX_LADDER_GUIDE = [
  'Use the project Z-index ladder (.omt-z-* classes or var(--omt-z-*)):',
  '  .omt-z-backdrop (0)      < .omt-z-canvas (10)   < .omt-z-dock (20)',
  '  .omt-z-omnibar (30)      < .omt-z-showcase-hud (35)',
  '  .omt-z-popover (40)      < .omt-z-modal (50)    < .omt-z-inspector (60)',
].join('\n');

function suggestColorTokens(sourceLine, token) {
  const ctx = String(sourceLine ?? '');
  if (/\bbg-|\bbackground/i.test(ctx)) {
    return [
      `Replace "${token}" with a semantic surface/background token:`,
      '  bg-[var(--omt-bg)] | bg-[var(--omt-surface)] | bg-[var(--omt-surface-low)]',
      '  bg-[var(--omt-surface-high)] | bg-[var(--omt-primary-container)] | bg-[var(--omt-secondary-container)]',
    ].join('\n');
  }
  if (/\btext-|\bcolor\s*:/i.test(ctx)) {
    return [
      `Replace "${token}" with a semantic text token:`,
      '  text-[var(--omt-on-surface)] | text-[var(--omt-on-surface-variant)]',
      '  text-[var(--omt-primary)] | text-[var(--omt-on-primary)] | text-[var(--omt-danger)]',
    ].join('\n');
  }
  if (/\bborder-|\boutline-|\bring-|\bstroke/i.test(ctx)) {
    return [
      `Replace "${token}" with a semantic border/outline token:`,
      '  border-[var(--omt-outline-variant)] | border-[var(--omt-outline)] | border-[var(--omt-primary)]',
    ].join('\n');
  }
  return [
    `Replace "${token}" with a semantic --omt-* CSS token (see src/styles/globals.css):`,
    '  Surfaces: --omt-bg, --omt-surface-low, --omt-surface, --omt-surface-high',
    '  Text:     --omt-on-surface, --omt-on-surface-variant, --omt-on-primary',
    '  Borders:  --omt-outline-variant, --omt-outline   Accent: --omt-primary, --omt-danger',
  ].join('\n');
}

function pushLineMatches(violations, rule, relPath, raw, lines, regex, buildDiag) {
  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx];
    regex.lastIndex = 0;
    let match = regex.exec(line);
    while (match !== null) {
      const lineNum = idx + 1;
      const sourceLine = readSourceLine(raw, lineNum);
      violations.push(
        createDiagnostic({
          rule,
          file: relPath,
          line: lineNum,
          sourceLine,
          ...buildDiag(match[0], sourceLine),
        }),
      );
      match = regex.exec(line);
    }
  }
}

function runDesignHygieneGate() {
  const startMs = performance.now();
  const violations = [];

  // Rule (b): No transition-all anywhere in src/**/*.{ts,tsx,css}
  const allSrcFiles = collectFiles(SRC_DIR, CODE_EXTS);
  for (const fullPath of allSrcFiles) {
    const relPath = toRelPosix(fullPath);
    const raw = readFileSync(fullPath, 'utf8');
    const stripped = stripCommentsPreserveLines(raw);
    const lines = stripped.split(/\r?\n/);

    pushLineMatches(
      violations,
      'no-transition-all',
      relPath,
      raw,
      lines,
      TRANSITION_ALL_RE,
      (token) => ({
        why: `"${token}" animates layout properties unnecessarily and hurts frame stability.`,
        how: [
          'Specify exact properties instead:',
          '  transition-colors | transition-opacity | transition-transform',
          '  or transition-[transform,opacity,background-color]',
        ].join('\n'),
        fix: 'pnpm audit:hygiene',
      }),
    );
  }

  // Rules (a) & (d): No hardcoded colors and no arbitrary z-index in UI dirs
  for (const subDir of UI_SCAN_DIRS) {
    const files = collectFiles(join(SRC_DIR, subDir), CODE_EXTS);
    for (const fullPath of files) {
      const relPath = toRelPosix(fullPath);
      const raw = readFileSync(fullPath, 'utf8');
      const stripped = stripCommentsPreserveLines(raw);
      const lines = stripped.split(/\r?\n/);

      if (!isColorAllowlisted(relPath)) {
        const colorLines = lines.map((line) =>
          line.replace(/url\(#[^)]+\)/gi, 'url()'),
        );
        pushLineMatches(
          violations,
          'no-hardcoded-color',
          relPath,
          raw,
          colorLines,
          HEX_COLOR_RE,
          (token, sourceLine) => ({
            why: `Hardcoded color "${token}" breaks light/dark modes and multi-paradigm theming (Zen / M3 / Mono).`,
            how: suggestColorTokens(sourceLine, token),
            fix: 'pnpm audit:hygiene',
          }),
        );
        pushLineMatches(
          violations,
          'no-hardcoded-color',
          relPath,
          raw,
          colorLines,
          FUNC_COLOR_RE,
          (token, sourceLine) => ({
            why: `Hardcoded functional color "${token}...)" breaks light/dark modes and multi-paradigm theming.`,
            how: suggestColorTokens(sourceLine, `${token}...)`),
            fix: 'pnpm audit:hygiene',
          }),
        );
      }

      pushLineMatches(
        violations,
        'no-arbitrary-z-index',
        relPath,
        raw,
        lines,
        ARBITRARY_Z_CLASS_RE,
        (token) => ({
          why: `Arbitrary z-index class "${token}" causes stacking conflicts across overlays and portals.`,
          how: Z_INDEX_LADDER_GUIDE,
          fix: 'pnpm audit:hygiene',
        }),
      );
      pushLineMatches(
        violations,
        'no-arbitrary-z-index',
        relPath,
        raw,
        lines,
        RAW_Z_INDEX_STYLE_RE,
        (token) => ({
          why: `Raw numeric inline "${token}" bypasses the global Portal Z-index ladder.`,
          how: Z_INDEX_LADDER_GUIDE,
          fix: 'pnpm audit:hygiene',
        }),
      );
    }
  }

  // Rule (c): No static id="omt-..." inside src/widgets/**
  const widgetFiles = collectFiles(join(SRC_DIR, 'widgets'), TSX_TS_EXTS);
  for (const fullPath of widgetFiles) {
    const relPath = toRelPosix(fullPath);
    const raw = readFileSync(fullPath, 'utf8');
    const stripped = stripCommentsPreserveLines(raw);
    const lines = stripped.split(/\r?\n/);

    pushLineMatches(
      violations,
      'no-static-widget-id',
      relPath,
      raw,
      lines,
      STATIC_WIDGET_ID_RE,
      (token) => ({
        why: `Static DOM id (${token}) collides when multiple instances of the same widget are on the desktop.`,
        how: [
          'Generate a unique per-instance ID with React useId():',
          "  import { useId } from 'react';",
          '  const inputId = useId();',
          '  <input id={inputId} />',
        ].join('\n'),
        fix: 'pnpm audit:hygiene',
      }),
    );
  }

  // Rule (e): File line-count cap (<= 400 lines) for .tsx under src/components/ and src/widgets/
  for (const subDir of LINE_CAP_DIRS) {
    const tsxFiles = collectFiles(join(SRC_DIR, subDir), new Set(['.tsx']));
    for (const fullPath of tsxFiles) {
      const relPath = toRelPosix(fullPath);
      const raw = readFileSync(fullPath, 'utf8');
      const rawLines = raw.split(/\r?\n/);
      const lineCount =
        raw.endsWith('\n') && rawLines.length > 0
          ? rawLines.length - 1
          : rawLines.length;
      if (lineCount > MAX_COMPONENT_LINES) {
        violations.push(
          createDiagnostic({
            rule: 'max-component-lines',
            file: relPath,
            line: lineCount,
            why: `Component has ${lineCount} lines (limit <= ${MAX_COMPONENT_LINES}). Large components slow reviews and obscure state flow.`,
            how: [
              'Split into smaller cohesive modules (e.g. same folder):',
              '  1. Extract state/effects into a custom hook (use-*.ts)',
              '  2. Extract distinct UI sections into sub-panel components (*Panel.tsx)',
              '  3. Move pure formatting/calculation helpers into a .ts utility',
            ].join('\n'),
            fix: 'pnpm audit:hygiene',
          }),
        );
      }
    }
  }

  const elapsedMs = (performance.now() - startMs).toFixed(1);

  console.log(`\n=== OhMyTab Gate 6: Design Hygiene Audit (${elapsedMs} ms) ===`);

  if (violations.length === 0) {
    console.log(
      '[PASS] Zero design hygiene violations across colors, transitions, widget IDs, z-index & file size.\n',
    );
    return;
  }

  printDiagnostics(violations, {
    banner: `[DESIGN HYGIENE GATE FAILED] ${violations.length} violation(s):`,
    footer: 'Re-run after editing: pnpm audit:hygiene',
  });
  process.exit(1);
}

runDesignHygieneGate();
