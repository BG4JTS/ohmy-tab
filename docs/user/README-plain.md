<div align="center">

<img src="../../public/icon/128.png" alt="OhMyTab Logo" width="84" height="84" />

# OhMyTab (Plain Text)

### Ready from tab one. Built to be yours.

**生来顺手，生而由你。**

Open-source, privacy-first New Tab for Chrome & Edge — ultra-lightweight, endlessly customizable.

<p>
  <a href="../../README.md"><strong>Switch to M3 Visual README</strong></a>
  &nbsp;·&nbsp;
  <a href="../../README.zh-CN.md">简体中文</a>
  &nbsp;·&nbsp;
  <a href="https://docs.bg4jts.cn/ohmytab">Online Docs (docs.bg4jts.cn/ohmytab)</a>
</p>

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

OhMyTab ships **complete, self-consistent design paradigms** driven by semantic `--omt-*` tokens and verified across **36 (`paradigm × mode × seed`) WCAG AA contrast combinations**:

- **Zen Bento (Default)**: Calm architectural restraint — crisp `1px` edge highlights, `16px` balanced radii, `tabular-nums`, and serene Light/Dark contrast.
- **Material You (M3) (Flagship)**: Authentic Google Material Design 3 powered by `@material/material-color-utilities` (HCT color space) — full tonal surface hierarchy (`Lowest` → `Highest`), `28px` organic containers, full-pill OmniBar, `8% / 12%` M3 state layers, `Emphasized Decelerate` motion, and live wallpaper seed extraction (`QuantizerCelebi`).
- **Terminal Mono**: Razor-sharp developer grid — tight `4px` corners, monospace rhythm, high-contrast signals, zero visual fluff.

### Progressive 3-Layer Visual Customization

All safely reversible with one-click **Safe Style Mode**:

- **L1 · Style Lab** — One-click style recipes and visual sliders for surface glass, radii, opacity, and semantic `--omt-*` tokens.
- **L2 · Click-to-Style Inspector** — Powered by the `data-omt-part` contract: click any element on the canvas to tweak its live tokens, layout, or slot content on the spot.
- **L3 · Pro CSS Studio** — Full custom CSS editor with token/selector autocomplete, declaration hints, and live preview.

---

## Wallpaper Engine 3.0: Built for Motion & Stillness

Seven distinct backdrop engines backed by local L3 IndexedDB / OPFS storage:

- **Native `.pkg` 2D Scene WebGL2 Renderer** — Stream-unpacks Wallpaper Engine `PKGV` archives into OPFS, decodes `TEXV/TEXI/TEXB/TEXS` textures (PNG/WebP/MP4, S3TC DXT/BC7, sprite sheets), renders orthographic layers, 12 GLSL effects, 2D particle emitters, pointer parallax, and BGM FFT audio reactivity — pausing to **0% GPU** when hidden.
- **Local Web & Video Dynamic Packs** — Runs HTML/WebGL/video packs inside a strict null-origin MV3 sandbox (`pack-sandbox.html`) with live `project.json` property sliders/toggles.
- **Light / Dark Scene Linking & Showcase Mode** — Bind independent scenes to Light & Dark modes (with optional M3 seed sync), and hold `Space`, double-click blank canvas, or idle to enter pure Showcase Mode.
- **Generative Live Canvas & Online Galleries** — 7 DPR-aware procedural canvases (`aurora / starfield / rain / waves / constellation / mesh-flow / matrix`), Daily Bing, Unsplash, Wallhaven, NASA/Wikimedia, Pexels, custom HTTPS URLs with auto-rotation, plus offline 4K media.

---

## Bento Workspace, Declarative Widgets & Open Sandbox

