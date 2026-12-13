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

## 3. Design, UI Primitives & Multi-Paradigm Theme Rules

- **Default Theme is NOT Material Design 3**:
  - Out-of-the-box default MUST remain `zen-bento` (calm mineral neutrals, crisp `1px` edge highlights, `16px` balanced radius, `tabular-nums`).
- **Flagship Custom Theme Highlight — Google Material Design 3 (`material-you-m3`)**:
  - M3 is a **complete design-system paradigm** and the **primary visual hero** whenever activated — not a simple accent color swap.
  - Must use `@material/material-color-utilities` (HCT color space) to compute authentic tonal surfaces (`surfaceContainerLowest` → `surfaceContainerHighest`), `primaryContainer`, `secondaryContainer`, `tertiaryContainer`, `outlineVariant`, and `--omt-danger` / `--omt-on-danger`.
  - In M3 mode: disable glass blur (`--omt-surface-blur: 0px`) and white glass inset hairlines, let HCT tonal surfaces lead over colorful wallpapers, apply `28px` organic container radii and `9999px` full-pill interactive bars/dock, apply `8% / 12%` M3 state layers, and use M3 `Emphasized Decelerate` (`cubic-bezier(0.05, 0.7, 0.1, 1)`) motion easing.
- **UI Cohesion, Portal Overlays & Responsive Density (v0.2.3 Standard)**:
  - Compose UI from shared semantic primitives (`src/ui/`) and `--omt-*` tokens — zero hardcoded hex/rgb colors in `src/components/` or `src/widgets/`, zero `transition-all`, and keep component files `<= 400` lines.
  - Render all transient overlays (popovers, dropdowns, context menus, drawers, dialogs) through `createPortal(..., document.body)` on a strict global Z-index ladder — never trapped inside `backdrop-filter` or `opacity < 1` ancestors.
  - Every widget MUST adapt across its declared tile sizes (`2x1` / `2x2` / `4x2` / `4x3`) via dual-axis `@container omt-widget` (`container-type: size`), use React `useId()` for multi-instance safety, and avoid double scrollbars or out-of-bounds edit badges.
  - During pre-release dev, keep Dotfiles Schema clean as a single source of truth (`desktopItems`) with zero legacy JSON compatibility shims.
- **Anti-Slop Visual Discipline**:
  - No emojis in UI markup; use `@phosphor-icons/react` exclusively with consistent weight/stroke.
  - No default AI-purple neon gradients.
  - Enforce WCAG AA contrast across both Light and Dark modes in every theme paradigm (verified across all 36 paradigm × mode × seed combinations).

---

## 4. Prompt Management, Milestone Plans & Workflow Templates

Before implementing major features or executing v0.2.3 phases, consult the milestone plan and versioned prompt specifications in [`prompts/`](./prompts/README.md):

- [`docs/PLAN-v0.2.3.md`](./docs/PLAN-v0.2.3.md) — **v0.2.3 Milestone Plan** (UI Cohesion, Zero-Overlap Layout, Motion & Gates 6–9).
- [`docs/PLAN-v0.3.0.md`](./docs/PLAN-v0.3.0.md) — **v0.3.0 Milestone Plan** (Bundle & Storage Optimization, Wallpaper Engine 2.0, Compliant Local Dynamic Pack Importer & Online Marketplace).
- [`docs/PLAN-v0.4.0.md`](./docs/PLAN-v0.4.0.md) — **v0.4.0 Milestone Plan** (Open Sandboxed Widget Architecture: Retire Demo Declarative Engine, Dual-Channel Isolation Sandbox, Theme Token Bridge, Capability RPC & `.omtw` Local Widget SDK).
- [`prompts/system/architecture-guardrails.md`](./prompts/system/architecture-guardrails.md) — Storage hierarchy, security, and bundle budget rules.
- [`prompts/design/theme-m3-specification.md`](./prompts/design/theme-m3-specification.md) — Multi-paradigm token contract, M3 primary visual & HCT specification.
- [`prompts/design/ui-primitives-and-motion.md`](./prompts/design/ui-primitives-and-motion.md) — `src/ui/` primitives, Portal overlay Z-index ladder, paradigm cohesion & zero-bloat motion rules.
- [`prompts/design/layout-and-responsive-grid.md`](./prompts/design/layout-and-responsive-grid.md) — Dual-axis container-query widget density, zero-overlap edit mode & Pointer+FLIP drag-drop.
- [`prompts/workflows/create-widget.md`](./prompts/workflows/create-widget.md) — Step-by-step blueprint for adding or refactoring a Bento widget.
- [`prompts/workflows/create-theme.md`](./prompts/workflows/create-theme.md) — Step-by-step blueprint for adding a new theme paradigm or preset.
- [`prompts/workflows/pr-quality-gate.md`](./prompts/workflows/pr-quality-gate.md) — Pre-merge quality, visual cohesion, and security review checklist.
- [`prompts/workflows/ui-visual-quality-gate.md`](./prompts/workflows/ui-visual-quality-gate.md) — Specification for Gates 6–9 (Design Hygiene, 36-combo WCAG contrast, Playwright zero-overlap/hit-test, visual regression & Axe).

---

## 5. Mandatory Quality Gate (`pnpm gate`)

No task or PR is complete until `pnpm gate` passes all checks with zero errors:

1. `pnpm check` — Biome formatting, lint, and a11y static rules
2. `pnpm typecheck` — Strict TypeScript verification
3. `pnpm test:run` — Vitest unit & component test suite (expanding with Gate 7 WCAG contrast matrix in v0.2.3 Phase 1)
4. `pnpm build` — WXT Chromium MV3 production build
5. `pnpm audit:budget` — Bundle gzip size budget & Manifest permission security audit

**v0.2.3 Gate Roadmap** (specified in [`prompts/workflows/ui-visual-quality-gate.md`](./prompts/workflows/ui-visual-quality-gate.md)):

- **Gate 6**: Static Design Hygiene audit (no hardcoded colors, no `transition-all`, no static widget IDs, file size cap)
- **Gate 7**: 36-combo WCAG AA contrast matrix
- **Gate 8–9 (`pnpm gate:visual`)**: Playwright real-Chromium zero-overlap / no-crush / hit-test audit, visual regression baselines & Axe A11y
