import type { WidgetTileSize } from '@/schemas/dotfiles-defaults';

const VALID_SIZES = new Set<WidgetTileSize>(['2x1', '2x2', '4x2', '4x3']);
const VALID_SURFACES = new Set(['card', 'minimal', 'frameless']);
const VALID_THEMES = new Set(['adaptive', 'custom']);
const VALID_CATEGORIES = new Set([
  'productivity',
  'developer',
  'reading',
  'time',
  'finance',
  'creative',
]);

function slugifyWidgetId(raw: string): string {
  const base = raw
    .replace(/\.(m?js)$/i, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  return base.length >= 2 ? base : 'local-js-widget';
}

function parseHeaderLines(source: string): Map<string, string[]> {
  const map = new Map<string, string[]>();
  const match = source.match(
    /\/\/\s*==OhMyTabWidget==\s*\r?\n([\s\S]*?)\/\/\s*==\/OhMyTabWidget==/,
  );
  const block = match?.[1];
  if (!block) return map;

  for (const line of block.split(/\r?\n/)) {
    const m = line.match(/^\s*\/\/\s*@([a-zA-Z0-9:_-]+)\s+(.+?)\s*$/);
    if (!m?.[1] || !m[2]) continue;
    const key = m[1].toLowerCase();
    const val = m[2].trim();
    const list = map.get(key) ?? [];
    list.push(val);
    map.set(key, list);
  }
  return map;
}

function firstTag(tags: Map<string, string[]>, key: string): string | undefined {
  return tags.get(key)?.[0];
}

/**
 * Statically parses an optional `// ==OhMyTabWidget==` metadata header from a
 * single-file `.js`/`.mjs` widget without executing any untrusted code.
 */
export function buildManifestFromJsSource(
  source: string,
  fileName: string,
): Record<string, unknown> {
  const tags = parseHeaderLines(source);
  const rawId = firstTag(tags, 'id') ?? slugifyWidgetId(fileName);
  const fallbackTitle = fileName.replace(/\.(m?js)$/i, '') || 'Local JS Widget';
  const nameEn = firstTag(tags, 'name') ?? fallbackTitle;
  const nameZh = firstTag(tags, 'name:zh') ?? nameEn;
  const descEn =
    firstTag(tags, 'description') ?? 'Local single-file JavaScript widget.';
  const descZh = firstTag(tags, 'description:zh') ?? descEn;
  const version = firstTag(tags, 'version') ?? '1.0.0';
  const author = firstTag(tags, 'author') ?? 'Local Dev';

  const rawCategory = (firstTag(tags, 'category') ?? 'productivity').toLowerCase();
  const category = VALID_CATEGORIES.has(rawCategory) ? rawCategory : 'productivity';

  const rawSize = firstTag(tags, 'size') ?? '2x2';
  const defaultSize: WidgetTileSize = VALID_SIZES.has(rawSize as WidgetTileSize)
    ? (rawSize as WidgetTileSize)
    : '2x2';

  const rawSizes = firstTag(tags, 'sizes');
  const parsedSizes = rawSizes
    ? rawSizes
        .split(/[\s,]+/)
        .filter((s): s is WidgetTileSize => VALID_SIZES.has(s as WidgetTileSize))
    : [defaultSize];
  const supportedSizes = Array.from(
    new Set<WidgetTileSize>([defaultSize, ...parsedSizes]),
  );

  const rawSurface = (firstTag(tags, 'surface') ?? 'card').toLowerCase();
  const surfaceStyle = VALID_SURFACES.has(rawSurface) ? rawSurface : 'card';

  const rawTheme = (firstTag(tags, 'theme') ?? 'adaptive').toLowerCase();
  const themeMode = VALID_THEMES.has(rawTheme) ? rawTheme : 'adaptive';

  const storageRaw = (firstTag(tags, 'storage') ?? 'true').toLowerCase();
  const storage = storageRaw !== 'false' && storageRaw !== '0' && storageRaw !== 'no';

  const domains = (tags.get('domain') ?? [])
    .flatMap((v) => v.split(/[\s,]+/))
    .map((d) => d.trim())
    .filter(Boolean);

  return {
    schemaVersion: 2,
    id: rawId,
    version,
    name: { en: nameEn, zh: nameZh },
    description: { en: descEn, zh: descZh },
    author,
    category,
    defaultSize,
    supportedSizes,
    surfaceStyle,
    themeMode,
    source: {
      kind: 'local-pack',
      packId: 'pending',
      entryFile: 'index.html',
    },
    permissions: {
      storage,
      domains,
    },
  };
}

/**
 * Generates a minimal HTML shell for a single-file `.js`/`.mjs` widget with a
 * built-in `window.omt` bridge so developers need zero HTML or SDK boilerplate.
 */
export function buildJsWidgetWrapperHtml(
  scriptFileName: string,
  isModule: boolean,
): string {
  const typeAttr = isModule ? ' type="module"' : '';
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<meta name="color-scheme" content="dark light" />
<style>
  html{color-scheme:dark light}
  *,*::before,*::after{box-sizing:border-box}
  html,body,#app{margin:0;padding:0;width:100%;height:100%;overflow:hidden;background:transparent;color:var(--omt-text,CanvasText);font-family:var(--omt-font-sans,system-ui,sans-serif)}
</style>
</head>
<body>
<div id="app"></div>
<script>
(() => {
  let ctx = null;
  let seq = 0;
  const pending = new Map();
  const subs = { theme: new Set(), resize: new Set(), lifecycle: new Set(), config: new Set(), init: new Set() };
  const emit = (k, v) => { for (const fn of subs[k]) { try { fn(v); } catch (err) { console.warn('[OhMyTab Widget] Listener error for "' + k + '":', err); } } };
  const applyTheme = (t) => {
    if (!t || typeof t !== 'object') return;
    const r = document.documentElement;
    if (typeof t.paradigm === 'string') r.dataset.paradigm = t.paradigm;
    if (typeof t.mode === 'string') { r.dataset.mode = t.mode; r.style.colorScheme = t.mode; }
    if (t.tokens && typeof t.tokens === 'object') {
      for (const [k, v] of Object.entries(t.tokens)) {
        if (k.startsWith('--omt-') && typeof v === 'string') r.style.setProperty(k, v);
      }
    }
  };
  const rpc = (method, params) => new Promise((resolve, reject) => {
    const id = 'rpc-' + (++seq);
    pending.set(id, { resolve, reject });
    window.parent.postMessage({ type: 'omt:rpc', id, method, params }, '*');
  });
  window.addEventListener('message', (ev) => {
    if (ev.source !== window.parent) return;
    const m = ev.data;
    if (!m || typeof m !== 'object') return;
    if (m.type === 'omt:init') {
      ctx = m;
      if (m.theme) applyTheme(m.theme);
      emit('init', m);
      if (m.theme) emit('theme', m.theme);
      if (m.size) emit('resize', m.size);
      if (m.config) emit('config', m.config);
    } else if (m.type === 'omt:theme' && m.payload) {
      if (ctx) ctx = { ...ctx, theme: m.payload };
      applyTheme(m.payload);
      emit('theme', m.payload);
    } else if (m.type === 'omt:resize') {
      emit('resize', m.payload ?? m);
    } else if (m.type === 'omt:lifecycle') {
      emit('lifecycle', m);
    } else if (m.type === 'omt:config') {
      if (ctx) ctx = { ...ctx, config: m.config };
      emit('config', m.config);
    } else if (m.type === 'omt:rpc:res' && pending.has(m.id)) {
      const p = pending.get(m.id);
      pending.delete(m.id);
      if (m.ok) p.resolve(m.data); else p.reject(new Error(m.error || 'RPC failed'));
    }
  });
  const on = (k, cb) => { subs[k].add(cb); return () => subs[k].delete(cb); };
  window.omt = {
    getContext: () => ctx,
    onInit: (cb) => { if (ctx) cb(ctx); return on('init', cb); },
    onTheme: (cb) => { if (ctx?.theme) cb(ctx.theme); return on('theme', cb); },
    onResize: (cb) => on('resize', cb),
    onLifecycle: (cb) => on('lifecycle', cb),
    onConfig: (cb) => { if (ctx?.config) cb(ctx.config); return on('config', cb); },
    storage: {
      get: (key) => rpc('storage.get', { key }),
      set: (key, value) => rpc('storage.set', { key, value }),
      remove: (key) => rpc('storage.remove', { key }),
      clear: () => rpc('storage.clear', {}),
    },
    fetch: (url, init) => rpc('fetch', { url, method: init?.method || 'GET', headers: init?.headers }),
  };
  window.parent.postMessage({ type: 'omt:ready', sdkVersion: 1 }, '*');
})();
</script>
<script${typeAttr} src="./${scriptFileName}"></script>
</body>
</html>`;
}
