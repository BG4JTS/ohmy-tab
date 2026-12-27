import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { join, relative } from 'node:path';
import { createDiagnostic, printDiagnostics } from './lib/gate-reporter.mjs';

const ROOT = process.cwd();
const SRC_DIR = join(ROOT, 'src');
const LOCALES_DIR = join(SRC_DIR, 'i18n', 'locales');
const BASE_LOCALE = 'en-US';
const EXPECTED_NAMESPACES = [
  'core',
  'desktop',
  'studio',
  'style-editor',
  'wallpaper',
  'store',
  'widgets',
  'debug',
  'help',
];

const MAX_CORE_KEYS = 80;
const MAX_CORE_RAW_BYTES = 4.5 * 1024;
const LAZY_NAMESPACES = EXPECTED_NAMESPACES.filter((ns) => ns !== 'core');
const FIX_MODE = process.argv.includes('--fix');
const STRICT_TODO = process.argv.includes('--strict-todo');

function formatSingleQuotedTs(value) {
  return `'${String(value)
    .replaceAll('\\', '\\\\')
    .replaceAll("'", "\\'")
    .replaceAll('\r', '')
    .replaceAll('\n', '\\n')}'`;
}

function appendMissingKeysToFile(filePath, missingEntries) {
  if (missingEntries.length === 0 || !existsSync(filePath)) return 0;
  const raw = readFileSync(filePath, 'utf8');
  const closeIdx = raw.lastIndexOf('}');
  if (closeIdx === -1) return 0;

  const before = raw.slice(0, closeIdx);
  const after = raw.slice(closeIdx);
  const trimmedBefore = before.trimEnd();
  const needsComma =
    trimmedBefore.length > 0 &&
    !trimmedBefore.endsWith('{') &&
    !trimmedBefore.endsWith(',');

  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  const entryLines = missingEntries.map(
    ([key, baseVal]) =>
      `  ${formatSingleQuotedTs(key)}: ${formatSingleQuotedTs(`TODO: ${baseVal}`)},`,
  );

  const prefix = needsComma ? `${trimmedBefore},${eol}` : `${before}`;
  const updated = `${prefix}${entryLines.join(eol)}${eol}${after}`;
  writeFileSync(filePath, updated, 'utf8');
  return missingEntries.length;
}

function walkSourceFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkSourceFiles(fullPath));
    } else if (/\.(ts|tsx)$/.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

/**
 * Parse a flat string-literal TypeScript dictionary export (`export const ... = { ... }`).
 * Supports single-quoted, double-quoted, and multi-line concatenated string values.
 */
function parseLocaleDict(filePath) {
  const source = readFileSync(filePath, 'utf8');
  const entries = new Map();
  const duplicates = [];

  // Strip block comments and line comments outside string literals
  let stripped = '';
  let inSingle = false;
  let inDouble = false;
  for (let i = 0; i < source.length; i += 1) {
    const ch = source[i];
    const next = source[i + 1];
    if (!inSingle && !inDouble && ch === '/' && next === '*') {
      const end = source.indexOf('*/', i + 2);
      if (end === -1) break;
      i = end + 1;
      continue;
    }
    if (!inSingle && !inDouble && ch === '/' && next === '/') {
      const end = source.indexOf('\n', i + 2);
      if (end === -1) break;
      stripped += '\n';
      i = end;
      continue;
    }
    if (ch === "'" && !inDouble && source[i - 1] !== '\\') {
      inSingle = !inSingle;
    } else if (ch === '"' && !inSingle && source[i - 1] !== '\\') {
      inDouble = !inDouble;
    }
    stripped += ch;
  }

  const braceStart = stripped.indexOf('{');
  const braceEnd = stripped.lastIndexOf('}');
  if (braceStart === -1 || braceEnd === -1 || braceEnd <= braceStart) {
    return { entries, duplicates };
  }

  const body = stripped.slice(braceStart + 1, braceEnd);
  const pairRe =
    /['"]([a-zA-Z0-9._-]+)['"]\s*:\s*(?:'((?:\\.|[^'\\])*)'|"((?:\\.|[^"\\])*)")/g;
  for (const match of body.matchAll(pairRe)) {
    const key = match[1];
    const rawVal = match[2] ?? match[3] ?? '';
    const value = rawVal
      .replaceAll("\\'", "'")
      .replaceAll('\\"', '"')
      .replaceAll('\\n', '\n')
      .replaceAll('\\\\', '\\');
    if (entries.has(key)) {
      duplicates.push(key);
    }
    entries.set(key, value);
  }

  return { entries, duplicates };
}

/**
 * Extract placeholder variable names from a message template.
 * Handles both `{name}` and `{count, plural, one {# item} other {# items}}`.
 */
function extractPlaceholders(template) {
  const names = new Set();
  let i = 0;

  while (i < template.length) {
    const openIdx = template.indexOf('{', i);
    if (openIdx === -1) break;

    let depth = 1;
    let j = openIdx + 1;
    while (j < template.length && depth > 0) {
      if (template[j] === '{') depth += 1;
      else if (template[j] === '}') depth -= 1;
      j += 1;
    }

    if (depth !== 0) break;

    const inner = template.slice(openIdx + 1, j - 1).trim();
    const commaIdx = inner.indexOf(',');
    const name = (commaIdx === -1 ? inner : inner.slice(0, commaIdx)).trim();
    if (name && !name.startsWith('#')) {
      names.add(name);
    }
    i = j;
  }

  return [...names].sort();
}

function collectDynamicPatterns(files) {
  const patterns = [];
  const templateCallRe = /\bt\(\s*`([^`]+)`/g;
  for (const { content } of files) {
    for (const match of content.matchAll(templateCallRe)) {
      const tpl = match[1];
      if (!tpl.includes('${')) continue;
      const escaped = tpl
        .replaceAll(/[.*+?^${}()|[\]\\]/g, '\\$&')
        .replaceAll(/\\\$\\\{[^}]+\\\}/g, '[a-zA-Z0-9._-]+');
      patterns.push(new RegExp(`^${escaped}$`));
    }
  }
  return patterns;
}

function runI18nAuditGate() {
  const diagnostics = [];
  const todoWarnings = [];
  const fixedCounts = new Map();

  if (!existsSync(LOCALES_DIR)) {
    printDiagnostics([
      createDiagnostic({
        rule: 'missing-locales-dir',
        file: 'src/i18n/locales',
        why: 'The i18n locales directory is missing.',
        how: 'Restore src/i18n/locales/ from git history.',
        fix: 'git checkout -- src/i18n/locales',
      }),
    ]);
    process.exit(1);
  }

  const locales = readdirSync(LOCALES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  if (!locales.includes(BASE_LOCALE)) {
    diagnostics.push(
      createDiagnostic({
        rule: 'key-parity',
        file: 'src/i18n/locales',
        why: `Missing base locale directory "${BASE_LOCALE}" (source of truth for all keys).`,
        how: `Ensure src/i18n/locales/${BASE_LOCALE}/ exists with all ${EXPECTED_NAMESPACES.length} namespace files.`,
        fix: 'pnpm audit:i18n',
      }),
    );
  }

  // Load all (locale, namespace) dictionaries
  const dicts = new Map();
  let totalBaseKeys = 0;

  for (const locale of locales) {
    const nsMap = new Map();
    const seenAcrossNs = new Map();

    for (const ns of EXPECTED_NAMESPACES) {
      const relFile = `src/i18n/locales/${locale}/${ns}.ts`;
      const filePath = join(LOCALES_DIR, locale, `${ns}.ts`);
      if (!existsSync(filePath)) {
        diagnostics.push(
          createDiagnostic({
            rule: 'key-parity',
            file: relFile,
            why: `Locale "${locale}" is missing required namespace file "${ns}.ts".`,
            how: `Copy src/i18n/locales/${BASE_LOCALE}/${ns}.ts to ${relFile} and translate values.`,
            fix: 'pnpm audit:i18n',
          }),
        );
        continue;
      }

      const { entries, duplicates } = parseLocaleDict(filePath);
      for (const dup of duplicates) {
        diagnostics.push(
          createDiagnostic({
            rule: 'key-parity',
            file: relFile,
            why: `Duplicate key "${dup}" appears more than once in ${locale}/${ns}.ts.`,
            how: `Keep only one "${dup}" entry in ${relFile}.`,
            fix: 'pnpm audit:i18n',
          }),
        );
      }

      for (const [k, v] of entries) {
        if (v.trim().length === 0) {
          diagnostics.push(
            createDiagnostic({
              rule: 'key-parity',
              file: relFile,
              why: `Translation value for "${k}" is empty.`,
              how: `Provide a non-empty string for "${k}" in ${relFile}.`,
              fix: 'pnpm audit:i18n',
            }),
          );
        } else if (v.trimStart().startsWith('TODO:')) {
          const diag = createDiagnostic({
            rule: 'no-todo-placeholder',
            file: relFile,
            why: `Translation value for "${k}" still contains an untranslated "TODO:" placeholder.`,
            how: `Replace the "TODO:" placeholder for "${k}" with a real ${locale} translation before release.`,
            fix: 'pnpm audit:i18n --strict-todo',
          });
          if (STRICT_TODO) {
            diagnostics.push(diag);
          } else {
            todoWarnings.push(diag);
          }
        }
        const prevNs = seenAcrossNs.get(k);
        if (prevNs) {
          diagnostics.push(
            createDiagnostic({
              rule: 'key-parity',
              file: relFile,
              why: `Key "${k}" is duplicated across namespaces "${prevNs}" and "${ns}" in ${locale}.`,
              how: `Rename one key or remove the duplicate from "${prevNs}.ts" or "${ns}.ts".`,
              fix: 'pnpm audit:i18n',
            }),
          );
        } else {
          seenAcrossNs.set(k, ns);
        }
      }

      nsMap.set(ns, entries);

      // Check 4: core-budget
      if (ns === 'core') {
        const rawBytes = statSync(filePath).size;
        if (entries.size > MAX_CORE_KEYS) {
          diagnostics.push(
            createDiagnostic({
              rule: 'core-budget',
              file: relFile,
              why: `${locale}/core.ts has ${entries.size} keys (limit <= ${MAX_CORE_KEYS}); core loads eagerly on Frame 1.`,
              how: [
                'Move non-Frame-1 strings to one of the 8 lazy-loaded namespaces:',
                `  ${LAZY_NAMESPACES.join(', ')}`,
                "Then load it on demand via useI18n('<namespace>').",
              ].join('\n'),
              fix: 'pnpm audit:i18n',
            }),
          );
        }
        if (rawBytes > MAX_CORE_RAW_BYTES) {
          diagnostics.push(
            createDiagnostic({
              rule: 'core-budget',
              file: relFile,
              why: `${locale}/core.ts is ${(rawBytes / 1024).toFixed(2)} KB raw (limit <= ${(MAX_CORE_RAW_BYTES / 1024).toFixed(1)} KB).`,
              how: [
                'Move non-Frame-1 strings to one of the 8 lazy-loaded namespaces:',
                `  ${LAZY_NAMESPACES.join(', ')}`,
              ].join('\n'),
              fix: 'pnpm audit:i18n',
            }),
          );
        }
      }
    }

    dicts.set(locale, nsMap);
  }

  const baseNsMap = dicts.get(BASE_LOCALE);

  // Check 1 & 2: key-parity & placeholder-parity
  if (baseNsMap) {
    for (const ns of EXPECTED_NAMESPACES) {
      const baseEntries = baseNsMap.get(ns);
      if (!baseEntries) continue;
      totalBaseKeys += baseEntries.size;

      for (const locale of locales) {
        if (locale === BASE_LOCALE) continue;
        const targetEntries = dicts.get(locale)?.get(ns);
        if (!targetEntries) continue;
        const relFile = `src/i18n/locales/${locale}/${ns}.ts`;
        const filePath = join(LOCALES_DIR, locale, `${ns}.ts`);
        const missingForFile = [];

        for (const [key, baseVal] of baseEntries) {
          if (!targetEntries.has(key)) {
            if (FIX_MODE) {
              missingForFile.push([key, baseVal]);
              targetEntries.set(key, `TODO: ${baseVal}`);
              continue;
            }
            diagnostics.push(
              createDiagnostic({
                rule: 'key-parity',
                file: relFile,
                why: `Missing translation key "${key}" (present in ${BASE_LOCALE}/${ns}.ts).`,
                how: [
                  `Add this entry to ${relFile}:`,
                  `  ${formatSingleQuotedTs(key)}: ${formatSingleQuotedTs(`TODO: ${baseVal}`)},  // ${BASE_LOCALE}: ${JSON.stringify(baseVal)}`,
                ].join('\n'),
                fix: 'pnpm audit:i18n --fix',
              }),
            );
            continue;
          }
          const basePh = extractPlaceholders(baseVal);
          const targetPh = extractPlaceholders(targetEntries.get(key));
          if (basePh.join(',') !== targetPh.join(',')) {
            diagnostics.push(
              createDiagnostic({
                rule: 'placeholder-parity',
                file: relFile,
                why: `Key "${key}" has placeholders [${targetPh.join(', ')}], expected [${basePh.join(', ')}] from ${BASE_LOCALE}.`,
                how: [
                  `Preserve all placeholder names verbatim (${BASE_LOCALE}):`,
                  `  ${formatSingleQuotedTs(key)}: ${JSON.stringify(baseVal)}`,
                ].join('\n'),
                fix: 'pnpm audit:i18n',
              }),
            );
          }
        }

        if (FIX_MODE && missingForFile.length > 0) {
          const added = appendMissingKeysToFile(filePath, missingForFile);
          if (added > 0) {
            fixedCounts.set(relFile, added);
          }
        }

        for (const key of targetEntries.keys()) {
          if (!baseEntries.has(key)) {
            diagnostics.push(
              createDiagnostic({
                rule: 'key-parity',
                file: relFile,
                why: `Extra key "${key}" is not defined in ${BASE_LOCALE}/${ns}.ts.`,
                how: `Remove "${key}" from ${relFile}, or add the canonical English entry to src/i18n/locales/${BASE_LOCALE}/${ns}.ts.`,
                fix: 'pnpm audit:i18n',
              }),
            );
          }
        }
      }
    }
  }

  // Scan src/ files for Checks 3 & 5
  const allSrcFiles = walkSourceFiles(SRC_DIR).map((filePath) => ({
    filePath,
    rel: relative(ROOT, filePath).replaceAll('\\', '/'),
    content: readFileSync(filePath, 'utf8'),
  }));

  const nonI18nFiles = allSrcFiles.filter((f) => !f.rel.startsWith('src/i18n/'));
  const dynamicPatterns = collectDynamicPatterns(nonI18nFiles);

  // Check 3: dead-key-scan
  if (baseNsMap) {
    for (const ns of EXPECTED_NAMESPACES) {
      const baseEntries = baseNsMap.get(ns);
      if (!baseEntries) continue;

      for (const key of baseEntries.keys()) {
        const quotedSingle = `'${key}'`;
        const quotedDouble = `"${key}"`;
        const usedLiterally = nonI18nFiles.some(
          (f) => f.content.includes(quotedSingle) || f.content.includes(quotedDouble),
        );
        if (usedLiterally) continue;

        const usedDynamically = dynamicPatterns.some((re) => re.test(key));
        if (usedDynamically) continue;

        diagnostics.push(
          createDiagnostic({
            rule: 'dead-key-scan',
            file: `src/i18n/locales/${BASE_LOCALE}/${ns}.ts`,
            why: `Key "${key}" is not referenced anywhere in src/.`,
            how: [
              `If unused, remove "${key}" from ALL locales (${locales.join(', ')}).`,
              'If referenced dynamically, ensure the call uses a template literal like t(`prefix.$' +
                '{id}`)',
              'so the static scanner can detect the pattern.',
            ].join('\n'),
            fix: 'pnpm audit:i18n',
          }),
        );
      }
    }
  }

  // Check 5: no-eager-all-locales
  const staticLocaleImportRe =
    /^\s*import\s+(?!type\b)[\s\S]*?from\s+['"]([^'"]*\/locales\/[^'"]+)['"]/gm;

  for (const file of allSrcFiles) {
    if (
      file.rel === 'src/i18n/test-helpers.ts' ||
      file.rel.startsWith('src/i18n/locales/')
    ) {
      continue;
    }

    for (const match of file.content.matchAll(staticLocaleImportRe)) {
      const spec = match[1];
      const isAllowedFallback =
        file.rel === 'src/i18n/runtime.ts' &&
        (spec === './locales/en-US/core' || spec === '@/i18n/locales/en-US/core');
      if (!isAllowedFallback) {
        diagnostics.push(
          createDiagnostic({
            rule: 'no-eager-all-locales',
            file: file.rel,
            why: `Static import "${spec}" pulls locale dictionaries into the cold-start bundle.`,
            how: [
              'Load dictionaries lazily via useI18n() or src/i18n/runtime.ts:',
              "  const { t } = useI18n('widgets');",
            ].join('\n'),
            fix: 'pnpm audit:i18n',
          }),
        );
      }
    }
  }

  console.log('\n=== OhMyTab i18n Static Audit Gate ===');
  console.log(`  Locales: ${locales.join(', ')}`);
  console.log(`  Namespaces: ${EXPECTED_NAMESPACES.join(', ')}`);
  console.log(`  Base keys (${BASE_LOCALE}): ${totalBaseKeys}`);
  for (const locale of locales) {
    const corePath = join(LOCALES_DIR, locale, 'core.ts');
    if (existsSync(corePath)) {
      const count = dicts.get(locale)?.get('core')?.size ?? 0;
      const kb = (statSync(corePath).size / 1024).toFixed(2);
      console.log(
        `  Core budget (${locale}): ${count}/${MAX_CORE_KEYS} keys, ${kb}/${(MAX_CORE_RAW_BYTES / 1024).toFixed(1)} KB raw`,
      );
    }
  }

  if (fixedCounts.size > 0) {
    console.log('\n[AUTO-FIX] Inserted TODO placeholder entries:');
    for (const [relFile, count] of fixedCounts.entries()) {
      console.log(`  • ${relFile}: +${count} key(s)`);
    }
    console.log(
      '  Note: Run `pnpm exec biome check --write src/i18n/locales` if formatting differs.',
    );
  }

  if (todoWarnings.length > 0) {
    console.warn(
      `\n[WARN] Found ${todoWarnings.length} untranslated "TODO:" placeholder(s) (blocked in release builds via \`pnpm audit:i18n --strict-todo\`).`,
    );
  }

  if (diagnostics.length > 0) {
    printDiagnostics(diagnostics, {
      banner: `[I18N AUDIT FAILED] ${diagnostics.length} violation(s):`,
      footer:
        'Tip: For missing translations in non-base locales, run `pnpm audit:i18n --fix` to insert TODO placeholders.',
    });
    process.exit(1);
  }

  console.log(
    '\n[PASS] All 5 i18n checks passed (key-parity, placeholder-parity, dead-key-scan, core-budget, no-eager-all-locales).\n',
  );
}

runI18nAuditGate();
