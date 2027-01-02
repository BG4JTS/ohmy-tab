<div align="center">

<img src="./public/icon/128.png" alt="OhMyTab" width="72" height="72" />

# OhMyTab

**Open-source Chromium New Tab extension with a `<16ms` zero-FOUC boot, a pure-TS Wallpaper Engine (`.pkg`) WebGL2 decoder, and two default permissions.**

<sub>Chrome &amp; Edge (Manifest V3) · Zero telemetry · GPL-3.0-or-later</sub>

<p>
  <a href="https://chromewebstore.google.com/detail/ohmytab/miikiiikflnppfcmegijpijmkefaogfe"><strong>Install on Chrome</strong></a>
  &nbsp;·&nbsp;
  <a href="https://microsoftedge.microsoft.com/addons/detail/ohmytab/loificcpdpeijdiobkndeajbemeegkka">Edge Add-ons (in review)</a>
  &nbsp;·&nbsp;
  <a href="https://docs.bg4jts.cn/ohmytab">Docs</a>
  &nbsp;·&nbsp;
  <a href="./README.zh-CN.md">简体中文</a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/readme/capture-m3-dark.png" />
  <source media="(prefers-color-scheme: light)" srcset="./docs/assets/readme/capture-m3-light.png" />
  <img src="./docs/assets/readme/capture-m3-light.png" alt="OhMyTab Material You M3 live capture" width="100%" />
</picture>

</div>

---

## Why I built this

Most browser New Tab extensions fall into one of two buckets: heavy commercial portals packed with trackers, or minimalist blank pages that give you nothing to customize. I wanted something that boots fast enough to never flash white, asks for almost no browser permissions, and still lets me tinker with real themes, live wallpapers, and plain-text widgets.

## What's technically interesting

- **Zero-FOUC cold start (`<16ms`)** — A 38-line synchronous script ([`public/boot.js`](./public/boot.js)) reads a cached `localStorage` snapshot (`omt:l1:theme-snapshot`) in `<head>` before CSS or React mounts, so frame 1 already renders the right `--omt-*` tokens, paradigm, and light/dark mode. A custom Vite plugin in [`wxt.config.ts`](./wxt.config.ts) statically scans `@phosphor-icons/react` usage to strip unused SVG weights and split secondary icons out of preload (`113.16 KB` gz total cold preload, budget `<= 125 KB`).
- **Native Wallpaper Engine `.pkg` WebGL2 renderer** — In [`src/wallpapers/pkg/`](./src/wallpapers/pkg/), OhMyTab stream-unpacks `PKGV` archives into OPFS, decompresses LZ4 chunks, decodes `TEXV/TEXI/TEXB/TEXS` textures (PNG/WebP/MP4, S3TC DXT/BC7, sprite sheets), and renders orthographic layers with 12 GLSL effects, 2D particles, parallax, and audio-reactive FFT. When the tab is hidden, the render loop pauses to **0% GPU**. Local Web/video packs run in an isolated null-origin sandbox (`pack-sandbox.html`).
- **Minimal permissions & null-origin sandboxes** — `manifest.permissions` contains **only** `["storage", "unlimitedStorage"]`. `bookmarks`, `topSites`, and `favicon` stay in `optional_permissions` until you enable a widget that needs them. Third-party `.omtw`/`.js` widgets run inside `widget-sandbox.html` over a Valibot-validated `omt:*` RPC bridge (`@ohmytab/widget-sdk`) with 4-tier Developer Options and a global Kill Switch. Outbound fetches enforce per-hop redirect validation (`redirect: 'manual'`), Zip Slip guards, and LZ4/TEX bounds checks.
- **Zero-`eval` declarative widgets & ecosystem import** — Built-in tiles (Clock, Quick Links, Tasks, Scratchpad, Pomodoro, Countdowns, Year Progress, Habit Heatmap, optional Bookmarks) run on a safe expression engine with 7 pipelines (`static`, `http-json`, `rss-atom`, `ical`, `local-kv`, `browser`, `system`) and a YAML editor. Importers convert configs from **Glance**, **Homepage**, **Adaptive Cards**, and **RSS/OPML**.
- **Plain-text Dotfiles & 3 design paradigms** — Everything exports to domain-sliced JSON or `omt2:` Base64URL share codes. All themes are token-driven (`--omt-*`), checked against a 36-combo (`paradigm × mode × seed`) WCAG AA contrast test matrix, and include a reversible **Safe Style Mode**.

---

## Three Design Paradigms

Same layout, three distinct token systems — geometry, elevation, blur, typography, and motion easing all change together.

<table>
  <tr>
    <td width="33.3%" align="center">
      <img src="./docs/assets/readme/capture-zen-dark.png" alt="Zen Bento dark" width="100%" />
      <br />
      <strong>Zen Bento</strong> <sub>(default)</sub><br />
      <sub>Mineral neutrals · 16px radii · 1px edge</sub>
    </td>
    <td width="33.3%" align="center">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/readme/capture-m3-dark.png" />
        <source media="(prefers-color-scheme: light)" srcset="./docs/assets/readme/capture-m3-light.png" />
        <img src="./docs/assets/readme/capture-m3-light.png" alt="Material You M3" width="100%" />
      </picture>
      <br />
      <strong>Material You (M3)</strong><br />
      <sub>HCT tonal surfaces · 28px · wallpaper seed</sub>
    </td>
    <td width="33.3%" align="center">
      <img src="./docs/assets/readme/capture-terminal-dark.png" alt="Terminal Mono dark" width="100%" />
      <br />
      <strong>Terminal Mono</strong><br />
      <sub>4px sharp corners · monospace grid</sub>
    </td>
  </tr>
