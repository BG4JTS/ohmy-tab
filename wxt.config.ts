import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import type { Plugin } from 'vite';
import { defineConfig } from 'wxt';

const IS_STORE_BUILD = process.env.OMT_BUILD_PROFILE === 'store';
const PKG_VERSION = (
  JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8')) as {
    version: string;
  }
).version;

const SAFE_DEFAULT_PHOSPHOR_WEIGHTS = new Set(['regular', 'bold', 'fill', 'duotone']);
const PHOSPHOR_WEIGHT_NAMES = new Set([
  'thin',
  'light',
  'regular',
  'bold',
  'fill',
  'duotone',
]);

/**
 * Explicit weight caps for files that pass Phosphor icon components through
 * records/props maps so build-time pruning never retains unused SVG weights.
 */
const PHOSPHOR_DYNAMIC_FILE_WEIGHTS: ReadonlyArray<{
  suffix: string;
  weights: readonly string[];
}> = [
  { suffix: '/src/utils/icon-uri.ts', weights: ['duotone'] },
  { suffix: '/src/components/ShowcaseOverlay.tsx', weights: ['regular'] },
  { suffix: '/src/components/ThemeStudioDrawer.tsx', weights: ['fill', 'regular'] },
  { suffix: '/src/components/debug/DebugInspector.tsx', weights: ['fill', 'regular'] },
  {
    suffix: '/src/components/wallpaper/WallpaperModeLinkCard.tsx',
    weights: ['duotone'],
  },
  { suffix: '/src/widgets/declarative/blocks/BlockIcon.tsx', weights: ['duotone'] },
];

/**
 * Extracts literal weight names from a JSX `weight={...}` ternary expression
 * such as `weight={active ? 'fill' : 'regular'}`. Returns null when non-literal.
 */
function extractTernaryWeights(expr: string): string[] | null {
  if (!expr.includes('?')) return null;
  const branches = [
    ...expr.matchAll(/['"](thin|light|regular|bold|fill|duotone)['"]/g),
  ];
  if (branches.length < 2) return null;
  // Ensure every branch after `?` and `:` resolves to a known quoted weight literal
  const afterQuestion = expr.slice(expr.indexOf('?') + 1);
  const parts = afterQuestion.split(/[:?]/).map((p) => p.trim());
  const weights: string[] = [];
  for (const part of parts) {
    const m = /^['"](\w+)['"]$/.exec(part);
    if (!m?.[1] || !PHOSPHOR_WEIGHT_NAMES.has(m[1])) return null;
    weights.push(m[1]);
  }
  return weights.length > 0 ? weights : null;
}

/**
 * Traces static imports from the cold-start entrypoint (`src/entrypoints/newtab/main.tsx`),
 * skipping dynamic `import()` boundaries, to collect the exact Phosphor icons needed on
 * first paint so secondary icons can be grouped into a lazy chunk without polluting preload.
 */
function scanColdStartPhosphorIcons(srcRoot: string): Set<string> {
  const visited = new Set<string>();
  const coldIcons = new Set<string>();
  const staticImportRe =
    /(?:^|\n)\s*(?:import|export)\s+(?!type\b)(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]/g;
  const phosphorImportRe =
    /import\s*\{([^}]+)\}\s*from\s*['"]@phosphor-icons\/react['"]/g;

  const resolveLocal = (fromFile: string, spec: string): string | null => {
    let base: string;
    if (spec.startsWith('@/')) base = join(srcRoot, spec.slice(2));
    else if (spec.startsWith('.')) base = resolve(dirname(fromFile), spec);
    else return null;
    for (const cand of [
      base,
      `${base}.ts`,
      `${base}.tsx`,
      join(base, 'index.ts'),
      join(base, 'index.tsx'),
    ]) {
      if (existsSync(cand) && !cand.endsWith('.css')) return cand;
    }
    return null;
  };

  const walk = (file: string) => {
    if (visited.has(file) || !existsSync(file)) return;
    visited.add(file);
    const code = readFileSync(file, 'utf8');
    phosphorImportRe.lastIndex = 0;
    for (const m of code.matchAll(phosphorImportRe)) {
      for (const raw of (m[1] ?? '').split(',')) {
        const cleaned = raw.replace(/\btype\s+/, '').trim();
        if (!cleaned) continue;
        const iconName = cleaned.split(/\s+as\s+/)[0]?.trim();
        if (iconName && iconName !== 'Icon') coldIcons.add(iconName);
      }
    }
    staticImportRe.lastIndex = 0;
    for (const m of code.matchAll(staticImportRe)) {
      const spec = m[1];
      if (!spec) continue;
      const target = resolveLocal(file, spec);
      if (target) walk(target);
    }
  };

  walk(join(srcRoot, 'entrypoints/newtab/main.tsx'));
  return coldIcons;
}

const COLD_START_PHOSPHOR_ICONS = scanColdStartPhosphorIcons(
  join(process.cwd(), 'src'),
);

/**
 * Removes comments and quoted string literals so non-JSX identifier checks do
 * not falsely treat words like `'Key'`, `'Pause'`, or `'ArrowLeft'` as icon refs.
 */
function stripCommentsAndStrings(code: string): string {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\n]*/g, '')
    .replace(/'(?:\\.|[^'\\])*'/g, "''")
    .replace(/"(?:\\.|[^"\\])*"/g, '""');
}

