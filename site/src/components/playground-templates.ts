import type { ResolvedColorMode, ThemeParadigm } from '@omt/themes/types';

export type PlaygroundTileSize = '2x1' | '2x2' | '4x2' | '4x3';

export interface PlaygroundTemplate {
  id: string;
  nameZh: string;
  nameEn: string;
  descZh: string;
  descEn: string;
  defaultSize: PlaygroundTileSize;
  category: string;
  code: string;
}

export const PLAYGROUND_SIZES: Record<
  PlaygroundTileSize,
  { width: number; height: number }
> = {
  '2x1': { width: 220, height: 112 },
  '2x2': { width: 220, height: 220 },
  '4x2': { width: 420, height: 220 },
  '4x3': { width: 420, height: 316 },
};

export const PLAYGROUND_TEMPLATES: readonly PlaygroundTemplate[] = [
  {
    id: 'focus-counter',
    nameZh: '专注计数器',
    nameEn: 'Focus Counter',
    descZh: '演示 omt.storage 持久化与主题自适应',
    descEn: 'Shows omt.storage & adaptive theme tokens',
    defaultSize: '2x2',
    category: 'productivity',
    code: `const root = document.getElementById('app');
root.innerHTML = \`
  <div style="height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:16px;box-sizing:border-box;">
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <span style="font-size:11px;font-weight:600;letter-spacing:0.08em;text-transform:uppercase;color:var(--omt-on-surface-variant);">Focus Reps</span>
      <span id="meta" style="font-size:10px;padding:2px 8px;border-radius:var(--omt-radius-pill);background:var(--omt-primary-container);color:var(--omt-on-primary-container);">2x2</span>
    </div>
    <div id="count" style="font-size:44px;font-weight:600;line-height:1;font-variant-numeric:tabular-nums;color:var(--omt-on-surface);">0</div>
    <div style="display:flex;gap:8px;">
      <button id="add" style="flex:1;padding:7px 10px;border:0;cursor:pointer;font-size:12px;font-weight:600;border-radius:var(--omt-radius-control);background:var(--omt-primary);color:var(--omt-on-primary);">+1 Session</button>
      <button id="reset" style="padding:7px 10px;border:1px solid var(--omt-outline-variant);cursor:pointer;font-size:12px;border-radius:var(--omt-radius-control);background:transparent;color:var(--omt-on-surface-variant);">Reset</button>
    </div>
  </div>
\`;

let count = 0;
const countEl = document.getElementById('count');
const metaEl = document.getElementById('meta');

async function render() {
  countEl.textContent = String(count);
}

omt.ready().then(async (ctx) => {
  metaEl.textContent = ctx.size.tileSize;
  const saved = await omt.storage.get('reps');
  count = Number(saved ?? 0);
  render();
});

omt.onResize((size) => {
  metaEl.textContent = size.tileSize;
});

document.getElementById('add').onclick = async () => {
  count += 1;
  await omt.storage.set('reps', count);
  render();
};

document.getElementById('reset').onclick = async () => {
  count = 0;
  await omt.storage.set('reps', count);
  render();
};`,
  },
  {
    id: 'theme-swatch',
    nameZh: 'HCT 令牌监视器',
    nameEn: 'HCT Token Inspector',
    descZh: '实时读取当前范式、模式与色彩令牌',
    descEn: 'Reads live paradigm, mode & --omt-* tokens',
    defaultSize: '4x2',
    category: 'developer',
    code: `const root = document.getElementById('app');
root.innerHTML = \`
  <div style="height:100%;display:flex;flex-direction:column;justify-content:space-between;padding:16px;box-sizing:border-box;">
    <div style="display:flex;justify-content:space-between;align-items:center;">
      <strong style="font-size:13px;color:var(--omt-on-surface);">Live Design Tokens</strong>
      <span id="badge" style="font-size:10px;padding:2px 8px;border-radius:var(--omt-radius-pill);background:var(--omt-secondary-container);color:var(--omt-on-secondary-container);">zen-bento</span>
    </div>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-top:10px;">
      <div style="padding:10px;border-radius:var(--omt-radius-control);background:var(--omt-primary);color:var(--omt-on-primary);font-size:10px;font-weight:600;">Primary</div>
      <div style="padding:10px;border-radius:var(--omt-radius-control);background:var(--omt-primary-container);color:var(--omt-on-primary-container);font-size:10px;font-weight:600;">Container</div>
      <div style="padding:10px;border-radius:var(--omt-radius-control);background:var(--omt-secondary-container);color:var(--omt-on-secondary-container);font-size:10px;font-weight:600;">Secondary</div>
      <div style="padding:10px;border-radius:var(--omt-radius-control);background:var(--omt-tertiary-container);color:var(--omt-on-tertiary-container);font-size:10px;font-weight:600;">Tertiary</div>
    </div>
    <div id="info" style="font-size:11px;color:var(--omt-on-surface-variant);font-family:monospace;">Waiting for omt:init...</div>
  </div>
\`;

const badgeEl = document.getElementById('badge');
const infoEl = document.getElementById('info');

function update(theme) {
  badgeEl.textContent = theme.paradigm + ' · ' + theme.mode;
  infoEl.textContent = '--omt-radius-card: ' + (theme.tokens['--omt-radius-card'] || 'auto');
}

omt.ready().then((ctx) => update(ctx.theme));
omt.onTheme((theme) => update(theme));`,
  },
  {
    id: 'clock-pulse',
    nameZh: '秒级脉搏时钟',
    nameEn: 'Pulse Clock',
    descZh: '极简等宽数字时钟，适合 2x1 迷你磁贴',
    descEn: 'Minimal tabular clock built for 2x1 tiles',
    defaultSize: '2x1',
    category: 'time',
    code: `const root = document.getElementById('app');
root.innerHTML = \`
  <div style="height:100%;display:flex;align-items:center;justify-content:space-between;padding:0 18px;box-sizing:border-box;">
    <div>
      <div id="time" style="font-size:28px;font-weight:600;line-height:1.1;font-variant-numeric:tabular-nums;color:var(--omt-on-surface);">00:00</div>
      <div id="date" style="font-size:11px;color:var(--omt-on-surface-variant);margin-top:2px;">--</div>
    </div>
    <div id="sec" style="width:42px;height:42px;border-radius:var(--omt-radius-pill);display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600;font-variant-numeric:tabular-nums;background:var(--omt-primary-container);color:var(--omt-on-primary-container);">00</div>
  </div>
\`;

const pad = (n) => String(n).padStart(2, '0');
function tick() {
  const d = new Date();
  document.getElementById('time').textContent = pad(d.getHours()) + ':' + pad(d.getMinutes());
  document.getElementById('sec').textContent = pad(d.getSeconds());
  document.getElementById('date').textContent = d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
}
tick();
setInterval(tick, 1000);
omt.ready();`,
  },
];

