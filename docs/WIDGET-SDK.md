# OhMyTab Widget SDK Developer Guide (v0.4.0)

Build open, sandboxed widgets for OhMyTab using any frontend technology (vanilla HTML/CSS/JS, React, Vue, Svelte, Canvas, SVG, or WebGL). Widgets run inside strict MV3-compliant sandboxes with zero access to `chrome.*` APIs or host DOM, while optionally syncing with OhMyTab's live Design Tokens (`zen-bento`, `material-you-m3`, `terminal-mono`, Light/Dark) via the lightweight `@ohmytab/widget-sdk` (`<= 2 KB` gzip).

---

## 1. Architecture: Dual-Channel Isolation

OhMyTab supports two widget distribution channels that share the exact same `omt:*` `postMessage` protocol:

| Channel                                                | Source `kind`  | Runtime Sandbox                                                     | Best For                                                                     |
| :----------------------------------------------------- | :------------- | :------------------------------------------------------------------ | :--------------------------------------------------------------------------- |
| **Channel A — Remote HTTPS**                           | `"remote"`     | Cross-origin `<iframe>` loading `https://...`                       | Online Marketplace widgets hosted on static HTTPS origins                    |
| **Channel B — Local Widget (`.js` / `.zip` / Folder)** | `"local-pack"` | MV3 `public/widget-sandbox.html` (`null` origin, offline Blob URLs) | Single-file JS quick prototyping, local development, private offline widgets |

Both channels enforce:

- `sandbox="allow-scripts allow-forms allow-popups"` (no `allow-same-origin`, no `allow-top-navigation`).
- `referrerPolicy="no-referrer"` and `loading="lazy"`.
- Zero remote code execution in extension-privileged contexts.
- Automatic edit-mode pointer shield in the host so dragging, resizing (`2x1`/`2x2`/`4x2`/`4x3`), and deleting tiles are never swallowed by your iframe.

---

## 2. Manifest v2 Specification (`manifest.json`)

Every widget (remote or local pack) is described by a `SandboxedWidgetManifest` (`schemaVersion: 2`):

```json
{
  "schemaVersion": 2,
  "id": "my-widget",
  "version": "1.0.0",
  "name": { "en": "My Widget", "zh": "我的控件" },
  "description": {
    "en": "Short description of what this widget does.",
    "zh": "简短描述该控件的功能。"
  },
  "author": "Your Name",
  "category": "productivity",
  "defaultSize": "2x2",
  "supportedSizes": ["2x1", "2x2", "4x2", "4x3"],
  "surfaceStyle": "card",
  "themeMode": "adaptive",
  "source": {
    "kind": "remote",
    "entryUrl": "https://widgets.example.com/my-widget/index.html"
  },
  "permissions": {
    "storage": true,
    "domains": ["api.github.com"]
  },
  "configSchema": [
    {
      "key": "refreshMinutes",
      "type": "number",
      "label": { "en": "Refresh (min)", "zh": "刷新间隔（分钟）" },
      "default": 30,
      "min": 5,
      "max": 120,
      "step": 5
    }
  ]
}
```

### Field Reference

| Field                 | Required | Rules                                                                                                                                              |
| :-------------------- | :------- | :------------------------------------------------------------------------------------------------------------------------------------------------- |
| `schemaVersion`       | Yes      | Must be `2`.                                                                                                                                       |
| `id`                  | Yes      | Lowercase slug `/^[a-z0-9-]{2,48}$/`.                                                                                                              |
| `version`             | Yes      | Semver string (e.g. `"1.0.0"`).                                                                                                                    |
| `name`, `description` | Yes      | `{ en: string, zh: string }` (1–240 chars each).                                                                                                   |
| `author`              | Yes      | 1–64 chars.                                                                                                                                        |
| `category`            | Yes      | `"productivity" \| "developer" \| "reading" \| "time" \| "finance" \| "creative"`.                                                                 |
| `defaultSize`         | Yes      | `"2x1" \| "2x2" \| "4x2" \| "4x3"`.                                                                                                                |
| `supportedSizes`      | Yes      | 1–4 tile sizes from `["2x1", "2x2", "4x2", "4x3"]`.                                                                                                |
| `surfaceStyle`        | No       | `"card"` (default Bento/M3 card shell), `"minimal"` (rounded container without header), or `"frameless"` (fully transparent host frame).           |
| `themeMode`           | No       | `"adaptive"` (default, consumes `--omt-*` tokens) or `"custom"` (independent visual style).                                                        |
| `thumbnailUrl`        | No       | Optional `https://` preview image URL.                                                                                                             |
| `source`              | Yes      | Remote: `{ "kind": "remote", "entryUrl": "https://..." }`. Local pack: `{ "kind": "local-pack", "packId": "my_pack", "entryFile": "index.html" }`. |
| `permissions`         | No       | `{ storage?: boolean, domains?: string[] }` (max 16 exact public hostnames).                                                                       |
| `configSchema`        | No       | Up to 24 fields rendered automatically by the host's configuration modal (`string`, `number`, `boolean`, `select`).                                |

