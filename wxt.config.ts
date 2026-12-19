import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { extname, join } from 'node:path';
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
          if (literalWeight) {
            const w = literalWeight[1] ?? literalWeight[2] ?? literalWeight[3];
            if (w) addWeights(importedName, [w]);
          } else if (/\bweight\s*=/.test(attrs) || /\{\s*\.\.\./.test(attrs)) {
            addWeights(importedName, SAFE_DEFAULT_PHOSPHOR_WEIGHTS);
          } else {
            addWeights(importedName, ['regular']);
          }
          jsxMatch = jsxRe.exec(body);
        }

        // Count all identifier occurrences of localName in body.
        // If referenced outside JSX opening tags (e.g. `icon: Sparkle`), keep safe defaults.
        const bodyWithoutJsxTags = body.replace(
          new RegExp(`</?${localName}(?=[\\s/>])`, 'g'),
          '',
        );
        const nonJsxRe = new RegExp(`\\b${localName}\\b`);
        if (jsxCount === 0 || nonJsxRe.test(bodyWithoutJsxTags)) {
          const normalizedPath = filePath.replaceAll('\\', '/');
          if (normalizedPath.endsWith('/src/utils/icon-uri.ts')) {
            addWeights(importedName, ['duotone']);
          } else {
            addWeights(importedName, SAFE_DEFAULT_PHOSPHOR_WEIGHTS);
          }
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
        ? "sandbox allow-scripts allow-forms allow-popups allow-modals; script-src 'self' 'unsafe-inline' blob:; child-src 'self' blob: data:; frame-src 'self' blob: data:; worker-src 'self' blob:;"
        : "sandbox allow-scripts allow-forms allow-popups allow-modals; script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; child-src 'self' blob: data:; frame-src 'self' blob: data:; worker-src 'self' blob:;",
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
            return undefined;
          },
        };
      }
    },
  },
});
