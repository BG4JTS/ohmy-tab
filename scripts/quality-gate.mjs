import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';

const ARGS = process.argv.slice(2);
const PROFILE =
  ARGS.find((arg) => arg.startsWith('--profile='))?.split('=')[1] ??
  process.env.OMT_BUILD_PROFILE ??
  'full';
const IS_STORE_PROFILE = PROFILE === 'store';
const TARGET =
  ARGS.find((arg) => arg.startsWith('--target='))?.split('=')[1] ?? 'chrome';
const OUTPUT_DIR = join(
  process.cwd(),
  '.output',
  TARGET === 'edge' ? 'edge-mv3' : 'chrome-mv3',
);
const ALLOWED_REQUIRED_PERMISSIONS = new Set(['storage', 'unlimitedStorage']);
const REQUIRED_ICON_SIZES = ['16', '32', '48', '128'];
const REQUIRED_LOCALES = ['en', 'zh_CN'];
const MAX_EXT_DESCRIPTION_CHARS = 132;
const MAX_BOOT_JS_RAW_KB = 1.5;
const MAX_ENTRY_JS_GZIP_KB = 32;
const MAX_SINGLE_JS_CHUNK_GZIP_KB = 80;
const MAX_COLD_PRELOAD_GZIP_KB = 125;
const MAX_TOTAL_CODE_GZIP_KB = 428;
const MAX_TOTAL_BUNDLE_GZIP_KB = 442;
const FORBIDDEN_COLD_PRELOADS = [
  'm3-color-engine',
  'core-blueprints',
  'registry-schema',
  'wallpaper-db',
  'opfs-idb-helpers',
  'icons-secondary',
  'WallpaperGalleryModal',
  'PkgSceneBackdrop',
  'pack-importer',
  'WidgetSandboxHost',
  'widget-pack-importer',
  'DebugInspector',
  'DeclarativeEditorModal',
  'yaml-codec',
  'DeveloperOptionsTab',
  'DeveloperSandboxDrawer',
  'pkg-unpacker',
  'tex-decoder',
  'scene-renderer',
  'scene-shaders',
  'scene-particles',
  'CustomizeTab',
  'VisualStyleInspector',
  'ProCssStudio',
  'style-recipes',
  'OnboardingModal',
  'OnboardingTourOverlay',
  'HelpCenterModal',
  'FaqPrivacyTab',
  'FeedbackAboutTab',
];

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