function collectTsFiles(dir: string): string[] {
  if (!existsSync(dir)) return [];
  const results: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectTsFiles(full));
    } else if (extname(entry.name) === '.ts' || extname(entry.name) === '.tsx') {
      results.push(full);
    }
  }
  return results;
}

/**
 * Scans src/ for all @phosphor-icons/react imports and records the exact weights
 * used per icon. Falls back to SAFE_DEFAULT_PHOSPHOR_WEIGHTS whenever an icon
 * is passed as a dynamic reference or uses a non-literal weight expression.
 */
function scanUsedPhosphorWeights(srcRoot: string): Map<string, Set<string>> {
  const usage = new Map<string, Set<string>>();
  const addWeights = (iconName: string, weights: Iterable<string>) => {
    let set = usage.get(iconName);
    if (!set) {
      set = new Set<string>();
      usage.set(iconName, set);
    }
    for (const w of weights) {
      set.add(w);
    }
  };

  const importRe = /import\s*\{([^}]+)\}\s*from\s*['"]@phosphor-icons\/react['"]/g;

  for (const filePath of collectTsFiles(srcRoot)) {
    const content = readFileSync(filePath, 'utf8');
    if (!content.includes('@phosphor-icons/react')) continue;

    // Strip import statements from a working copy so reference checks don't match imports
    const body = content.replace(importRe, '');
    const normalizedPath = filePath.replaceAll('\\', '/');
    const fileWeightOverride = PHOSPHOR_DYNAMIC_FILE_WEIGHTS.find((rule) =>
      normalizedPath.endsWith(rule.suffix),
    );
    importRe.lastIndex = 0;

    let match: RegExpExecArray | null = importRe.exec(content);
    while (match !== null) {
      const specGroup = match[1] ?? '';
      const specifiers = specGroup.split(',');
      for (const rawSpec of specifiers) {
        const cleaned = rawSpec.replace(/\btype\s+/, '').trim();
        if (!cleaned) continue;
        const asMatch = /^(\w+)\s+as\s+(\w+)$/.exec(cleaned);
        const importedName = asMatch?.[1] ?? cleaned;
        const localName = asMatch?.[2] ?? cleaned;

        // Check JSX usages: <LocalName ...>
        const jsxRe = new RegExp(`<${localName}(?=[\\s/>])([^>]*?)>`, 'gs');
        let jsxCount = 0;
        let jsxMatch: RegExpExecArray | null = jsxRe.exec(body);
        while (jsxMatch !== null) {
          jsxCount += 1;
          const attrs = jsxMatch[1] ?? '';
          const literalWeight =
            /\bweight\s*=\s*(?:"(\w+)"|'([^']+)'|\{\s*['"](\w+)['"]\s*\})/.exec(attrs);
          const exprWeight = /\bweight\s*=\s*\{([^}]+)\}/.exec(attrs);
          const ternaryWeights = exprWeight?.[1]
            ? extractTernaryWeights(exprWeight[1])
            : null;
          if (literalWeight) {
            const w = literalWeight[1] ?? literalWeight[2] ?? literalWeight[3];
            if (w) addWeights(importedName, [w]);
          } else if (ternaryWeights) {
            addWeights(importedName, ternaryWeights);
          } else if (/\bweight\s*=/.test(attrs) || /\{\s*\.\.\./.test(attrs)) {
            addWeights(
              importedName,
              fileWeightOverride?.weights ?? SAFE_DEFAULT_PHOSPHOR_WEIGHTS,
            );
          } else {
            addWeights(importedName, ['regular']);
          }
          jsxMatch = jsxRe.exec(body);
        }

        // Count non-JSX identifier occurrences of localName in stripped code.
        // Ignore quoted strings/comments and JSX text children like `>Pause<`.
        const bodyWithoutJsxTags = stripCommentsAndStrings(
          body
            .replace(new RegExp(`</?${localName}(?=[\\s/>])`, 'g'), '')
            .replace(/>[^<{}]*</g, '><'),
        );
        const nonJsxRe = new RegExp(`\\b${localName}\\b`);
        if (jsxCount === 0 || nonJsxRe.test(bodyWithoutJsxTags)) {
          addWeights(
            importedName,
            fileWeightOverride?.weights ?? SAFE_DEFAULT_PHOSPHOR_WEIGHTS,
          );
        }
      }
      match = importRe.exec(content);
    }
  }

  return usage;
}

