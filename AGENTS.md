# AGENTS.md — OhMyTab AI Engineering & Design Constitution

> **Scope**: Mandatory rules for all AI coding agents and human contributors working in this repository.

---

## 1. Project Identity & Core Constraints

- **Product**: **OhMyTab** — an open-source (`GPL-3.0-or-later`), privacy-first, ultra-low-footprint browser New Tab extension.
- **Target Platforms**: **Google Chrome** and **Microsoft Edge** (Chromium Manifest V3). Keep browser API usage behind `wxt/browser` for cross-browser portability.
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
- **UI Cohesion, Portal Overlays & Responsive Density**:
  - Compose UI from shared semantic primitives (`src/ui/`) and `--omt-*` tokens — zero hardcoded hex/rgb colors in `src/components/` or `src/widgets/`, zero `transition-all`, and keep component files `<= 400` lines.
  - Render all transient overlays (popovers, dropdowns, context menus, drawers, dialogs) through `createPortal(..., document.body)` on a strict global Z-index ladder — never trapped inside `backdrop-filter` or `opacity < 1` ancestors.
  - Every widget MUST adapt across its declared tile sizes (`2x1` / `2x2` / `4x2` / `4x3`) via dual-axis `@container omt-widget` (`container-type: size`), use React `useId()` for multi-instance safety, and avoid double scrollbars or out-of-bounds edit badges.
  - Keep Dotfiles Schema clean as a single source of truth (`desktopItems`) with zero legacy JSON compatibility shims.
- **Anti-Slop Visual Discipline**:
  - No emojis in UI markup; use `@phosphor-icons/react` exclusively with consistent weight/stroke.
  - No default AI-purple neon gradients.
  - Enforce WCAG AA contrast across both Light and Dark modes in every theme paradigm (verified across all 36 paradigm × mode × seed combinations).

---

## 4. LLM Repo Wiki Protocol ("Read Wiki First, Update Wiki Last")

Before scanning raw source files, consult the public, LLM-first Repo Wiki in [`docs/wiki/INDEX.md`](./docs/wiki/INDEX.md):

- **On task start**: Read [`docs/wiki/INDEX.md`](./docs/wiki/INDEX.md) first, then open only the 1–2 relevant topic pages (`docs/wiki/topics/*.md`) or auto-generated fact indexes (`docs/wiki/_generated/*.md`) for your target subsystem.
- **Before finishing a task**:
  1. Run `pnpm wiki:sync` whenever files, exports, store actions, storage keys, scripts, or gate budgets change.
  2. Update the affected `docs/wiki/topics/*.md` whenever module architecture, invariants, data flows, or modification recipes change.
  3. Keep `docs/wiki/` strictly factual, present-tense, and public-safe — never include internal planning docs, unreleased roadmaps, credentials, or local filesystem paths.
  4. Verify Gate 10 (`pnpm audit:wiki`) passes with zero uncovered files, zero dead links, and up-to-date generated indexes.

---

## 5. Prompt Specifications & Workflow Templates

Consult the versioned prompt specifications in [`prompts/`](./prompts/README.md):

- [`prompts/system/architecture-guardrails.md`](./prompts/system/architecture-guardrails.md) — Storage hierarchy, security, and bundle budget rules.
- [`prompts/design/theme-m3-specification.md`](./prompts/design/theme-m3-specification.md) — Multi-paradigm token contract, M3 primary visual & HCT specification.
- [`prompts/design/ui-primitives-and-motion.md`](./prompts/design/ui-primitives-and-motion.md) — `src/ui/` primitives, Portal overlay Z-index ladder, paradigm cohesion & zero-bloat motion rules.
- [`prompts/design/layout-and-responsive-grid.md`](./prompts/design/layout-and-responsive-grid.md) — Dual-axis container-query widget density, zero-overlap edit mode & Pointer+FLIP drag-drop.
- [`prompts/workflows/create-widget.md`](./prompts/workflows/create-widget.md) — Step-by-step blueprint for adding or refactoring a Bento widget.
- [`prompts/workflows/create-theme.md`](./prompts/workflows/create-theme.md) — Step-by-step blueprint for adding a new theme paradigm or preset.
- [`prompts/workflows/pr-quality-gate.md`](./prompts/workflows/pr-quality-gate.md) — Pre-merge quality, visual cohesion, and security review checklist.
- [`prompts/workflows/ui-visual-quality-gate.md`](./prompts/workflows/ui-visual-quality-gate.md) — Specification for Gates 6–9 (Design Hygiene, 36-combo WCAG contrast, Playwright zero-overlap/hit-test, visual regression & Axe).

---

## 6. Risk-Tiered Quality Gate (`pnpm gate:smart` & `pnpm gate`)

Use **`pnpm gate:smart`** (`scripts/smart-gate.mjs`) by default at the end of every task so verification matches the real blast radius of your diff (never over-testing non-runtime edits, never under-testing product code; fail-closed on unclassified files):

| Tier   | Triggered By                                                                                                                                                                       | Executed Checks                                                                                            |
| :----- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------- |
| **T0** | Docs, `.agents/`, `prompts/`, `docs/wiki/`, `.gitignore`, `biome.json`, dev-only tooling configs & `devDependencies`                                                               | `pnpm check` (+ `pnpm audit:wiki` if wiki or `package.json` scripts changed)                               |
| **T1** | `scripts/`, `registry/`, `site/`, `examples/`, `promo/`                                                                                                                            | `pnpm check` + targeted gate (`audit:wiki`, `validate:registry`, `site:build`, script syntax check)        |
| **T2** | Scoped `src/`, `tests/`, `packages/widget-sdk/`, `public/_locales/`                                                                                                                | `check` + `typecheck` + `audit:wiki` + conditional `audit:hygiene` / `audit:i18n` + `vitest related --run` |
| **T3** | `wxt.config.ts`, `tsconfig.json`, `vitest.config.ts`, `public/boot.js`, `public/*-sandbox.html`, `src/{entrypoints,stores,themes}/`, runtime `dependencies`, or unclassified paths | Full **`pnpm gate`** (+ `pnpm build:store && pnpm audit:budget:store` when sandbox/CSP changes)            |

For **PR merges, releases, or explicit full verification** (or `--full`), run the full **`pnpm gate`** with zero errors:

1. `pnpm check` — Biome formatting, lint, and a11y static rules (Gate 1)
2. `pnpm typecheck` — Strict TypeScript verification (Gate 2)
3. `pnpm audit:hygiene` — Static Design Hygiene audit: no hardcoded colors, no `transition-all`, no static widget IDs, no arbitrary z-index, `<= 400` line cap (Gate 6)
4. `pnpm audit:i18n` — Static 5-check i18n parity, dead-key, and core-budget audit
5. `pnpm audit:wiki` — LLM Repo Wiki coverage, dead-link, privacy-leak, and AST index freshness audit (Gate 10)
6. `pnpm validate:registry` — Marketplace registry schema & widget manifest validation
7. `pnpm test:run` — Vitest unit, component & 36-combo WCAG AA contrast matrix (Gates 3 & 7)
8. `pnpm build` — WXT Chromium MV3 production build (Gate 4)
9. `pnpm audit:budget` — Bundle gzip size budget, cold-start preload guard & Manifest permission/CSP audit (Gate 5)

For UI/CSS/layout changes, also run `pnpm gate:visual` (Gates 8 & 9: Playwright real-Chromium zero-overlap / no-crush / hit-test audit, visual regression baselines & Axe A11y).