- **Fluid Bento Grid & Customizable Dock** — Pointer + FLIP drag-and-drop, dual-axis `@container omt-widget` tiles (`2x1 / 2x2 / 4x2 / 4x3`), customizable floating dock, global shortcuts, and instant **Zen Focus Mode (`Alt+Z`)**.
- **OmniBar 2.0** — Switch search engines on the fly, search QuickLinks, trigger `>` commands, or evaluate math inline with a CSP-safe `=` calculator.
- **Embedded Declarative Widget Engine (9 Core Offline Blueprints)** — Clock, QuickLinks, Daily Todo, Scratchpad, Pomodoro, Countdowns, Year Progress, Habit Heatmap, and Optional Bookmarks — zero-`eval` runtime with 7 data pipelines (`static / http-json / rss-atom / ical / local-kv / browser / system`) and built-in YAML/JSON editor.
- **4+1 Ecosystem Adapters & Registry v3** — Import from **Glance**, **Homepage**, **Adaptive Cards**, **RSS/OPML**, or custom YAML blueprints, paired with a zero-backend static marketplace.
- **Null-Origin MV3 Sandbox & 4-Tier Developer Options** — Third-party `.omtw / .js` widgets run in `widget-sandbox.html` over a Valibot-validated `omt:*` RPC bridge with [`@ohmytab/widget-sdk`](../WIDGET-SDK.md), 4-tier safety (`disabled / strict-local / allowlisted / experimental`), and a global Kill Switch.
- **Hackable Dotfiles & Lazy Bilingual i18n** — Domain-sliced JSON export/import, sanitized `omt2:` Base64URL share codes, workspace presets, and **English / 简体中文** split into 8 lazy-loaded namespaces.

---

## Hard Engineering Guarantees

| Principle                  | Enforced Invariant                                                                                                                |
| :------------------------- | :-------------------------------------------------------------------------------------------------------------------------------- |
| **Zero-FOUC Cold Start**   | Synchronous `public/boot.js` (`<= 1.5 KB`) paints accurate tokens on frame 1 (`< 16ms`) before React mounts                       |
| **Ruthless Bundle Budget** | Cold-start preload `<= 125 KB` gz (measured `113.16 KB`) · Entry JS `<= 32 KB` gz · Total code `<= 428 KB` · Total `<= 442 KB` gz |
| **Strict Lazy Isolation**  | M3 color engine, `.pkg` WebGL2 renderer, Style Editor, YAML editor, wallpaper gallery & sandbox hosts forbidden from cold preload |
| **Minimal Permissions**    | Default manifest contains **only** `storage` & `unlimitedStorage`; `bookmarks`, `topSites`, `favicon` stay strictly opt-in        |
| **Zero-Slop Automated QA** | 36-combo WCAG AA contrast matrix + static hygiene (`<= 400` lines/component, zero hardcoded hex) + 5-check i18n + Playwright/Axe  |

- **What OhMyTab Refuses to Ship**: Zero telemetry/analytics, zero intrusive ads or hidden link hijacking (any future optional search referral remains transparent and 100% toggleable off), zero forced accounts, zero runtime CSS-in-JS.

---

## Quick Start

| Browser    | Edition | Extension ID                       | Store Link                                                                                                                          |
| :--------- | :------ | :--------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------- |
| **Chrome** | Full    | `miikiiikflnppfcmegijpijmkefaogfe` | [Chrome Web Store](https://chromewebstore.google.com/detail/ohmytab/miikiiikflnppfcmegijpijmkefaogfe)                               |
| **Edge**   | Full    | `loificcpdpeijdiobkndeajbemeegkka` | [Microsoft Edge Add-ons](https://microsoftedge.microsoft.com/addons/detail/ohmytab/loificcpdpeijdiobkndeajbemeegkka) (Under review) |

```bash
pnpm install        # Install dependencies (Node >= 20)
pnpm dev            # Chrome dev server (Edge: pnpm dev:edge)
pnpm build          # Production MV3 build (Edge: pnpm build:edge)
pnpm gate           # Full quality gate
```

Load unpacked: run `pnpm build`, open `chrome://extensions` (or `edge://extensions`), enable **Developer mode**, click **Load unpacked**, and select `.output/chrome-mv3` (or `.output/edge-mv3`).

---

## Tech Stack & Docs

**Stack**: [WXT](https://wxt.dev/) (MV3) · React 19 · TypeScript (Strict) · Zustand · Tailwind CSS v4 · `@material/material-color-utilities` · Valibot · `@phosphor-icons/react` · Biome · Vitest · Playwright

- **[Online Docs Site](https://docs.bg4jts.cn/ohmytab)** — Complete user handbook, wallpaper & styling guides
- **[M3 Visual README](../../README.md)** — Live Bing HCT theme & captures edition
- **[Repo Docs](../README.md)** · **[Contributing](../../CONTRIBUTING.md)** · **[LLM Repo Wiki](../wiki/INDEX.md)** · **[Widget SDK](../WIDGET-SDK.md)** · **[Engineering Constitution](../../AGENTS.md)**
