import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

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
  const errors = [];

  if (!existsSync(LOCALES_DIR)) {
    console.error(`[FAIL] Missing locales directory: ${LOCALES_DIR}`);
    process.exit(1);
  }

  const locales = readdirSync(LOCALES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();

  if (!locales.includes(BASE_LOCALE)) {
    errors.push(`[key-parity] Missing base locale directory "${BASE_LOCALE}".`);
  }

  // Load all (locale, namespace) dictionaries
  const dicts = new Map();
  let totalBaseKeys = 0;

  for (const locale of locales) {
    const nsMap = new Map();
    const seenAcrossNs = new Map();

    for (const ns of EXPECTED_NAMESPACES) {
      const filePath = join(LOCALES_DIR, locale, `${ns}.ts`);
      if (!existsSync(filePath)) {
        errors.push(
          `[key-parity] Missing namespace file: src/i18n/locales/${locale}/${ns}.ts`,
        );
        continue;
      }

      const { entries, duplicates } = parseLocaleDict(filePath);
      for (const dup of duplicates) {
        errors.push(`[key-parity] Duplicate key "${dup}" inside ${locale}/${ns}.ts`);
      }

      for (const [k, v] of entries) {
        if (v.trim().length === 0) {
          errors.push(
            `[key-parity] Empty translation for "${k}" in ${locale}/${ns}.ts`,
          );
        }
        const prevNs = seenAcrossNs.get(k);
        if (prevNs) {
          errors.push(
            `[key-parity] Key "${k}" duplicated across namespaces "${prevNs}" and "${ns}" in ${locale}.`,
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
          errors.push(
            `[core-budget] ${locale}/core.ts has ${entries.size} keys (limit <= ${MAX_CORE_KEYS}). Move non-Frame-1 strings to lazy namespaces.`,
          );
        }
        if (rawBytes > MAX_CORE_RAW_BYTES) {
          errors.push(
            `[core-budget] ${locale}/core.ts is ${(rawBytes / 1024).toFixed(2)} KB raw (limit <= ${(MAX_CORE_RAW_BYTES / 1024).toFixed(1)} KB).`,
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

        for (const [key, baseVal] of baseEntries) {
          if (!targetEntries.has(key)) {
            errors.push(
              `[key-parity] Missing key "${key}" in ${locale}/${ns}.ts (present in ${BASE_LOCALE}/${ns}.ts).`,
            );
            continue;
          }
          const basePh = extractPlaceholders(baseVal);
          const targetPh = extractPlaceholders(targetEntries.get(key));
          if (basePh.join(',') !== targetPh.join(',')) {
            errors.push(
              `[placeholder-parity] Key "${key}" in ${locale}/${ns}.ts has placeholders [${targetPh.join(', ')}], expected [${basePh.join(', ')}] from ${BASE_LOCALE}.`,
            );
          }
        }

        for (const key of targetEntries.keys()) {
          if (!baseEntries.has(key)) {
            errors.push(
              `[key-parity] Extra undefined key "${key}" in ${locale}/${ns}.ts (not in ${BASE_LOCALE}/${ns}.ts).`,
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

        errors.push(
          `[dead-key-scan] Unused i18n key "${key}" in ${BASE_LOCALE}/${ns}.ts (not referenced in src/).`,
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
        errors.push(
          `[no-eager-all-locales] Forbidden static locale import "${spec}" in ${file.rel}. Use lazy dynamic import() via src/i18n/runtime.ts.`,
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

  if (errors.length > 0) {
    console.error(`\n[I18N AUDIT FAILED] ${errors.length} violation(s):`);
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    '\n[PASS] All 5 i18n checks passed (key-parity, placeholder-parity, dead-key-scan, core-budget, no-eager-all-locales).\n',
  );
}

runI18nAuditGate();