---

## 3. Permissions & Security Boundaries

### Instance-Isolated Storage (`permissions.storage: true`)

- Routed by the host to `widget-kv:<instanceId>:<key>`. Multiple desktop instances of the same widget never collide.
- Hard limits: **512 KB** total per instance, **64 KB** per key, **100 keys** max, JSON-serializable values only.
- Automatically purged when the user removes the widget instance.
- Excluded from `omt2:` Dotfiles share codes to protect private data.

### Allowlisted Network Proxy (`permissions.domains`)

- Must list **exact public hostnames** (e.g. `["api.github.com", "hnrss.org"]`).
- Wildcards (`*`), ports, `http://`, `file://`, `chrome-extension://`, `data:`, and private/loopback ranges (`localhost`, `*.local`, `127.0.0.0/8`, `10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `169.254.0.0/16`, `::1`, `fc00::/7`) are rejected.
- Only `GET` and `HEAD` requests are permitted, with `credentials: 'omit'`, a `10s` default timeout, and a `1 MB` response size cap.
- Users see a clear permission & domain consent prompt before installing any widget with network domains or remote URLs.

---

## 4. Dual-Style Theming (`adaptive` vs `custom`)

### Adaptive Mode (`themeMode: "adaptive"`)

The host extracts 17 semantic CSS tokens from the active theme paradigm (`zen-bento`, `material-you-m3`, `terminal-mono`) and mode (`light` / `dark`), and `@ohmytab/widget-sdk` automatically writes them onto `document.documentElement` (`:root`) along with `data-paradigm` and `data-mode`:

- Surfaces: `--omt-bg`, `--omt-surface`, `--omt-surface-container`, `--omt-surface-container-high`
- Accents: `--omt-primary`, `--omt-on-primary`, `--omt-primary-container`, `--omt-on-primary-container`, `--omt-secondary-container`
- Typography & borders: `--omt-text`, `--omt-text-muted`, `--omt-border`, `--omt-danger`, `--omt-font-sans`, `--omt-font-mono`
- Geometry: `--omt-radius-card`, `--omt-radius-pill`

Include `omt-preset.css` (~1.1 KB gzip) for zero-boilerplate resets, tabular numerals (`.omt-tabular`), thin scrollbars (`.omt-scroll`), chips (`.omt-chip`), buttons (`.omt-btn`), progress bars (`.omt-progress-track` / `.omt-progress-fill`), and container queries (`container-name: omt-widget`).

### Custom Mode (`themeMode: "custom"`)

Pair `themeMode: "custom"` with `surfaceStyle: "frameless"` to own 100% of the visual design (pixel art, retro terminals, WebGL/Canvas art, floating clocks). You can still listen to `omt.onTheme((t) => ...)` to check `t.mode` (`"light" | "dark"`) for optional contrast tuning.

---

## 5. SDK API Reference (`@ohmytab/widget-sdk`)

- **ESM / npm**: `import { omt } from '@ohmytab/widget-sdk';`
- **IIFE `<script>`**: `<script src="./omt-sdk.iife.js"></script>` (exposes global `window.omt`)
- **Bundle budget**: `<= 2 KB` gzip, zero runtime dependencies.

| Method                        | Description                                                                                                                                                                                      |
| :---------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `omt.init(options?)`          | Sends `{ type: 'omt:ready', sdkVersion: 1 }` and resolves with `OmtContext` (`instanceId`, `size`, `locale`, `theme`, `config`, `lifecycle`). Falls back cleanly for standalone browser preview. |
| `omt.getContext()`            | Returns the latest `OmtContext` synchronously (or `null` before init).                                                                                                                           |
| `omt.onTheme(cb)`             | Subscribes to `omt:theme` updates (`{ paradigm, mode, tokens }`). Auto-applies `--omt-*` to `:root`. Returns an unsubscribe function.                                                            |
| `omt.onResize(cb)`            | Subscribes to `omt:resize` (`{ tileSize, width, height }`).                                                                                                                                      |
| `omt.onLifecycle(cb)`         | Subscribes to `omt:lifecycle` (`{ visible, reducedMotion }`). Always pause timers / `requestAnimationFrame` when `visible === false`.                                                            |
| `omt.onConfig(cb)`            | Subscribes to `omt:config` updates when the user edits widget settings.                                                                                                                          |
| `omt.storage.get(key)`        | Reads a JSON value from instance-isolated storage (`Promise<T \| null>`).                                                                                                                        |
| `omt.storage.set(key, value)` | Persists a JSON value (`Promise<void>`).                                                                                                                                                         |
| `omt.storage.remove(key)`     | Deletes a key (`Promise<void>`).                                                                                                                                                                 |
| `omt.storage.clear()`         | Clears all keys for this widget instance (`Promise<void>`).                                                                                                                                      |
| `omt.fetch(url, init?)`       | Proxied HTTPS `GET`/`HEAD` request returning `{ status, ok, headers, body, json() }`.                                                                                                            |

---

## 6. Local `.js` / `.zip` / Folder 3-Minute Dev Workflow

### Option A — Single-File `.js` / `.mjs` (Zero Boilerplate)

Write a single `.js` (or ES module `.mjs`) file with a static metadata header (parsed before any code executes so permissions can be reviewed upfront):

```js
// ==OhMyTabWidget==
// @id          quick-clock
// @name        Quick Clock
// @name:zh     极速时钟
// @size        2x2
// @sizes       2x1, 2x2, 4x2
// @surface     card
// @theme       adaptive
// @storage     true
// ==/OhMyTabWidget==

const app = document.getElementById('app');
app.style.cssText =
  'display:grid;place-items:center;font:700 28px var(--omt-font-mono)';
const tick = () => {
  app.textContent = new Date().toLocaleTimeString();
};
tick();
setInterval(tick, 1000);
```

Open **Widget Gallery -> Online Market -> + Local Pack -> Import `.js` / `.zip`** and select the file. `window.omt` (`onTheme`, `onResize`, `onLifecycle`, `storage`, `fetch`) is pre-injected automatically.

### Option B — Multi-File Folder or Standard `.zip`

1. Create a folder containing `manifest.json`, `index.html`, and any local assets (`omt-sdk.iife.js`, `omt-preset.css`, CSS/JS/SVG).
2. Open **Widget Gallery -> Online Market -> + Local Pack** and choose **Select Folder** (or zip the folder contents as a standard `.zip` and choose **Import `.js` / `.zip`**).
3. Validation rules enforced by the importer:
   - Total package size `<= 10 MB`.
   - `manifest.json` must pass v2 schema validation.
   - `entryFile` must exist as a safe relative HTML path (no `../`, no leading `/`, no backslashes).
   - Only allowlisted static web extensions are stored.
4. While iterating locally, edit your files and click **Reload File** / **Folder** in the store panel to refresh the OPFS package without recreating your desktop tile.

---

## 7. Starter Template 1 — Adaptive (`themeMode: "adaptive"`)

**`manifest.json`**

```json
{
  "schemaVersion": 2,
  "id": "hello-adaptive",
  "version": "1.0.0",
  "name": { "en": "Hello Adaptive", "zh": "融合风格示例" },
  "description": {
    "en": "Minimal adaptive widget following OhMyTab M3 and Zen Bento tokens.",
    "zh": "跟随 OhMyTab M3 与 Zen Bento 令牌的极简融合控件。"
  },
  "author": "Your Name",
  "category": "productivity",
  "defaultSize": "2x2",
  "supportedSizes": ["2x1", "2x2", "4x2"],
  "surfaceStyle": "card",
  "themeMode": "adaptive",
  "source": {
    "kind": "local-pack",
    "packId": "hello_adaptive",
    "entryFile": "index.html"
  },
  "permissions": { "storage": true, "domains": [] },
  "configSchema": [
    {
      "key": "heading",
      "type": "string",
      "label": { "en": "Heading", "zh": "标题" },
      "default": "Focus Counter"
    }
  ]
}
```

**`index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <link rel="stylesheet" href="./omt-preset.css" />
  </head>
  <body>
    <main class="omt-root" style="justify-content: space-between">
      <div style="display: flex; justify-content: space-between; align-items: center">
        <strong id="heading">Focus Counter</strong>
        <span class="omt-chip" id="paradigm">zen-bento</span>
      </div>
      <div class="omt-tabular" id="count" style="font-size: 32px; font-weight: 700">0</div>
      <button class="omt-btn omt-btn-primary" id="inc" type="button">+1</button>
    </main>
    <script src="./omt-sdk.iife.js"></script>
    <script>
      let count = 0;
      const elCount = document.getElementById('count');
      const elHeading = document.getElementById('heading');
      const elParadigm = document.getElementById('paradigm');

      omt.init().then(async (ctx) => {
        elHeading.textContent = String(ctx.config.heading || 'Focus Counter');
        elParadigm.textContent = ctx.theme.paradigm;
        count = (await omt.storage.get('count')) ?? 0;
        elCount.textContent = String(count);
      });
      omt.onTheme((t) => { elParadigm.textContent = t.paradigm; });
      omt.onConfig((c) => { elHeading.textContent = String(c.heading || 'Focus Counter'); });
      document.getElementById('inc').addEventListener('click', () => {
        count += 1;
        elCount.textContent = String(count);
        omt.storage.set('count', count).catch(() => {});
      });
    </script>
  </body>
</html>
```

---

## 8. Starter Template 2 — Custom Frameless (`themeMode: "custom"`)

**`manifest.json`**

```json
{
  "schemaVersion": 2,
  "id": "hello-custom-canvas",
  "version": "1.0.0",
  "name": { "en": "Pulse Ring", "zh": "脉冲光环" },
  "description": {
    "en": "Frameless custom Canvas widget with automatic lifecycle pause.",
    "zh": "无边框自定义 Canvas 控件，支持后台自动暂停动画。"
  },
  "author": "Your Name",
  "category": "creative",
  "defaultSize": "2x2",
  "supportedSizes": ["2x2", "4x2"],
  "surfaceStyle": "frameless",
  "themeMode": "custom",
  "source": {
    "kind": "local-pack",
    "packId": "hello_custom_canvas",
    "entryFile": "index.html"
  },
  "permissions": { "storage": false, "domains": [] },
  "configSchema": []
}
```

**`index.html`**

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <style>
      html, body { margin: 0; width: 100%; height: 100%; overflow: hidden; background: transparent; }
      canvas { width: 100%; height: 100%; display: block; border-radius: 24px; background: #0b1020; }
    </style>
  </head>
  <body>
    <canvas id="c"></canvas>
    <script src="./omt-sdk.iife.js"></script>
    <script>
      const canvas = document.getElementById('c');
      const ctx2d = canvas.getContext('2d');
      let visible = true;
      let reducedMotion = false;
      let t = 0;
      let raf = null;

      function draw() {
        const w = (canvas.width = canvas.clientWidth);
        const h = (canvas.height = canvas.clientHeight);
        ctx2d.clearRect(0, 0, w, h);
        const r = Math.min(w, h) * (0.28 + Math.sin(t) * 0.06);
        ctx2d.beginPath();
        ctx2d.arc(w / 2, h / 2, r, 0, Math.PI * 2);
        ctx2d.strokeStyle = '#38bdf8';
        ctx2d.lineWidth = 4;
        ctx2d.stroke();
      }

      function loop() {
        if (!visible || reducedMotion) return;
        t += 0.04;
        draw();
        raf = requestAnimationFrame(loop);
      }

      function sync() {
        if (raf) cancelAnimationFrame(raf);
        raf = null;
        draw();
        if (visible && !reducedMotion) raf = requestAnimationFrame(loop);
      }

      omt.init().then((ctx) => {
        visible = ctx.lifecycle.visible;
        reducedMotion = ctx.lifecycle.reducedMotion;
        sync();
      });
      omt.onLifecycle((lc) => {
        visible = lc.visible;
        reducedMotion = lc.reducedMotion;
        sync();
      });
      omt.onResize(() => draw());
    </script>
  </body>
</html>
```

---

## 9. Official Reference Widgets

Inspect the official reference examples in `examples/developer-sandbox/` and starter directories:

1. `examples/developer-sandbox/pixel-pomodoro/` (`custom`, `frameless`, retro CRT pixel aesthetic + `omt.storage`)
2. `examples/developer-sandbox/particle-clock/` (`custom`, `frameless`, interactive Canvas + `omt:lifecycle` pause)
3. `examples/single-file-widget/` (single-file `.js` sandbox example `quick-focus.js`)
4. `examples/blueprint-starter/` (minimal declarative YAML blueprint example `hello-quote.yaml`)

For full declarative blueprints, browse `registry/blueprints/`.