/**
 * Strips unused weight entries from @phosphor-icons/react/dist/defs/*.es.js
 * `new Map([ ["bold", ...], ["duotone", ...], ... ])` definitions at build time.
 */
function prunePhosphorDefModule(
  code: string,
  allowedWeights: Set<string>,
): string | null {
  const mapStart = code.indexOf('new Map([');
  if (mapStart === -1) return null;
  const arrStart = code.indexOf('[', mapStart);
  if (arrStart === -1) return null;

  // Walk the top-level array inside `new Map([ ... ])`
  let depth = 0;
  let inString: string | null = null;
  let arrEnd = -1;
  const entries: Array<{ weight: string; text: string }> = [];
  let entryStart = -1;

  for (let i = arrStart; i < code.length; i += 1) {
    const ch = code[i];
    if (inString) {
      if (ch === '\\') {
        i += 1;
        continue;
      }
      if (ch === inString) {
        inString = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      inString = ch;
      continue;
    }
    if (ch === '[') {
      depth += 1;
      if (depth === 2) {
        entryStart = i;
      }
    } else if (ch === ']') {
      if (depth === 2 && entryStart !== -1) {
        const text = code.slice(entryStart, i + 1);
        const weightMatch = /^\[\s*["'](\w+)["']\s*,/.exec(text);
        if (weightMatch?.[1]) {
          entries.push({ weight: weightMatch[1], text });
        }
        entryStart = -1;
      }
      depth -= 1;
      if (depth === 0) {
        arrEnd = i;
        break;
      }
    }
  }

  if (arrEnd === -1 || entries.length === 0) return null;

  const kept = entries.filter((e) => allowedWeights.has(e.weight));
  if (kept.length === entries.length) return null;

  const replacement = `[\n${kept.map((e) => e.text).join(',\n')}\n]`;
  return `${code.slice(0, arrStart)}${replacement}${code.slice(arrEnd + 1)}`;
}

/**
 * Vite build-time plugin that prunes unused Phosphor icon weights
 * (e.g. thin/light and unused bold/fill/duotone variants per icon),
 * saving ~25-35 KB gzip without altering runtime icon rendering.
 */
function prunePhosphorWeights(): Plugin {
  let usedWeights: Map<string, Set<string>> | null = null;
  const srcRoot = join(process.cwd(), 'src');

  return {
    name: 'omt:prune-phosphor-weights',
    enforce: 'pre',
    buildStart() {
      usedWeights = scanUsedPhosphorWeights(srcRoot);
    },
    transform(code, id) {
      const normalized = id.replaceAll('\\', '/');
      const defMatch = /@phosphor-icons\/react\/dist\/defs\/([^/]+)\.es\.js$/.exec(
        normalized,
      );
      if (!defMatch) return null;

      if (!usedWeights) {
        usedWeights = scanUsedPhosphorWeights(srcRoot);
      }

      const iconName = defMatch[1];
      if (!iconName) return null;
      const allowed = usedWeights.get(iconName) ?? SAFE_DEFAULT_PHOSPHOR_WEIGHTS;
      const pruned = prunePhosphorDefModule(code, allowed);
      if (!pruned) return null;

      return { code: pruned, map: null };
    },
  };
}

/**
 * Marks @material/material-color-utilities pure ESM modules as side-effect-free
 * so Vite/Rolldown tree-shakes unused image quantizers and unused scheme classes.
 */
function pureMaterialColorUtilities(): Plugin {
  return {
    name: 'omt:pure-material-color-utilities',
    transform(_code, id) {
      if (id.includes('material-color-utilities')) {
        return { moduleSideEffects: false };
      }
      return null;
    },
  };
}

export default defineConfig({
  srcDir: 'src',
  modules: ['@wxt-dev/module-react'],
  manifest: {
    default_locale: 'en',
    name: '__MSG_extName__',
    short_name: '__MSG_extShortName__',
    description: '__MSG_extDescription__',
    homepage_url: 'https://bg4jts.github.io/ohmy-tab/',
    permissions: ['storage', 'unlimitedStorage'],
    optional_permissions: ['bookmarks', 'topSites', 'favicon'],
    optional_host_permissions: ['https://*/*'],
    sandbox: {
      pages: IS_STORE_BUILD
        ? ['pack-sandbox.html']
        : ['pack-sandbox.html', 'widget-sandbox.html'],
    },
    content_security_policy: {
      sandbox: IS_STORE_BUILD
        ? "sandbox allow-scripts allow-forms allow-popups allow-modals; default-src 'none'; script-src 'self' 'unsafe-inline' blob:; style-src 'self' 'unsafe-inline' blob: data:; img-src 'self' blob: data:; font-src 'self' blob: data:; media-src 'self' blob: data:; connect-src 'self' blob: data:; child-src 'self' blob: data:; frame-src 'self' blob: data:; worker-src 'self' blob:; object-src 'none';"
        : "sandbox allow-scripts allow-forms allow-popups allow-modals; default-src 'none'; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; style-src 'self' 'unsafe-inline' blob: data:; img-src 'self' blob: data:; font-src 'self' blob: data:; media-src 'self' blob: data:; connect-src 'self' blob: data:; child-src 'self' blob: data:; frame-src 'self' blob: data:; worker-src 'self' blob:; object-src 'none';",
    },
    icons: {
      16: 'icon/16.png',
      32: 'icon/32.png',
      48: 'icon/48.png',
      128: 'icon/128.png',
    },
  },
  vite: () => ({
    define: {
      __OMT_STORE_BUILD__: JSON.stringify(IS_STORE_BUILD),
      __OMT_VERSION__: JSON.stringify(PKG_VERSION),
    },
    plugins: [tailwindcss(), prunePhosphorWeights(), pureMaterialColorUtilities()],
    build: {
      target: 'esnext',
    },
  }),
  hooks: {
    'build:done': (wxt) => {
      if (!IS_STORE_BUILD) return;
      const widgetSandboxPath = join(wxt.config.outDir, 'widget-sandbox.html');
      if (existsSync(widgetSandboxPath)) {
        rmSync(widgetSandboxPath, { force: true });
      }
    },
    'vite:build:extendConfig': (_entrypoints, viteConfig) => {
      // Only apply vendor chunk splitting to multi-page HTML builds (e.g. newtab),
      // never to IIFE library builds (dev-reload background or content scripts)
      // where Vite 8 / Rolldown disables codeSplitting.
      if (viteConfig.build?.lib) {
        return;
      }
      viteConfig.build ??= {};
      viteConfig.build.rollupOptions ??= {};
      const existingOutput = viteConfig.build.rollupOptions.output;
      if (!Array.isArray(existingOutput)) {
        viteConfig.build.rollupOptions.output = {
          ...existingOutput,
          manualChunks(id) {
            if (id.includes('material-color-utilities')) {
              return 'm3-color-engine';
            }
            if (
              id.includes('node_modules/react-dom') ||
              id.includes('node_modules/react/')
            ) {
              return 'react-vendor';
            }
            const normalizedId = id.replaceAll('\\', '/');
            if (normalizedId.includes('@phosphor-icons/react/dist/lib/')) {
              return 'icons-core';
            }
            const phosphorMatch =
              /@phosphor-icons\/react\/dist\/(?:csr|defs)\/([^/]+)\.es\.js$/.exec(
                normalizedId,
              );
            if (phosphorMatch?.[1]) {
              return COLD_START_PHOSPHOR_ICONS.has(phosphorMatch[1])
                ? 'icons-core'
                : 'icons-secondary';
            }
            return undefined;
          },
        };
      }
    },
  },
});