function collectColdStartAssetPaths(html) {
  const assets = new Set();
  for (const match of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/gi)) {
    const src = match[1]?.trim();
    if (src && !/^(https?:)?\/\//i.test(src)) {
      assets.add(src.replace(/^\/+/, ''));
    }
  }
  for (const match of html.matchAll(/<link\b[^>]*>/gi)) {
    const tag = match[0];
    const rel = /\brel="([^"]+)"/i.exec(tag)?.[1]?.toLowerCase() ?? '';
    if (rel !== 'modulepreload' && rel !== 'stylesheet') continue;
    const href = /\bhref="([^"]+)"/i.exec(tag)?.[1]?.trim();
    if (href && !/^(https?:)?\/\//i.test(href)) {
      assets.add(href.replace(/^\/+/, ''));
    }
  }
  return [...assets];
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

  // Verify cross-file version consistency
  try {
    const pkg = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8'));
    const regVersion = JSON.parse(
      readFileSync(join(process.cwd(), 'registry', 'version.json'), 'utf8'),
    );
    if (manifest.version !== pkg.version) {
      errors.push(
        `Version mismatch: manifest.json (${manifest.version}) !== package.json (${pkg.version}).`,
      );
    }
    if (regVersion.version !== pkg.version) {
      errors.push(
        `Version mismatch: registry/version.json (${regVersion.version}) !== package.json (${pkg.version}).`,
      );
    }
  } catch (err) {
    errors.push(`Failed to verify cross-file version consistency: ${err.message}`);
  }

  // Verify bilingual _locales store metadata
  for (const locale of REQUIRED_LOCALES) {
    const msgPath = join(process.cwd(), 'public', '_locales', locale, 'messages.json');
    if (!existsSync(msgPath)) {
      errors.push(
        `Missing required store locale file: public/_locales/${locale}/messages.json.`,
      );
      continue;
    }
    try {
      const msgs = JSON.parse(readFileSync(msgPath, 'utf8'));
      const desc = msgs.extDescription?.message ?? '';
      if (!desc) {
        errors.push(
          `Missing extDescription.message in public/_locales/${locale}/messages.json.`,
        );
      } else if (desc.length > MAX_EXT_DESCRIPTION_CHARS) {
        errors.push(
          `extDescription in _locales/${locale} (${desc.length} chars) exceeds ${MAX_EXT_DESCRIPTION_CHARS} char store limit.`,
        );
      }
    } catch (err) {
      errors.push(
        `Invalid JSON in public/_locales/${locale}/messages.json: ${err.message}`,
      );
    }
  }

  // Verify MV3 isolated pack & widget sandbox CSP security boundaries
  const sandboxPages = manifest.sandbox?.pages ?? [];
  const sandboxCsp = manifest.content_security_policy?.sandbox;
  if (IS_STORE_PROFILE) {
    if (sandboxPages.includes('widget-sandbox.html')) {
      errors.push(
        'Store profile forbids widget-sandbox.html in manifest.sandbox.pages.',
      );
    }
    if (existsSync(join(OUTPUT_DIR, 'widget-sandbox.html'))) {
      errors.push('Store profile forbids widget-sandbox.html in build output.');
    }
    if (sandboxCsp && /unsafe-eval/i.test(sandboxCsp)) {
      errors.push(
        'Store profile forbids unsafe-eval in manifest.content_security_policy.sandbox.',
      );
    }
  } else {
    if (!sandboxPages.includes('widget-sandbox.html')) {
      errors.push('Missing widget-sandbox.html in manifest.sandbox.pages.');
    } else if (!existsSync(join(OUTPUT_DIR, 'widget-sandbox.html'))) {
      errors.push(
        'Declared sandbox page "widget-sandbox.html" not found in build output.',
      );
    }
  }
  if (
    sandboxPages.includes('pack-sandbox.html') ||
    sandboxPages.includes('widget-sandbox.html')
  ) {
    if (!sandboxCsp?.startsWith('sandbox ')) {
      errors.push(
        'manifest.content_security_policy.sandbox must explicitly configure sandbox directives for sandbox pages.',
      );
    } else if (/allow-same-origin/i.test(sandboxCsp)) {
      errors.push(
        'Forbidden allow-same-origin detected in manifest.content_security_policy.sandbox (breaks null-origin isolation).',
      );
    } else if (!/child-src[^;]*blob:/i.test(sandboxCsp)) {
      errors.push(
        'manifest.content_security_policy.sandbox must allow blob: in child-src so local web packs can frame blob HTML.',
      );
    }
  }

  // Verify extension icons required for Chrome Web Store & Edge Add-ons
  const icons = manifest.icons ?? {};
  for (const size of REQUIRED_ICON_SIZES) {
    const iconRel = icons[size];
    if (!iconRel) {
      errors.push(`Missing manifest.icons["${size}"] entry.`);
    } else if (!existsSync(join(OUTPUT_DIR, iconRel))) {
      errors.push(`Declared icon "${iconRel}" not found in build output.`);
    }
  }

  // Verify true synchronous Zero-FOUC boot.js and lazy M3 loading in newtab.html
  const bootPath = join(OUTPUT_DIR, 'boot.js');
  let bootRawKb = 0;
  if (!existsSync(bootPath)) {
    errors.push('Missing synchronous L1 boot script at build root (boot.js).');
  } else {
    bootRawKb = statSync(bootPath).size / 1024;
    if (bootRawKb > MAX_BOOT_JS_RAW_KB) {
      errors.push(
        `boot.js (${bootRawKb.toFixed(2)} KB raw) exceeds ${MAX_BOOT_JS_RAW_KB} KB Zero-FOUC budget.`,
      );
    }
  }

  let coldPreloadGzipBytes = 0;
  let coldPreloadAssetCount = 0;
  const newtabHtmlPath = join(OUTPUT_DIR, 'newtab.html');
  if (existsSync(newtabHtmlPath)) {
    const html = readFileSync(newtabHtmlPath, 'utf8');
    if (!/<script\s+src="\/boot\.js"><\/script>/i.test(html)) {
      errors.push(
        'newtab.html must load synchronous <script src="/boot.js"></script> in <head>.',
      );
    }
    for (const chunkName of FORBIDDEN_COLD_PRELOADS) {
      const preloadRe = new RegExp(`modulepreload[^>]+${chunkName}`, 'i');
      if (preloadRe.test(html)) {
        errors.push(
          `${chunkName} must be lazily loaded on demand, not modulepreloaded on cold start.`,
        );
      }
    }
    const coldAssets = collectColdStartAssetPaths(html);
    coldPreloadAssetCount = coldAssets.length;
    for (const relPath of coldAssets) {
      const fullAssetPath = join(OUTPUT_DIR, relPath);
      if (!existsSync(fullAssetPath)) {
        errors.push(
          `Cold-start asset "${relPath}" referenced in newtab.html not found.`,
        );
        continue;
      }
      coldPreloadGzipBytes += gzipSync(readFileSync(fullAssetPath)).length;
    }
  } else {
    errors.push('Missing newtab.html in build output.');
  }

  const files = collectFiles(OUTPUT_DIR);
  let totalGzipBytes = 0;
  let totalCodeGzipBytes = 0;
  let largestJsChunkGzipBytes = 0;
  let largestJsChunkName = '';
  let entryJsGzipBytes = 0;
  let entryJsName = '';

  console.log(
    `\n=== OhMyTab MV3 Build & Security Budget Audit (${TARGET} / ${PROFILE}) ===`,
  );
  for (const file of files) {
    const rel = relative(OUTPUT_DIR, file).replaceAll('\\', '/');
    const content = readFileSync(file);
    const rawBytes = statSync(file).size;
    const gzipBytes = gzipSync(content).length;
    totalGzipBytes += gzipBytes;

    const ext = extname(file);
    if (ext === '.js' || ext === '.css' || ext === '.html') {
      totalCodeGzipBytes += gzipBytes;
    }

    if (ext === '.js' && gzipBytes > largestJsChunkGzipBytes) {
      largestJsChunkGzipBytes = gzipBytes;
      largestJsChunkName = rel;
    }

    if (/^chunks\/newtab-[^/]+\.js$/.test(rel)) {
      entryJsGzipBytes = gzipBytes;
      entryJsName = rel;
    }

    console.log(
      `  ${rel.padEnd(42)} raw: ${formatKb(rawBytes).padStart(9)} | gzip: ${formatKb(gzipBytes).padStart(9)}`,
    );
  }

  const coldPreloadGzipKb = coldPreloadGzipBytes / 1024;
  const entryJsKb = entryJsGzipBytes / 1024;
  const largestJsKb = largestJsChunkGzipBytes / 1024;
  const totalCodeGzipKb = totalCodeGzipBytes / 1024;
  const totalGzipKb = totalGzipBytes / 1024;

  console.log('-------------------------------------------------');
  console.log(
    `  Synchronous L1 boot.js: ${bootRawKb.toFixed(2)} KB raw (budget <= ${MAX_BOOT_JS_RAW_KB} KB)`,
  );
  console.log(
    `  Cold-start preload (${coldPreloadAssetCount} assets): ${coldPreloadGzipKb.toFixed(2)} KB gzip (budget <= ${MAX_COLD_PRELOAD_GZIP_KB} KB)`,
  );
  console.log(
    `  Cold-start entry JS (${entryJsName || 'n/a'}): ${entryJsKb.toFixed(2)} KB gzip (budget <= ${MAX_ENTRY_JS_GZIP_KB} KB)`,
  );
  console.log(
    `  Largest JS chunk (${largestJsChunkName || 'n/a'}): ${largestJsKb.toFixed(2)} KB gzip (budget <= ${MAX_SINGLE_JS_CHUNK_GZIP_KB} KB)`,
  );
  console.log(
    `  Total code (JS/CSS/HTML): ${totalCodeGzipKb.toFixed(2)} KB gzip (budget <= ${MAX_TOTAL_CODE_GZIP_KB} KB)`,
  );
  console.log(
    `  Total extension package: ${totalGzipKb.toFixed(2)} KB gzip (budget <= ${MAX_TOTAL_BUNDLE_GZIP_KB} KB)`,
  );
  console.log(
    `  Required permissions: [${permissions.join(', ')}] (zero sensitive permissions)`,
  );
  console.log(
    `  Manifest icons: [${REQUIRED_ICON_SIZES.filter((s) => icons[s]).join(', ')}]`,
  );

  if (coldPreloadGzipKb > MAX_COLD_PRELOAD_GZIP_KB) {
    errors.push(
      `Cold-start preload total (${coldPreloadGzipKb.toFixed(2)} KB gzip) exceeds ${MAX_COLD_PRELOAD_GZIP_KB} KB budget.`,
    );
  }

  if (entryJsKb > MAX_ENTRY_JS_GZIP_KB) {
    errors.push(
      `Cold-start entry JS ${entryJsName} (${entryJsKb.toFixed(2)} KB gzip) exceeds ${MAX_ENTRY_JS_GZIP_KB} KB budget.`,
    );
  }

  if (largestJsKb > MAX_SINGLE_JS_CHUNK_GZIP_KB) {
    errors.push(
      `Largest JS chunk ${largestJsChunkName} (${largestJsKb.toFixed(2)} KB gzip) exceeds ${MAX_SINGLE_JS_CHUNK_GZIP_KB} KB budget.`,
    );
  }

  if (totalCodeGzipKb > MAX_TOTAL_CODE_GZIP_KB) {
    errors.push(
      `Total code gzipped bundle (${totalCodeGzipKb.toFixed(2)} KB) exceeds ${MAX_TOTAL_CODE_GZIP_KB} KB budget.`,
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

  console.log('\n[PASS] All MV3 permission, icon, Zero-FOUC & budget gates passed.\n');
}

runQualityGate();
