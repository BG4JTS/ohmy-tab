# OhMyTab

> **Ultra-lightweight, open-source New Tab extension for Google Chrome & Microsoft Edge** — crafted for instant cold start (`< 16ms` Zero-FOUC), refined aesthetics, Dotfiles hackability, and a **Multi-Paradigm Theme Engine** featuring an authentic **Google Material Design 3 (Material You)** custom theme alongside our calm default **Zen Bento** aesthetic.

Licensed under **GNU GPL v3.0**. Zero telemetry. Zero ads. Zero affiliate links.

---

## Highlights (v0.2)

- **Zero-FOUC Instant Cold Start**: L1 synchronous theme snapshot injection renders accurate surface colors & typography on frame 1 before React hydrates.
- **Multi-Paradigm Full Theme Engine**:
  - **Zen Bento (Default)**: Restrained mineral neutrals, crisp 1px edge highlights, balanced geometry, and tabular numerals.
  - **Material You / Google M3 (Opt-in Flagship Theme)**: Powered by Google's official `@material/material-color-utilities` (HCT color space) — dynamically derives full tonal surface containers (`Lowest` → `Highest`), `28px` expressive organic shapes, full-pill OmniBar, M3 state layers, and `Emphasized Decelerate` motion curves from any seed color **or uploaded local wallpaper** (`QuantizerCelebi`).
  - **Terminal Mono**: High-contrast monospace developer grid with crisp 4px corners and snappy feedback.
- **L3 Local Wallpaper Engine**: Store custom 4K wallpapers offline in IndexedDB with blur/dimming controls and built-in CSS art presets.
- **OmniBar 2.0 Command Palette**: Custom search engines, instant local QuickLinks search, `>` command palette, and CSP-safe `=` inline calculator.
- **Customizable Bento Grid & Lazy Widgets**: Toggle, reorder, and resize widgets — QuickLinks 2.0 (groups, drag-reorder, optional favicons & bookmark import), Scratchpad 2.0 (multi-note & interactive Markdown checklists), Daily Focus Todo, Pomodoro Timer, World Clock & Countdowns, Opt-in Open-Meteo Weather, and Optional Bookmarks Explorer — plus **Zen Focus Mode** (`Alt+Z`).
- **Bilingual i18n & Hackable Dotfiles v2**: Full English & Simplified Chinese (`简体中文`) support, JSON & `omt2:` Base64URL share codes, workspace presets gallery, Custom CSS, and keyboard shortcuts (`?`).
- **Privacy by Design**: Requests only `storage` & `unlimitedStorage` by default. `bookmarks`, `topSites`, and `favicon` stay strictly in `optional_permissions`.

---

## Tech Stack

- **Extension Framework**: [WXT](https://wxt.dev/) (Chromium Manifest V3 — Chrome & MS Edge)
- **UI & State**: React 19 + TypeScript (Strict) + Zustand (atomic selectors & lazy panels)
- **Styling & Color Science**: Tailwind CSS v4 + CSS Custom Properties + `@material/material-color-utilities`
- **Validation & Icons**: Valibot (~1KB schema safety) + `@phosphor-icons/react`
- **Quality Gates**: Biome + TypeScript + Vitest + React Testing Library + Automated Bundle/Permission Gate + Lefthook + GitHub Actions

---

## Quick Start

```bash
# 1. Install dependencies
pnpm install

# 2. Start development mode (Chrome)
pnpm dev

# Or start development mode targeting Microsoft Edge
pnpm dev:edge

# 3. Run full 5-stage quality gate (Biome + Typecheck + Tests + MV3 Build + Budget Audit)
pnpm gate
```

### Load Unpacked in Chrome / MS Edge

After running `pnpm build`, open `chrome://extensions` or `edge://extensions`, enable **Developer mode**, click **Load unpacked**, and select `.output/chrome-mv3`.

---

## Documentation & AI Prompt Governance

- [Product Requirements (PRD)](./docs/PRD.md)
- [System Architecture & Performance Guardrails](./docs/ARCHITECTURE.md)
- [v0.2.3 Milestone Plan (UI Cohesion & Gates 6–9)](./docs/PLAN-v0.2.3.md)
- [v0.3.0 Milestone Plan (Optimization, Wallpaper Engine 2.0 & Online Marketplace)](./docs/PLAN-v0.3.0.md)
- [AI Agent Rules (`AGENTS.md`)](./AGENTS.md)
- [Prompt Engineering Repository (`prompts/`)](./prompts/README.md)

---

## License

Released under the [GNU General Public License v3.0](./LICENSE).
