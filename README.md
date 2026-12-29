<div align="center">

<img src="./public/icon/128.png" alt="OhMyTab Logo" width="92" height="92" />

# OhMyTab

### Ready from tab one. Built to be yours.

**生来顺手，生而由你。**

Open-source, privacy-first New Tab for Chrome & Edge — ultra-lightweight, endlessly customizable.<br />
开源、零追踪、极致轻量的 Chrome & Edge 新标签页。

<p>
  <a href="./README.md"><strong>English</strong></a>
  &nbsp;·&nbsp;
  <a href="./README.zh-CN.md">简体中文</a>
</p>

<p>
  <a href="./package.json"><img src="https://img.shields.io/badge/v1.1.0-111113?style=for-the-badge" alt="Version 1.1.0" /></a>
  <a href="https://chromewebstore.google.com/detail/ohmytab/miikiiikflnppfcmegijpijmkefaogfe"><img src="https://img.shields.io/badge/Chrome_Web_Store-Install-4285F4?style=for-the-badge&logo=googlechrome&logoColor=white" alt="Install on Chrome Web Store" /></a>
  <a href="https://microsoftedge.microsoft.com/addons/detail/ohmytab/loificcpdpeijdiobkndeajbemeegkka"><img src="https://img.shields.io/badge/Edge_Add--ons-Install-0078D7?style=for-the-badge&logo=data%3Aimage%2Fsvg%2Bxml%3Bbase64%2CPHN2ZyB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZmlsbD0iI2ZmZiIgZD0iTTEzLjgxNyAyMS44MzVxLS4xNi4wMDUtLjMxNy4wMDVjLTEuMDczIDAtMi4zNzQtLjYyLTMuNDItMS43NThBNi43NSA2Ljc1IDAgMCAxIDguMyAxNS41YzAtMS40MTguNTE4LTIuNTY1IDEuMjAxLTMuNDA2QzkuNTU4IDE0LjU4IDExLjg2IDE3LjcgMTYuNSAxNy43YzEuNjc4IDAgMi43MTctLjQ1MiAzLjI4LS42OTdjLjIwOC0uMDkuMzUtLjE1My40MzYtLjE1M2MuMTg0IDAgLjI4NC4xLjI4NC4zYzAgLjE4Ny0uMTAxLjMyMS0uNDI2Ljc1MmwtLjA3My4wOThhMTAgMTAgMCAwIDEtNi4xODQgMy44MzVtLTMuMTE1LjA4MUM1Ljc5MiAyMS4yOCAyIDE3LjA4NCAyIDEyYzAtMS4yOC43NC0yLjMyOSAxLjg5Ny0zLjA4QzUuMDU4IDguMTY0IDYuNTg3IDcuNzUgOCA3Ljc1YzIuMjc2IDAgMy42MzUuNzY1IDQuNDI4IDEuNjQ3cS4wNzUuMDg0LjE0NC4xNjlBMi41IDIuNSAwIDAgMCAxMiA5LjVoLS4wMDRhMi41IDIuNSAwIDAgMC0xLjIuMzA5YTUgNSAwIDAgMC0uMjM2LjExN2E2IDYgMCAwIDAtMS41MSAxLjE2OEE2LjM1IDYuMzUgMCAwIDAgNy4zIDE1LjVjMCAyLjEzNy44NTUgMy45NjUgMi4wNDQgNS4yNThjLjQxNC40NS44NzQuODQxIDEuMzU4IDEuMTU5bTMuMTUtOC4zMmMuMjY2LS4yOC42NDgtLjY4NC42NDgtMS41OTZjMC0uODYtLjMzOC0yLjE3MS0xLjMyOC0zLjI3MkMxMi4xNjUgNy42MSAxMC41MjQgNi43NSA4IDYuNzVjLTEuNTg3IDAtMy4zMDguNDYtNC42NDcgMS4zM3EtLjQyMi4yNzQtLjc5LjYwNUExMCAxMCAwIDAgMSAxMiAyYzUuNTIzIDAgMTAgNCAxMCA4LjVjMCAyLjgtMi4yIDQuODUtNSA0Ljg1Yy0yIDAtMy40LS42NS0zLjQtMS4zNWMwLS4xNC4xMS0uMjU0LjI1Mi0uNDA0Ii8%2BPC9zdmc%2B" alt="Install on Microsoft Edge Add-ons" /></a>
  <a href="./LICENSE"><img src="https://img.shields.io/badge/GPL--3.0-111113?style=for-the-badge" alt="License GPL-3.0" /></a>
  <img src="https://img.shields.io/badge/Chrome_%26_Edge-MV3-111113?style=for-the-badge" alt="Chrome and Edge MV3" />
  <img src="https://img.shields.io/badge/Cold_Start-%3C16ms_Zero--FOUC-2563eb?style=for-the-badge" alt="Cold Start under 16ms" />
  <img src="https://img.shields.io/badge/Telemetry-Zero-059669?style=for-the-badge" alt="Zero Telemetry" />
