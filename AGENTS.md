# AGENTS.md — OhMyTab AI Engineering & Design Constitution

> **Scope**: Mandatory rules for all AI coding agents and human contributors working in this repository.

---

## 1. Project Identity & Core Constraints

- **Product**: **OhMyTab** — an open-source (`GPL-3.0-or-later`), privacy-first, ultra-low-footprint browser New Tab extension.
- **Target Platforms (Phase 1)**: **Google Chrome** and **Microsoft Edge** (Chromium Manifest V3). Keep browser API usage behind `wxt/browser` so Firefox support can be enabled later without refactoring.
- **Tech Stack**: `WXT` + `React 19` + `TypeScript (strict)` + `Zustand` + `Tailwind CSS v4` + `@material/material-color-utilities` + `Valibot` + `@phosphor-icons/react`.
- **Zero Telemetry & Minimal Permissions**:
  - Never add analytics, tracking pixels, affiliate links, or remote code execution.
  - Default `manifest.permissions` MUST ONLY contain `["storage", "unlimitedStorage"]`. Sensitive APIs (`bookmarks`, `topSites`, `favicon`) MUST stay in `optional_permissions`.

---

## 2. Performance & React Optimization Guardrails

1. **Zero-FOUC Cold Start (`public/boot.js`)**:
   - Every theme change MUST synchronously update the L1 snapshot in `localStorage` (`omt:l1:theme-snapshot`) (or asynchronously on first lazy M3 activation).
   - `public/boot.js` runs synchronously via classic `<script src="/boot.js">` in `<head>` before CSS/React mounts so frame 1 (`< 16ms`) already has accurate `--omt-*` CSS variables and `data-paradigm` / `data-mode` attributes on `<html>`.
2. **Atomic Zustand Subscriptions**:
   - NEVER call `useSettingsStore()` without a selector. Always subscribe to narrow slices: `useSettingsStore((s) => s.theme.paradigm)`.
3. **High-Frequency State Leaf Isolation**:
   - Timers (e.g., per-second clock ticks) MUST live inside isolated leaf components (`ClockWidget`), never in `<NewTabApp />` or global stores.
4. **Lazy Load Secondary UI**:
   - Configuration drawers, theme editors, Dotfiles JSON editors, and Custom CSS editors MUST be loaded via `React.lazy()` so the daily New Tab cold-start bundle remains minimal.
5. **Zero Runtime CSS-in-JS**:
   - Never install `styled-components`, `@emotion/*`, or heavy UI frameworks (`antd`, `@mui/material`). Use Tailwind CSS v4 utilities bound to `--omt-*` semantic CSS custom properties.

---

## 3. Design & Multi-Paradigm Theme Engine Rules

- **Default Theme is NOT Material Design 3**:
  - Out-of-the-box default MUST remain `zen-bento` (calm mineral neutrals, crisp `1px` edge highlights, `16px` balanced radius, `tabular-nums`).
- **Flagship Custom Theme Highlight — Google Material Design 3 (`material-you-m3`)**:
  - M3 is a **complete design-system paradigm**, not a simple accent color swap.
  - Must use `@material/material-color-utilities` (HCT color space) to compute authentic tonal surfaces (`surfaceContainerLowest` → `surfaceContainerHighest`), `primaryContainer`, `secondaryContainer`, `tertiaryContainer`, and `outlineVariant`.
  - In M3 mode: disable glass blur (`--omt-backdrop-blur: 0px`), switch to tonal surface elevation, apply `28px` organic container radii and `9999px` full-pill interactive bars, apply `8% / 12%` M3 state layers, and use M3 `Emphasized Decelerate` (`cubic-bezier(0.05, 0.7, 0.1, 1)`) motion easing.
- **Anti-Slop Visual Discipline**:
  - No emojis in UI markup; use `@phosphor-icons/react` exclusively with consistent weight/stroke.
  - No default AI-purple neon gradients.
  - Enforce WCAG AA contrast across both Light and Dark modes in every theme paradigm.

---

## 4. Prompt Management & Workflow Templates

Before implementing major features, consult the versioned prompt specifications in [`prompts/`](./prompts/README.md):

- [`prompts/system/architecture-guardrails.md`](./prompts/system/architecture-guardrails.md) — Storage hierarchy, security, and bundle budget rules.
- [`prompts/design/theme-m3-specification.md`](./prompts/design/theme-m3-specification.md) — Multi-paradigm token contract & Material Design 3 HCT specification.
- [`prompts/workflows/create-widget.md`](./prompts/workflows/create-widget.md) — Step-by-step blueprint for adding a new Bento widget.
- [`prompts/workflows/create-theme.md`](./prompts/workflows/create-theme.md) — Step-by-step blueprint for adding a new theme paradigm or preset.

---

## 5. Mandatory Quality Gate (`pnpm gate`)

No task or PR is complete until `pnpm gate` passes all 5 checks with zero errors:

1. `pnpm check` — Biome formatting, lint, and a11y static rules
2. `pnpm typecheck` — Strict TypeScript verification
3. `pnpm test:run` — Vitest unit & component test suite
4. `pnpm build` — WXT Chromium MV3 production build
5. `pnpm audit:budget` — Bundle gzip size budget & Manifest permission security audit
