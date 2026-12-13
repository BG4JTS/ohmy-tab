import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join, relative } from 'node:path';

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

function pushLineMatches(violations, rule, relPath, lines, regex, formatDetail) {
  for (let idx = 0; idx < lines.length; idx += 1) {
    const line = lines[idx];
    regex.lastIndex = 0;
    let match = regex.exec(line);
    while (match !== null) {
      violations.push({
        rule,
        file: relPath,
        line: idx + 1,
        detail: formatDetail(match[0]),
      });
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
      lines,
      TRANSITION_ALL_RE,
      (token) =>
        `Forbidden "${token}" — use explicit property transitions (e.g. transition-colors, transition-opacity, transition-transform).`,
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
          colorLines,
          HEX_COLOR_RE,
          (token) =>
            `Hardcoded hex color "${token}" — use semantic --omt-* CSS tokens.`,
        );
        pushLineMatches(
          violations,
          'no-hardcoded-color',
          relPath,
          colorLines,
          FUNC_COLOR_RE,
          (token) =>
            `Hardcoded functional color "${token}..." — use semantic --omt-* CSS tokens.`,
        );
      }

      pushLineMatches(
        violations,
        'no-arbitrary-z-index',
        relPath,
        lines,
        ARBITRARY_Z_CLASS_RE,
        (token) =>
          `Arbitrary z-index class "${token}" — use semantic .omt-z-* ladder classes.`,
      );
      pushLineMatches(
        violations,
        'no-arbitrary-z-index',
        relPath,
        lines,
        RAW_Z_INDEX_STYLE_RE,
        (token) =>
          `Raw numeric inline "${token}" — use var(--omt-z-*) or semantic .omt-z-* classes.`,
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
      lines,
      STATIC_WIDGET_ID_RE,
      (token) =>
        `Static widget DOM id (${token}) breaks multi-instance widgets — use React useId().`,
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
        violations.push({
          rule: 'max-component-lines',
          file: relPath,
          line: lineCount,
          detail: `File has ${lineCount} lines (limit <= ${MAX_COMPONENT_LINES}). Split into cohesive sub-modules.`,
        });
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

  const countsByRule = new Map();
  for (const v of violations) {
    countsByRule.set(v.rule, (countsByRule.get(v.rule) ?? 0) + 1);
  }

  console.error(`\n[DESIGN HYGIENE GATE FAILED] ${violations.length} violation(s):`);
  for (const [rule, count] of countsByRule.entries()) {
    console.error(`  • ${rule}: ${count}`);
  }
  console.error('');
  for (const v of violations) {
    console.error(`  [${v.rule}] ${v.file}:${v.line} — ${v.detail}`);
  }
  console.error('');
  process.exit(1);
}

runDesignHygieneGate();