</p>

[Why OhMyTab](#why-ohmytab) · [Themes & Style Studio](#three-design-paradigms--3-layer-style-studio) · [Wallpapers](#wallpaper-engine-30-built-for-motion--stillness) · [Workspace & Widgets](#bento-workspace-declarative-widgets--open-sandbox) · [Guarantees](#hard-engineering-guarantees) · [Quick Start](#quick-start)

</div>

---

## Why OhMyTab?

You open a new tab **50+ times a day**. Yet almost every New Tab extension forces an ugly choice:

- **Bloated commercial portals** — sluggish startup, intrusive ads, cloud lock-in, and opaque trackers.
- **Sterile minimalism** — fast, yes, but rigid, soulless, and boring by day three.

**OhMyTab refuses that trade-off.**

> **1. Effortless out of the box.** Instant `< 16ms` first paint, restrained defaults, and keyboard-first flow from tab one.<br />
> **2. Endlessly customizable.** Full design-system paradigms, a 3-layer visual Style Editor, native `.pkg` WebGL2 wallpapers, declarative YAML widgets, and portable Dotfiles JSON.<br />
> **3. Built to make you _want_ to customize.** Every theme, surface, and interaction is crafted so tweaking your tab feels like tuning an instrument — never fighting a settings maze.

---

## Three Design Paradigms & 3-Layer Style Studio

Most extensions call a hex color picker a "theme." OhMyTab ships **complete, self-consistent design paradigms** driven by semantic `--omt-*` tokens and verified across **36 (`paradigm × mode × seed`) WCAG AA contrast combinations**.

| Paradigm                           | Palette DNA                                                                                                                                       | Philosophy & Craft                                                                                                                                                                                                                                                                                                                                    |
| :--------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Zen Bento** _(Default)_          | ![#f4f4f0](https://img.shields.io/badge/Mineral-f4f4f0?style=flat-square) ![#18181b](https://img.shields.io/badge/Ink-18181b?style=flat-square)   | **Calm architectural restraint.** Crisp `1px` edge highlights, `16px` balanced radii, `tabular-nums`, and serene contrast across Light & Dark modes.                                                                                                                                                                                                  |
| **Material You (M3)** _(Flagship)_ | ![#6750a4](https://img.shields.io/badge/HCT-6750a4?style=flat-square) ![#eaddff](https://img.shields.io/badge/Tonal-eaddff?style=flat-square)     | **Authentic Google Material Design 3.** Powered by `@material/material-color-utilities` (HCT color space) — full tonal surface hierarchy (`Lowest` → `Highest`), `28px` organic containers, full-pill OmniBar, `8% / 12%` M3 state layers, `Emphasized Decelerate` motion, and live seed extraction directly from your wallpaper (`QuantizerCelebi`). |
| **Terminal Mono**                  | ![#09090b](https://img.shields.io/badge/Void-09090b?style=flat-square) ![#22c55e](https://img.shields.io/badge/Phosphor-22c55e?style=flat-square) | **Razor-sharp developer grid.** Tight `4px` corners, monospace rhythm, high-contrast signals, zero visual fluff.                                                                                                                                                                                                                                      |

### Progressive 3-Layer Visual Customization

Go as deep as you want without leaving the page — all safely reversible with one-click **Safe Style Mode**:

- **L1 · Style Lab** — One-click style recipes and visual sliders for surface glass, radii, opacity, and semantic `--omt-*` tokens.
- **L2 · Click-to-Style Inspector** — Powered by the `data-omt-part` contract: click any element on the canvas to tweak its live tokens, layout, or slot content on the spot.
- **L3 · Pro CSS Studio** — Full custom CSS editor with token/selector autocomplete, declaration hints, and live preview.

---

## Wallpaper Engine 3.0: Built for Motion & Stillness

Seven distinct backdrop engines backed by local L3 IndexedDB / OPFS storage — because your new tab should feel alive without burning your CPU.

- **Native `.pkg` 2D Scene WebGL2 Renderer** — Stream-unpacks Wallpaper Engine `PKGV` archives straight into OPFS, decodes `TEXV/TEXI/TEXB/TEXS` textures (PNG/WebP/MP4, S3TC DXT/BC7, sprite sheets), and renders orthographic layers, 12 GLSL effects, 2D particle emitters, pointer parallax, and BGM FFT audio reactivity — pausing to **0% GPU** when the tab is hidden.
- **Local Web & Video Dynamic Packs** — Import HTML/WebGL/video wallpaper packs into a strict null-origin MV3 sandbox (`pack-sandbox.html`), with live `project.json` property sliders/toggles and audio spectrum bridging.
- **Light / Dark Mode Scene Linking & Showcase Mode** — Bind separate wallpaper scenes to Light and Dark modes (with optional M3 seed sync on system switch), and enter **Showcase Mode** (hold `Space`, double-click blank canvas, hotkey, or idle) to enjoy pure uninterrupted artwork.
- **Generative Live Canvas & Online Galleries** — 7 DPR-aware procedural canvases (`aurora`, `starfield`, `rain`, `waves`, `constellation`, `mesh-flow`, `matrix`), online providers (Daily Bing, Unsplash, Wallhaven, NASA / Wikimedia, Pexels, custom HTTPS URLs) with automatic rotation (`off` / `tab` / `hourly` / `daily`), plus offline 4K media with blur and dimming.

---

## Bento Workspace, Declarative Widgets & Open Sandbox

- **Fluid Bento Grid & Customizable Dock** — Pointer + FLIP drag-and-drop, multi-size responsive tiles (`2x1`, `2x2`, `4x2`, `4x3`) powered by dual-axis `@container omt-widget` queries, customizable floating dock, customizable global shortcuts, and instant **Zen Focus Mode** (`Alt+Z`).
- **OmniBar 2.0** — Switch search engines on the fly, search local QuickLinks instantly, trigger `>` commands, or evaluate math inline with a CSP-safe `=` calculator.
- **Embedded Declarative Widget Engine (9 Core Offline Blueprints)** — Clock, QuickLinks, Daily Todo, Scratchpad, Pomodoro, Countdowns, Year Progress, Habit Heatmap, and Optional Bookmarks Explorer — all powered by a zero-`eval` declarative runtime supporting 7 data pipelines (`static`, `http-json`, `rss-atom`, `ical`, `local-kv`, `browser`, `system`) and a built-in YAML/JSON blueprint editor.
- **4+1 Ecosystem Adapters & Registry v3** — Import existing widgets from **Glance**, **Homepage**, **Adaptive Cards**, **RSS/OPML**, or custom YAML blueprints, and browse the zero-backend static marketplace with offline fallback.
- **Null-Origin MV3 Sandbox & 4-Tier Developer Options** — Third-party `.omtw` / `.js` widgets run in `widget-sandbox.html` over a Valibot-validated `omt:*` RPC bridge with strict per-widget storage/domain consent and [`@ohmytab/widget-sdk`](./docs/WIDGET-SDK.md). Power users can unlock 4-tier Developer Options (`disabled` / `strict-local` / `allowlisted` / `experimental`) with a global Kill Switch.
- **Hackable Dotfiles & Lazy Bilingual i18n** — Domain-sliced JSON export/import, sanitized `omt2:` Base64URL share codes, workspace presets, and **English / 简体中文** split into 8 lazy-loaded namespaces.

---

## Architecture at a Glance

```mermaid
flowchart LR
    Boot["public/boot.js<br/>Sync L1 &lt; 16ms"] --> App["NewTabApp<br/>React 19 + Tailwind v4"]
    App --> Store["Zustand Slices + Valibot<br/>L2 Dotfiles"]
    App --> Theme["Theme Engine + Style Studio<br/>Zen · M3 HCT · Mono · L1/L2/L3"]
    App --> Wall["Wallpaper Engine 3.0<br/>7 Sources + L3 IDB/OPFS"]
    Wall -.-> Pack["pack-sandbox.html<br/>&amp; WebGL2 .pkg Scene"]
    App --> Grid["Bento Grid + OmniBar 2.0"]
    Grid --> Decl["Declarative Engine<br/>9 Blueprints + 4+1 Adapters"]
    Grid -.-> Sandbox["widget-sandbox.html<br/>omt:* RPC + SDK"]
```

---

## Hard Engineering Guarantees

We don't put "fast and private" in marketing copy and hope for the best. Every commit is gated by `pnpm gate`:

| Principle                  | Enforced Invariant                                                                                                                                                                             |
| :------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Zero-FOUC Cold Start**   | Synchronous `public/boot.js` (`<= 1.5 KB` raw) paints accurate tokens on frame 1 (`< 16ms`) before React mounts                                                                                |
| **Ruthless Bundle Budget** | Cold-start preload `<= 125 KB` gzip · Entry JS `<= 32 KB` gzip · Single chunk `<= 80 KB` gzip · Total code `<= 428 KB` gzip · Total bundle `<= 442 KB` gzip (with build-time Phosphor pruning) |
| **Strict Lazy Isolation**  | M3 color engine, `.pkg` WebGL2 renderer, Style Editor, YAML editor, wallpaper gallery, debug inspector & sandbox hosts are **forbidden** from cold preloads                                    |
| **Minimal Permissions**    | Default manifest contains **only** `storage` & `unlimitedStorage`; `bookmarks`, `topSites`, `favicon` stay strictly opt-in                                                                     |
| **Zero-Slop Automated QA** | 36-combo WCAG AA contrast matrix + static design hygiene (`<= 400` lines/component, zero hardcoded hex) + 5-check i18n audit + Playwright zero-overlap & Axe                                   |

### Performance Update: _Swift & Still_ (`c707295` → `3d94fca`)

Our 4-commit themed update series (**Swift & Still** — `4fd61e3` → `3d94fca`) cut cold-start preloads, tightened enforced bundle budgets, eliminated runtime frame/timer waste, and restored the full Playwright visual & accessibility gate — all while shipping AI feedback diagnostics in the same window:

| Metric                                        |      Before (`c707295`) |                  After (`3d94fca`) | Change                     |
| :-------------------------------------------- | ----------------------: | ---------------------------------: | :------------------------- |
| Cold-start JS modules (`newtab.html`)         |          `12` JS assets |          **`7` JS assets** (9 tot) | `-5` (`-41.7%`)            |
| Cold-start total preload (`boot`+JS+CSS)      |          `128.14 KB` gz | **`113.16 KB` gz** (`<= 125` gate) | `-14.98 KB` (`-11.7%`)     |
| Cold-start CSS (`newtab-*.css`)               | `61.91 KB` / `11.80` gz |        **`51.38 KB` / `10.18` gz** | `-10.53 KB` raw            |
| `DeclarativeWidgetHost` chunk                 | `58.51 KB` / `17.21` gz |         **`32.94 KB` / `9.92` gz** | `-43.7%` raw / `-42.4%` gz |
| Total JS chunks / Phosphor `.es` micro-chunks |            `144` / `42` |   **`112` / `0`** (core+secondary) | `-32` chunks / `-42` split |
| Total code (JS/CSS/HTML, Chrome Full)         |  `434.60 KB` / `435` gz | **`418.46 KB` / `428` gz** (tight) | `-16.14 KB` (`9.54` head)  |
| Total package (Chrome Full)                   |  `448.88 KB` / `450` gz | **`432.74 KB` / `442` gz** (tight) | `-16.14 KB` (`9.26` head)  |
| `mesh-flow` `getComputedStyle` / frame        |                 `3` / f |                        **`0` / f** | `-100%`                    |
| Hidden-tab clock timer wakes                  |            `1s` / `15s` |                      **`0` / min** | Paused when hidden         |
| Automated suites (Vitest / Playwright)        |      `43` / `255` · E2E |    **`45` / `270` · `37/37` pass** | Full visual + perf green   |

<sub>Also landed in _Swift & Still_: single-write L1 theme deduplication, bounded 64-entry LRU cache + scoped `in-flight` request deduplication + memory-cached `local-kv` in `data-pipeline.ts`, cached FLIP `DOMRect` hit-testing with `React.memo` tile isolation, and `e2e/perf-budget.spec.ts` cold-start & drag long-task assertions.</sub>

### Self-Audit & Hardening Snapshot (`5e62278` → `9bf6de6`)

We regularly put OhMyTab through reproducible self-audits (`pnpm gate`, `pnpm audit:knip`, `pnpm audit:slop`, and Vitest v8 coverage) rather than letting technical debt pile up quietly. Here is the latest Before / After snapshot after our security and code-health pass (4 commits: `4f7bda8` → `9bf6de6`):

```mermaid
xychart-beta
    title "Core Security & Parser Branch Coverage (%) — Before vs After"
    x-axis ["host-bridge", "protocol", "desktop-slice", "yaml-codec", "tex-decoder", "lz4", "contrast", "pack-importer"]
    y-axis "Branch Coverage (%)" 0 --> 100
    bar [27.08, 42.85, 41.79, 47.44, 47.65, 50.00, 48.21, 50.61]
    line [95.83, 95.23, 87.56, 92.33, 81.27, 85.71, 96.42, 73.15]
```

<sub>Chart legend: **Bars** = Before (`5e62278`) · **Line** = After (`9bf6de6`). All numbers are reproduced directly from Vitest v8 coverage.</sub>

| Area                       | Metric                                               |  Before (`5e62278`) |        After (`9bf6de6`) | Change                    |
| :------------------------- | :--------------------------------------------------- | ------------------: | -----------------------: | :------------------------ |
| **Gate & Tests**           | `pnpm gate` (all 9 gates)                            |                   — |             **PASS (0)** | `429.28 KB / 435 KB` gzip |
|                            | Vitest test suites / tests                           |        `43` / `223` |         **`43` / `255`** | `+32` tests (100% pass)   |
|                            | Overall coverage (Lines / Branches)                  | `58.71%` / `46.73%` |  **`65.36%` / `52.20%`** | `+6.65%` / `+5.47%`       |
| **Core Security Coverage** | `host-bridge.ts` (Lines / Branches)                  | `37.28%` / `27.08%` | **`100.00%` / `95.83%`** | `+62.72%` / `+68.75%`     |
|                            | `protocol.ts` (Lines / Branches)                     | `68.75%` / `42.85%` | **`100.00%` / `95.23%`** | `+31.25%` / `+52.38%`     |
|                            | `css-sanitizer.ts` (Lines / Branches)                | `85.22%` / `79.71%` |  **`90.61%` / `81.16%`** | `+5.39%` / `+1.45%`       |
|                            | `pack-importer.ts` (Lines / Branches)                | `58.33%` / `50.61%` |  **`79.03%` / `73.15%`** | `+20.70%` / `+22.54%`     |
|                            | `safe-fetch.ts` (Lines / Branches)                   | `91.70%` / `83.46%` |  **`93.17%` / `84.27%`** | `+1.47%` / `+0.81%`       |
| **Static Hygiene & Slop**  | `as any` / `@ts-ignore` / security redlines          |                 `0` |                  **`0`** | Clean baseline preserved  |
|                            | `as unknown as` type escapes                         |                `14` |                  **`0`** | `-100%`                   |
|                            | High weak-assertion test files                       |                 `2` |                  **`0`** | `-100%`                   |
|                            | Automated doc/naming drift flags                     |                 `1` |                  **`0`** | `-100%`                   |
| **Dead Code (`knip`)**     | Unused files / duplicate exports / unlisted binaries |    `1` / `11` / `1` |      **`0` / `0` / `0`** | All cleared               |
|                            | Unused exports / files with issues                   |        `189` / `82` |         **`122` / `57`** | `-67` exports (`-35.4%`)  |
|                            | Unused runtime dependencies                          |                 `0` |                  **`0`** | Zero bloat                |

<sub>Still tracked honestly as follow-up: `3` verified-benign `biome-ignore` suppressions (WebGL2 `gl.useProgram` & FLIP trigger), `1` Knip devDep false positive (`lefthook` invoked via YAML), `122` exported schema/public-surface symbols, and `22` logic modules over 400 lines slated for gradual decomposition.</sub>

<details>
<summary><strong>What OhMyTab Refuses to Ship</strong></summary>

- **No telemetry, analytics, or crash beacons** — your browsing habits stay on your machine.
- **No intrusive ads or hidden link hijacking** — if optional search referral support is introduced to sustain open-source development, it will always remain transparent and 100% toggleable off.
- **No forced accounts or cloud lock-in** — your config is plain, portable Dotfiles JSON.
- **No runtime CSS-in-JS bloat** — pure Tailwind CSS v4 utilities bound to `--omt-*` custom properties.

</details>

---

## Quick Start

### Install from Official Stores

| Browser    | Edition | Extension ID                       | Store Link                                                                                                           |
| :--------- | :------ | :--------------------------------- | :------------------------------------------------------------------------------------------------------------------- |
| **Chrome** | Full    | `miikiiikflnppfcmegijpijmkefaogfe` | [Chrome Web Store](https://chromewebstore.google.com/detail/ohmytab/miikiiikflnppfcmegijpijmkefaogfe)                |
| **Edge**   | Full    | `loificcpdpeijdiobkndeajbemeegkka` | [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/ohmytab/loificcpdpeijdiobkndeajbemeegkka) |

> Requires **Node.js `>= 20.0.0`** and **`pnpm`** for local development.

```bash
# 1. Install dependencies
pnpm install

# 2. Launch dev server (Chrome / Edge)
pnpm dev        # Chrome
pnpm dev:edge   # Microsoft Edge

# 3. Build production MV3 extension
pnpm build

# 4. Run the full quality gate (lint, typecheck, hygiene, i18n, wiki, registry, tests, build, budget)
pnpm gate
```

### Load Unpacked in Chrome or Microsoft Edge

1. Run `pnpm build` (or `pnpm build:edge`).
2. Open `chrome://extensions` or `edge://extensions`.
3. Enable **Developer mode**, click **Load unpacked**, and select `.output/chrome-mv3` (or `.output/edge-mv3`).

---

## Tech Stack & Docs

**Stack**: [WXT](https://wxt.dev/) (MV3) · React 19 · TypeScript (Strict) · Zustand · Tailwind CSS v4 · `@material/material-color-utilities` · Valibot · `@phosphor-icons/react` · Biome · Vitest · Playwright

- **[Documentation Hub](./docs/README.md)** — User guides, wallpaper & CSS handbooks, declarative widget docs ([简体中文](./docs/zh/README.md))
- **[Contributing Guide](./CONTRIBUTING.md)** — Pick your tier (`L0` web edits → `L1` widgets → `L2` UI/fixes → `L3` core)
- **[LLM Repo Wiki](./docs/wiki/INDEX.md)** — Subsystem architecture, runtime contracts, and auto-generated code maps
- **[Widget SDK Guide](./docs/WIDGET-SDK.md)** — Build and package sandboxed widgets
- **[Engineering Constitution](./AGENTS.md)** — Performance guardrails, design rules, and quality gates
- **[Prompt Specifications](./prompts/README.md)** — Versioned architecture and workflow blueprints

---

<div align="center">

Released under the **[GNU General Public License v3.0](./LICENSE)**.

**OhMyTab** — _Ready from tab one. Built to be yours._

</div>