export function wrapSingleFileWidgetJs(
  template: PlaygroundTemplate,
  userCode: string,
  size: PlaygroundTileSize,
): string {
  return `// ==OhMyTabWidget==
// @id ${template.id}
// @name ${template.nameEn}
// @name:zh ${template.nameZh}
// @description ${template.descEn}
// @description:zh ${template.descZh}
// @version 1.0.0
// @author Community
// @category ${template.category}
// @size ${size}
// @sizes 2x1, 2x2, 4x2, 4x3
// @storage true
// ==/OhMyTabWidget==

${userCode.trim()}
`;
}

export function buildPlaygroundSrcDoc(
  userCode: string,
  paradigm: ThemeParadigm,
  mode: ResolvedColorMode,
  tokens: Record<string, string>,
  size: PlaygroundTileSize,
): string {
  const dims = PLAYGROUND_SIZES[size];
  const serializedInit = JSON.stringify({
    paradigm,
    mode,
    tokens,
    size: { tileSize: size, width: dims.width, height: dims.height },
  }).replace(/</g, '\\u003c');

  // Escape closing script tags in user code so srcDoc never breaks prematurely.
  const safeUserCode = userCode.replace(/<\/script/gi, '<\\/script');

  return `<!doctype html>
<html lang="en" data-paradigm="${paradigm}" data-mode="${mode}">
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none';" />
<style>
  html, body, #app { margin: 0; padding: 0; width: 100%; height: 100%; overflow: hidden; }
  body {
    background: var(--omt-surface);
    color: var(--omt-on-surface);
    font-family: var(--omt-font-family, system-ui, sans-serif);
    box-sizing: border-box;
  }
</style>
</head>
<body>
<div id="app"></div>
<script>
(function () {
  const initData = ${serializedInit};
  const mem = new Map();
  let currentTheme = { paradigm: initData.paradigm, mode: initData.mode, tokens: initData.tokens };
  let currentSize = initData.size;
  const themeListeners = new Set();
  const resizeListeners = new Set();

  function applyTheme(theme) {
    currentTheme = theme;
    const root = document.documentElement;
    root.dataset.paradigm = theme.paradigm;
    root.dataset.mode = theme.mode;
    for (const [k, v] of Object.entries(theme.tokens || {})) {
      if (k.startsWith('--omt-') && typeof v === 'string') {
        root.style.setProperty(k, v);
      }
    }
  }
  applyTheme(currentTheme);

  window.addEventListener('message', (ev) => {
    const msg = ev.data;
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'omt:theme' && msg.theme) {
      applyTheme(msg.theme);
      themeListeners.forEach((fn) => fn(currentTheme));
    } else if (msg.type === 'omt:resize' && msg.size) {
      currentSize = msg.size;
      resizeListeners.forEach((fn) => fn(currentSize));
    }
  });

  window.omt = {
    async ready() {
      return {
        instanceId: 'playground-preview',
        locale: navigator.language || 'en-US',
        size: currentSize,
        theme: currentTheme,
        config: {},
        lifecycle: { visible: true, reducedMotion: false },
      };
    },
    onTheme(fn) {
      themeListeners.add(fn);
      return () => themeListeners.delete(fn);
    },
    onResize(fn) {
      resizeListeners.add(fn);
      return () => resizeListeners.delete(fn);
    },
    onConfig() { return () => {}; },
    storage: {
      async get(key) { return mem.has(key) ? mem.get(key) : null; },
      async set(key, value) { mem.set(key, value); },
      async remove(key) { mem.delete(key); },
      async clear() { mem.clear(); },
    },
    async fetch() {
      return { status: 403, ok: false, headers: {}, body: 'Fetch disabled in playground', json() { return {}; } };
    },
  };
})();
</script>
<script>
try {
${safeUserCode}
} catch (err) {
  const el = document.getElementById('app');
  if (el) {
    const pre = document.createElement('pre');
    pre.style.cssText = 'margin:0;padding:12px;font-size:11px;color:#ef4444;white-space:pre-wrap;font-family:monospace;';
    pre.textContent = String((err && err.message) || err);
    el.replaceChildren(pre);
  }
}
</script>
</body>
</html>`;
}
