import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

const OUTPUT_DIR = join(process.cwd(), '.output', 'chrome-mv3');
const ALLOWED_REQUIRED_PERMISSIONS = new Set(['storage', 'unlimitedStorage']);
const MAX_SINGLE_JS_CHUNK_GZIP_KB = 80;
const MAX_TOTAL_BUNDLE_GZIP_KB = 140;

function collectFiles(dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFiles(fullPath));
    } else {
      results.push(fullPath);
    }
  }
  return results;
}

function formatKb(bytes) {
  return `${(bytes / 1024).toFixed(2)} KB`;
}

function runQualityGate() {
  let manifestRaw;
  try {
    manifestRaw = readFileSync(join(OUTPUT_DIR, 'manifest.json'), 'utf8');
  } catch {
    console.error(
      `[FAIL] Build output missing at ${OUTPUT_DIR}/manifest.json. Run build first.`,
    );
    process.exit(1);
  }

  const manifest = JSON.parse(manifestRaw);
  const errors = [];

  if (manifest.manifest_version !== 3) {
    errors.push(`Expected manifest_version 3, got ${manifest.manifest_version}`);
  }

  if (!manifest.chrome_url_overrides?.newtab) {
    errors.push('Missing chrome_url_overrides.newtab in manifest.json');
  }

  if (manifest.content_scripts && manifest.content_scripts.length > 0) {
    errors.push('Forbidden content_scripts detected in manifest.json (privacy guard)');
  }

  if (manifest.host_permissions && manifest.host_permissions.length > 0) {
    errors.push(
      `Forbidden default host_permissions detected: ${manifest.host_permissions.join(', ')}`,
    );
  }

  const permissions = manifest.permissions ?? [];
  for (const perm of permissions) {
    if (!ALLOWED_REQUIRED_PERMISSIONS.has(perm)) {
      errors.push(
        `Forbidden default permission "${perm}". Move sensitive permissions to optional_permissions.`,
      );
    }
  }

  const files = collectFiles(OUTPUT_DIR);
  let totalGzipBytes = 0;
  let largestJsChunkGzipBytes = 0;
  let largestJsChunkName = '';

  console.log('\n=== OhMyTab MV3 Build & Security Budget Audit ===');
  for (const file of files) {
    const rel = relative(OUTPUT_DIR, file).replaceAll('\\', '/');
    const content = readFileSync(file);
    const rawBytes = statSync(file).size;
    const gzipBytes = gzipSync(content).length;
    totalGzipBytes += gzipBytes;

    if (extname(file) === '.js' && gzipBytes > largestJsChunkGzipBytes) {
      largestJsChunkGzipBytes = gzipBytes;
      largestJsChunkName = rel;
    }

    console.log(
      `  ${rel.padEnd(42)} raw: ${formatKb(rawBytes).padStart(9)} | gzip: ${formatKb(gzipBytes).padStart(9)}`,
    );
  }

  const largestJsKb = largestJsChunkGzipBytes / 1024;
  const totalGzipKb = totalGzipBytes / 1024;

  console.log('-------------------------------------------------');
  console.log(
    `  Largest JS chunk (${largestJsChunkName || 'n/a'}): ${largestJsKb.toFixed(2)} KB gzip (budget <= ${MAX_SINGLE_JS_CHUNK_GZIP_KB} KB)`,
  );
  console.log(
    `  Total extension package: ${totalGzipKb.toFixed(2)} KB gzip (budget <= ${MAX_TOTAL_BUNDLE_GZIP_KB} KB)`,
  );
  console.log(
    `  Required permissions: [${permissions.join(', ')}] (zero sensitive permissions)`,
  );

  if (largestJsKb > MAX_SINGLE_JS_CHUNK_GZIP_KB) {
    errors.push(
      `Largest JS chunk ${largestJsChunkName} (${largestJsKb.toFixed(2)} KB gzip) exceeds ${MAX_SINGLE_JS_CHUNK_GZIP_KB} KB budget.`,
    );
  }

  if (totalGzipKb > MAX_TOTAL_BUNDLE_GZIP_KB) {
    errors.push(
      `Total gzipped bundle (${totalGzipKb.toFixed(2)} KB) exceeds ${MAX_TOTAL_BUNDLE_GZIP_KB} KB budget.`,
    );
  }

  if (errors.length > 0) {
    console.error('\n[QUALITY GATE FAILED]');
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log('\n[PASS] All MV3 permission & performance budget gates passed.\n');
}

runQualityGate();
