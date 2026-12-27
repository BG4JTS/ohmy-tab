import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative } from 'node:path';
import { gzipSync } from 'node:zlib';
import { createDiagnostic, printDiagnostics } from './lib/gate-reporter.mjs';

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
  const addError = (rule, file, why, how, fix = 'pnpm build && pnpm audit:budget') => {
    errors.push(createDiagnostic({ rule, file, why, how, fix }));
  };

  if (manifest.manifest_version !== 3) {
    addError(
      'mv3-manifest',
      'wxt.config.ts',
      `Expected manifest_version 3, got ${manifest.manifest_version}.`,
      'Keep manifest_version set to 3 for Chrome & Edge Chromium MV3.',
    );
  }

  if (!manifest.chrome_url_overrides?.newtab) {
    addError(
      'mv3-newtab-override',
      'wxt.config.ts',
      'Missing chrome_url_overrides.newtab in manifest.json.',
      'Ensure src/entrypoints/newtab/index.html exists and WXT builds the newtab entrypoint.',
    );
  }

  if (manifest.content_scripts && manifest.content_scripts.length > 0) {
    addError(
      'privacy-no-content-scripts',
      'wxt.config.ts',
      'Forbidden content_scripts detected in manifest.json (privacy guard).',
      'Remove content_scripts; OhMyTab only runs on the New Tab page.',
    );
  }

  if (manifest.host_permissions && manifest.host_permissions.length > 0) {
    addError(
      'privacy-no-host-permissions',
      'wxt.config.ts',
      `Forbidden default host_permissions detected: ${manifest.host_permissions.join(', ')}.`,
      'Move origin access requests to optional_permissions / runtime permissions.request().',
    );
  }

  const permissions = manifest.permissions ?? [];
  for (const perm of permissions) {
    if (!ALLOWED_REQUIRED_PERMISSIONS.has(perm)) {
      addError(
        'privacy-sensitive-permission',
        'wxt.config.ts',
        `Forbidden default permission "${perm}". Only ["storage", "unlimitedStorage"] are allowed by default.`,
        [
          `Move "${perm}" into optional_permissions in wxt.config.ts:`,
          "  permissions: ['storage', 'unlimitedStorage'],",
          `  optional_permissions: ['bookmarks', 'topSites', 'favicon', '${perm}'],`,
          'And request it at runtime via src/utils/browser-permissions.ts.',
        ].join('\n'),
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
      addError(
        'version-mismatch',
        'manifest.json',
        `manifest.json (${manifest.version}) !== package.json (${pkg.version}).`,
        'Align versions across package.json, wxt.config.ts (manifest.version), and registry/version.json.',
      );
    }
    if (regVersion.version !== pkg.version) {
      addError(
        'version-mismatch',
        'registry/version.json',
        `registry/version.json (${regVersion.version}) !== package.json (${pkg.version}).`,
        `Update "version" in registry/version.json to "${pkg.version}" to match package.json.`,
      );
    }
  } catch (err) {
    addError(
      'version-check-failed',
      'registry/version.json',
      `Failed to verify cross-file version consistency: ${err.message}`,
      'Ensure package.json and registry/version.json contain valid JSON.',
    );
  }

  // Verify bilingual _locales store metadata
  for (const locale of REQUIRED_LOCALES) {
    const msgPath = join(process.cwd(), 'public', '_locales', locale, 'messages.json');
    if (!existsSync(msgPath)) {
      addError(
        'missing-store-locale',
        `public/_locales/${locale}/messages.json`,
        `Missing required store locale file for "${locale}".`,
        `Create public/_locales/${locale}/messages.json with extName and extDescription.`,
      );
      continue;
    }
    try {
      const msgs = JSON.parse(readFileSync(msgPath, 'utf8'));
      const desc = msgs.extDescription?.message ?? '';
      if (!desc) {
        addError(
          'missing-store-description',
          `public/_locales/${locale}/messages.json`,
          `Missing extDescription.message in public/_locales/${locale}/messages.json.`,
          'Add "extDescription": { "message": "..." } within 132 characters.',
        );
      } else if (desc.length > MAX_EXT_DESCRIPTION_CHARS) {
        addError(
          'store-description-length',
          `public/_locales/${locale}/messages.json`,
          `extDescription (${desc.length} chars) exceeds the ${MAX_EXT_DESCRIPTION_CHARS}-char store limit.`,
          `Shorten extDescription.message to <= ${MAX_EXT_DESCRIPTION_CHARS} characters.`,
        );
      }
    } catch (err) {
      addError(
        'invalid-store-locale-json',
        `public/_locales/${locale}/messages.json`,
        `Invalid JSON: ${err.message}`,
        'Fix JSON syntax errors in the messages.json file.',
      );
    }
  }

  // Verify MV3 isolated pack & widget sandbox CSP security boundaries
  const sandboxPages = manifest.sandbox?.pages ?? [];
  const sandboxCsp = manifest.content_security_policy?.sandbox;
  if (IS_STORE_PROFILE) {
    if (sandboxPages.includes('widget-sandbox.html')) {
      addError(
        'store-sandbox-forbidden',
        'wxt.config.ts',
        'Store profile forbids widget-sandbox.html in manifest.sandbox.pages.',
        'Gate widget-sandbox.html behind !isStoreBuild in wxt.config.ts.',
        'pnpm build:store && pnpm audit:budget:store',
      );
    }
    if (existsSync(join(OUTPUT_DIR, 'widget-sandbox.html'))) {
      addError(
        'store-sandbox-forbidden',
        `${relative(process.cwd(), OUTPUT_DIR)}/widget-sandbox.html`,
        'Store profile forbids widget-sandbox.html in build output.',
        'Exclude widget-sandbox.html when OMT_BUILD_PROFILE=store.',
        'pnpm build:store && pnpm audit:budget:store',
      );
    }
    if (sandboxCsp && /unsafe-eval/i.test(sandboxCsp)) {
      addError(
        'store-csp-unsafe-eval',
        'wxt.config.ts',
        'Store profile forbids unsafe-eval in manifest.content_security_policy.sandbox.',
        'Remove unsafe-eval from the store-profile sandbox CSP directive.',
        'pnpm build:store && pnpm audit:budget:store',
      );
    }
  } else {
    if (!sandboxPages.includes('widget-sandbox.html')) {
      addError(
        'missing-widget-sandbox',
        'wxt.config.ts',
        'Missing widget-sandbox.html in manifest.sandbox.pages.',
        'Include widget-sandbox.html in manifest.sandbox.pages for full builds.',
      );
    } else if (!existsSync(join(OUTPUT_DIR, 'widget-sandbox.html'))) {
      addError(
        'missing-widget-sandbox',
        'public/widget-sandbox.html',
        'Declared sandbox page "widget-sandbox.html" not found in build output.',
        'Verify public/widget-sandbox.html exists and is copied by WXT.',
      );
    }
  }
  if (
    sandboxPages.includes('pack-sandbox.html') ||
    sandboxPages.includes('widget-sandbox.html')
  ) {
    if (!sandboxCsp?.startsWith('sandbox ')) {
      addError(
        'sandbox-csp-invalid',
        'wxt.config.ts',
        'manifest.content_security_policy.sandbox must explicitly configure sandbox directives.',
        'Start sandbox CSP with "sandbox allow-scripts ..." (never allow-same-origin).',
      );
    } else if (/allow-same-origin/i.test(sandboxCsp)) {
      addError(
        'sandbox-csp-same-origin',
        'wxt.config.ts',
        'Forbidden allow-same-origin detected in sandbox CSP (breaks null-origin isolation).',
        'Remove allow-same-origin from manifest.content_security_policy.sandbox in wxt.config.ts.',
      );
    } else if (!/child-src[^;]*blob:/i.test(sandboxCsp)) {
      addError(
        'sandbox-csp-blob',
        'wxt.config.ts',
        'manifest.content_security_policy.sandbox must allow blob: in child-src so local web packs can frame blob HTML.',
        'Add "blob:" to child-src inside content_security_policy.sandbox.',
      );
    }
  }

  // Verify extension icons required for Chrome Web Store & Edge Add-ons
  const icons = manifest.icons ?? {};
  for (const size of REQUIRED_ICON_SIZES) {
    const iconRel = icons[size];
    if (!iconRel) {
      addError(
        'missing-manifest-icon',
        'wxt.config.ts',
        `Missing manifest.icons["${size}"] entry.`,
        'Ensure public/icon/{16,32,48,128}.png exist and are registered in wxt.config.ts.',
      );
    } else if (!existsSync(join(OUTPUT_DIR, iconRel))) {
      addError(
        'missing-manifest-icon',
        `public/${iconRel}`,
        `Declared icon "${iconRel}" not found in build output.`,
        'Run `node scripts/generate-icons.mjs` to regenerate extension icons.',
      );
    }
  }

  // Verify true synchronous Zero-FOUC boot.js and lazy M3 loading in newtab.html
  const bootPath = join(OUTPUT_DIR, 'boot.js');
  let bootRawKb = 0;
  if (!existsSync(bootPath)) {
    addError(
      'missing-boot-js',
      'public/boot.js',
      'Missing synchronous L1 boot script at build root (boot.js).',
      'Restore public/boot.js so Frame 1 applies theme tokens before React mounts.',
    );
  } else {
    bootRawKb = statSync(bootPath).size / 1024;
    if (bootRawKb > MAX_BOOT_JS_RAW_KB) {
      addError(
        'boot-js-budget',
        'public/boot.js',
        `boot.js (${bootRawKb.toFixed(2)} KB raw) exceeds ${MAX_BOOT_JS_RAW_KB} KB Zero-FOUC budget.`,
        'Keep public/boot.js minimal — move non-Frame-1 logic into src/themes/ or lazy React modules.',
      );
    }
  }

  let coldPreloadGzipBytes = 0;
  let coldPreloadAssetCount = 0;
  const newtabHtmlPath = join(OUTPUT_DIR, 'newtab.html');
  if (existsSync(newtabHtmlPath)) {
    const html = readFileSync(newtabHtmlPath, 'utf8');
    if (!/<script\s+src="\/boot\.js"><\/script>/i.test(html)) {
      addError(
        'missing-boot-script-tag',
        'src/entrypoints/newtab/index.html',
        'newtab.html must load synchronous <script src="/boot.js"></script> in <head>.',
        'Add `<script src="/boot.js"></script>` inside `<head>` before any CSS/module scripts.',
      );
    }
    for (const chunkName of FORBIDDEN_COLD_PRELOADS) {
      const preloadRe = new RegExp(`modulepreload[^>]+${chunkName}`, 'i');
      if (preloadRe.test(html)) {
        addError(
          'forbidden-cold-preload',
          'newtab.html',
          `"${chunkName}" is modulepreloaded on cold start instead of lazily loaded on demand.`,
          [
            `Replace static import of "${chunkName}" with React.lazy() or dynamic import():`,
            `  const Comp = React.lazy(() => import('./${chunkName}'));`,
            `Then inspect .output/${TARGET === 'edge' ? 'edge-mv3' : 'chrome-mv3'}/newtab.html for <link rel="modulepreload">.`,
          ].join('\n'),
        );
      }
    }
    const coldAssets = collectColdStartAssetPaths(html);
    coldPreloadAssetCount = coldAssets.length;
    for (const relPath of coldAssets) {
      const fullAssetPath = join(OUTPUT_DIR, relPath);
      if (!existsSync(fullAssetPath)) {
        addError(
          'missing-cold-asset',
          relPath,
          `Cold-start asset "${relPath}" referenced in newtab.html not found.`,
          'Re-run `pnpm build` and check Vite/WXT asset output.',
        );
        continue;
      }
      coldPreloadGzipBytes += gzipSync(readFileSync(fullAssetPath)).length;
    }
  } else {
    addError(
      'missing-newtab-html',
      `${relative(process.cwd(), OUTPUT_DIR)}/newtab.html`,
      'Missing newtab.html in build output.',
      'Re-run `pnpm build` and verify src/entrypoints/newtab/index.html exists.',
    );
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
    addError(
      'cold-preload-budget',
      'newtab.html',
      `Cold-start preload total (${coldPreloadGzipKb.toFixed(2)} KB gzip) exceeds ${MAX_COLD_PRELOAD_GZIP_KB} KB budget.`,
      [
        '1. Move secondary components/engines behind React.lazy(() => import(...)).',
        `2. Inspect .output/${TARGET === 'edge' ? 'edge-mv3' : 'chrome-mv3'}/newtab.html <link rel="modulepreload"> tags to find heavy chunks.`,
      ].join('\n'),
    );
  }

  if (entryJsKb > MAX_ENTRY_JS_GZIP_KB) {
    addError(
      'entry-js-budget',
      entryJsName || 'newtab.js',
      `Cold-start entry JS (${entryJsKb.toFixed(2)} KB gzip) exceeds ${MAX_ENTRY_JS_GZIP_KB} KB budget.`,
      'Defer non-critical UI with React.lazy() and avoid eager barrel imports on the newtab entry path.',
    );
  }

  if (largestJsKb > MAX_SINGLE_JS_CHUNK_GZIP_KB) {
    addError(
      'single-chunk-budget',
      largestJsChunkName || 'chunks/',
      `Largest JS chunk (${largestJsKb.toFixed(2)} KB gzip) exceeds ${MAX_SINGLE_JS_CHUNK_GZIP_KB} KB budget.`,
      'Check for accidental heavy dependency imports or split the feature into smaller lazy chunks.',
    );
  }

  if (totalCodeGzipKb > MAX_TOTAL_CODE_GZIP_KB) {
    addError(
      'total-code-budget',
      `${relative(process.cwd(), OUTPUT_DIR)}`,
      `Total code gzipped bundle (${totalCodeGzipKb.toFixed(2)} KB) exceeds ${MAX_TOTAL_CODE_GZIP_KB} KB budget.`,
      'Audit newly added dependencies or large inline assets in the bundle listing above.',
    );
  }

  if (totalGzipKb > MAX_TOTAL_BUNDLE_GZIP_KB) {
    addError(
      'total-bundle-budget',
      `${relative(process.cwd(), OUTPUT_DIR)}`,
      `Total gzipped bundle (${totalGzipKb.toFixed(2)} KB) exceeds ${MAX_TOTAL_BUNDLE_GZIP_KB} KB budget.`,
      'Compress large static assets or remove unused files from public/.',
    );
  }

  if (errors.length > 0) {
    printDiagnostics(errors, {
      banner: `[QUALITY GATE FAILED] ${errors.length} issue(s):`,
      footer: `Re-run after fixing: pnpm build && pnpm audit:budget${IS_STORE_PROFILE ? ':store' : ''}`,
    });
    process.exit(1);
  }

  console.log('\n[PASS] All MV3 permission, icon, Zero-FOUC & budget gates passed.\n');
}

runQualityGate();
