import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from 'node:fs';
import { join } from 'node:path';
import { createDiagnostic, printDiagnostics } from './lib/gate-reporter.mjs';

const ROOT = process.cwd();
const LOCALES_DIR = join(ROOT, 'src', 'i18n', 'locales');
const BASE_LOCALE = 'en-US';

function fail(rule, file, why, how, fix) {
  printDiagnostics([createDiagnostic({ rule, file, why, how, fix })], {
    banner: '[NEW:LOCALE FAILED]',
  });
  process.exit(1);
}

function toExportPrefix(lang) {
  return lang.replaceAll('-', '_').toUpperCase();
}

function main() {
  const rawLang = process.argv.slice(2).find((arg) => !arg.startsWith('-'));
  if (!rawLang) {
    fail(
      'missing-lang',
      'pnpm new:locale',
      'A BCP-47 locale tag is required.',
      'Pass a locale tag such as ja-JP, ko-KR, or fr-FR.',
      'pnpm new:locale ja-JP',
    );
  }

  const lang = rawLang.trim().replaceAll('_', '-');
  if (!/^[a-z]{2,3}(?:-[A-Za-z0-9]{2,8})*$/.test(lang)) {
    fail(
      'invalid-lang',
      'pnpm new:locale',
      `Invalid BCP-47 locale tag "${lang}".`,
      'Use a valid tag like "ja-JP", "ko-KR", "fr-FR", or "zh-TW".',
      'pnpm new:locale ja-JP',
    );
  }

  const baseDir = join(LOCALES_DIR, BASE_LOCALE);
  const targetDir = join(LOCALES_DIR, lang);
  const relTargetDir = `src/i18n/locales/${lang}`;

  if (existsSync(targetDir)) {
    fail(
      'already-exists',
      relTargetDir,
      `Locale directory "${relTargetDir}" already exists.`,
      'Edit the existing namespace files directly or pick a different locale tag.',
      'pnpm audit:i18n',
    );
  }

  const prefix = toExportPrefix(lang);
  const files = readdirSync(baseDir)
    .filter((name) => name.endsWith('.ts'))
    .sort();

  mkdirSync(targetDir, { recursive: true });
  const created = [];

  for (const fileName of files) {
    const raw = readFileSync(join(baseDir, fileName), 'utf8');
    const rewritten = raw.replace(
      /\bexport const EN_([A-Z0-9_]+)\b/g,
      `export const ${prefix}_$1`,
    );
    writeFileSync(join(targetDir, fileName), rewritten, 'utf8');
    created.push({
      ns: fileName.replace(/\.ts$/, ''),
      exportName: `${prefix}_${fileName.replace(/\.ts$/, '').replaceAll('-', '_').toUpperCase()}`,
      file: `${relTargetDir}/${fileName}`,
    });
  }

  console.log(
    `\n[CREATED] ${relTargetDir}/ (${created.length} namespace files copied from ${BASE_LOCALE})`,
  );
  for (const item of created) {
    console.log(`  • ${item.file} -> export ${item.exportName}`);
  }

  console.log('\nWire up the new locale in 2 places:');
  console.log(
    `  1. src/i18n/registry.ts — add '${lang}' to LOCALE_REGISTRY and SUPPORTED_LOCALES.`,
  );
  console.log(
    `  2. src/i18n/runtime.ts — add '${lang}' lazy loaders to NAMESPACE_LOADERS and {} to loadedDicts:`,
  );
  console.log(`     '${lang}': {`);
  for (const item of created) {
    console.log(
      `       '${item.ns}': () => import('./locales/${lang}/${item.ns}').then((m) => m.${item.exportName}),`,
    );
  }
  console.log('     },');
  console.log(
    `\n  3. (Optional) Add browser store metadata under public/_locales/${lang.replaceAll('-', '_')}/messages.json.`,
  );
  console.log('  4. Verify with: pnpm audit:i18n && pnpm typecheck && pnpm check\n');
}

main();