</table>

Other included features: live procedural canvases (`aurora`, `starfield`, `rain`, `waves`, `constellation`, `mesh-flow`, `matrix`), online wallpaper providers (Bing, Unsplash, Wallhaven, NASA/Wikimedia, Pexels, custom HTTPS URLs), Light/Dark wallpaper linking, Showcase Mode (hold `Space` or double-click blank canvas), Zen Focus Mode (`Alt+Shift+Z`), OmniBar (`Ctrl+K`, `=` calculator, `>` commands), click-to-style inspector (`data-omt-part`), custom CSS editor, and lazy-loaded EN/ZH i18n.

---

## Measured Numbers

Tracked in CI (`pnpm gate`, `pnpm audit:budget`, `pnpm test:run`, `pnpm gate:visual`):

| Metric                                    |                                                Value | Budget / Note                                          |
| :---------------------------------------- | ---------------------------------------------------: | :----------------------------------------------------- |
| `public/boot.js` (raw)                    |                                          `<= 1.5 KB` | Runs synchronously before CSS/React                    |
| Cold-start JS preload (gzip)              |                            `113.16 KB` (`7` modules) | Budget `<= 125 KB` (down from `128.14 KB` / `12` mods) |
| Cold-start CSS (gzip)                     |                                           `10.18 KB` | Tailwind v4 bound to `--omt-*` tokens                  |
| Total package size (Chrome Full, gzip)    |                                          `432.74 KB` | Budget `<= 444 KB`                                     |
| Default manifest permissions              |                                                  `2` | `storage`, `unlimitedStorage` only                     |
| Hidden-tab clock wakes                    |                                            `0 / min` | Render & timers pause when hidden                      |
| Automated tests                           | `45` Vitest files / `270` tests · `37/37` Playwright | Includes 36-combo WCAG AA contrast matrix              |
| `as any` / `as unknown as` / unused files |                                          `0 / 0 / 0` | Enforced via Biome, `tsc`, Knip                        |

---

## Known Limitations

- **`.pkg` WebGL2 parity**: Not every Wallpaper Engine shader, script, or 3D scene feature is implemented. Complex 3D scenes won't load; 2D scenes with supported GLSL effects and particles work best.
- **Desktop Chromium only**: Built for Chrome and Edge (MV3). No Firefox build yet, and not designed for mobile browsers.
- **Small widget catalog**: Ships with 9 offline core blueprints and ~11 static registry blueprints today. If you want something specific, PRs and YAML blueprints are welcome.
- **Zero cloud sync**: By design there is no backend or account system. Syncing across machines currently means exporting Dotfiles JSON or an `omt2:` share code.
- **Edge Add-ons review**: The Chrome Web Store listing is live; the Edge Add-ons listing is currently under review.

---

## Quick Start

```bash
pnpm install        # Node >= 20
pnpm dev            # Chrome dev server (Edge: pnpm dev:edge)
pnpm build          # MV3 production build → .output/chrome-mv3
pnpm gate           # Lint, typecheck, hygiene, i18n, wiki, registry, tests, build, budget
```

To load unpacked: run `pnpm build`, open `chrome://extensions` (or `edge://extensions`), enable **Developer mode**, click **Load unpacked**, and select `.output/chrome-mv3` (or `.output/edge-mv3`).

| Browser    | Extension ID                       | Link                                                                                                                      |
| :--------- | :--------------------------------- | :------------------------------------------------------------------------------------------------------------------------ |
| **Chrome** | `miikiiikflnppfcmegijpijmkefaogfe` | [Chrome Web Store](https://chromewebstore.google.com/detail/ohmytab/miikiiikflnppfcmegijpijmkefaogfe)                     |
| **Edge**   | `loificcpdpeijdiobkndeajbemeegkka` | [Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/ohmytab/loificcpdpeijdiobkndeajbemeegkka) (under review) |

---

## Stack & Docs

**Stack**: WXT (MV3) · React 19 · TypeScript (strict) · Zustand · Tailwind CSS v4 · `@material/material-color-utilities` · Valibot · `@phosphor-icons/react` · Biome · Vitest · Playwright

- **[简体中文 README](./README.zh-CN.md)** · **[Online Docs](https://docs.bg4jts.cn/ohmytab)** · **[Plain Text Overview](./docs/user/README-plain.md)**
- **[Architecture Wiki](./docs/wiki/INDEX.md)** · **[Widget SDK](./docs/WIDGET-SDK.md)** · **[Contributing](./CONTRIBUTING.md)** · **[Engineering Rules](./AGENTS.md)** · **[License (GPL-3.0)](./LICENSE)**
