---

id: workflows.ui-visual-quality-gate
version: 1.0.0
scope: quality-gate, playwright, contrast, visual-regression, a11y
gate_command: pnpm gate && pnpm gate:visual
---

# Workflow Prompt: UI Visual, Geometry & Contrast Quality Gates (Gates 6–9)

Existing Gates 1–5 (`Biome`, `TypeScript`, `Vitest JSDOM`, `WXT Build`, `Bundle/Manifest Audit`) cannot detect real CSS layout overlaps, crushed widgets, stacking-context occlusions, or broken visual contrast.

Use this prompt contract when implementing or maintaining **Gates 6–9** in `v0.2.3`.

---

## Gate 6 — Design Hygiene Static Audit (`scripts/design-hygiene-gate.mjs`)

Integrated into fast local `pnpm gate` (`< 1s` execution). Must fail build on any violation in `src/components/`, `src/widgets/`, `src/ui/`, and `src/entrypoints/`:

1. **No Hardcoded Colors**: Reject raw `#hex`, `rgb(`, `rgba(`, `hsl(` literals outside allowlisted theme/catalog files (`src/themes/**`, `src/components/widget-store-catalog.ts`).
2. **No `transition-all`**: Reject `transition-all` in TSX/CSS to prevent layout thrashing and unintended animation side effects.
3. **No Static Widget IDs**: Reject static `id="omt-..."` attributes inside `src/widgets/**` (require React `useId()`).
4. **No Arbitrary Z-Index Magic Numbers**: Reject raw `z-[...]` Tailwind classes or unstandardized `zIndex:` inline styles; require semantic layer classes/tokens.
5. **Component Complexity Guard**: Warn or fail when any `.tsx` file under `src/components/` or `src/widgets/` exceeds `400` lines (preventing monolithic 1000-line drawers/modals).

---

## Gate 7 — Programmatic WCAG AA Contrast Matrix (`tests/themes.test.ts`)

Runs inside `pnpm test:run` (`< 100ms`). Compute WCAG 2.1 relative luminance and contrast ratio across **all 36 combinations** (`3 paradigms × 2 color modes × 6 seed color presets`):

- `--omt-on-bg` vs `--omt-bg` `>= 4.5:1`
- `--omt-on-surface` vs `--omt-surface-low` / `--omt-surface` / `--omt-surface-high` `>= 4.5:1`
- `--omt-on-surface-variant` vs `--omt-surface` `>= 4.5:1` (or `>= 3.0:1` only for explicitly large/disabled captions)
- `--omt-on-primary` vs `--omt-primary` `>= 4.5:1`
- `--omt-on-primary-container` vs `--omt-primary-container` `>= 4.5:1`
- `--omt-on-danger` vs `--omt-danger` `>= 4.5:1`

For semi-transparent surfaces (`rgba(...)`), alpha-composite against `--omt-bg` before computing luminance.

---

## Gate 8 — Real Chromium Geometry, Overlap & Hit-Test Audit (`pnpm gate:visual`)

Runs via headless **Playwright Chromium** against the built `newtab.html` across:

- **3 Viewports**: `1440×900` (Desktop), `1024×768` (Compact Desktop / Split Screen), `640×800` (Narrow Window)
- **3 Paradigms**: `zen-bento`, `material-you-m3`, `terminal-mono`
- **Key States**: Default Desktop, Edit Mode, OmniBar Engine Menu Open, OmniBar Command Dropdown Open, BGM Popover Open, Right-Click Context Menu Open, Theme Studio Open, Widget Store Open

Mandatory hard assertions:

1. **Zero-Overlap BoundingBox Check**:
   - No two sibling `.omt-widget-slot` tiles intersect (`rectA ∩ rectB = ∅`).
   - In Edit Mode, no remove/resize control buttons intersect each other or adjacent tiles.
   - Bottom Floating Dock never overlaps visible footer text or active non-scrolling hero controls.
2. **Zero-Crush & Zero-Horizontal-Overflow Check**:
   - Document and every widget satisfy `scrollWidth <= clientWidth + 1`.
   - Every visible widget's header, body, and footer do not overlap each other (`header.bottom <= body.top + 1`, `body.bottom <= footer.top + 1`), and body height `>= 40px` even at `2x1`.
   - Every open Popover / Context Menu lies strictly within `[8px, innerWidth - 8px]` and `[8px, innerHeight - 8px]`.
3. **Top-Layer Hit-Test (`document.elementFromPoint`)**:
   - When OmniBar dropdown, Engine menu, BGM Popover, or Context Menu is open, probing the center of the overlay via `document.elementFromPoint(cx, cy)` MUST return an element inside that overlay — never an underlying grid card.

---

## Gate 9 — Visual Regression Baselines & Runtime A11y (`pnpm gate:visual`)

1. **Visual Regression (`toHaveScreenshot`)**:
   - Maintain deterministic screenshot baselines (clock mocked to a fixed timestamp, live animations paused) for all **6 theme combinations** (`3 paradigms × light/dark`) and open modal states.
2. **Axe-Core Runtime Accessibility Audit**:
   - Run `@axe-core/playwright` on default desktop and open dialogs; enforce **0 Critical and 0 Serious violations** (including duplicate IDs, contrast, and ARIA roles).
3. **Reduced-Motion Verification**:
   - Emulate `reducedMotion: 'reduce'` and assert no element runs an infinite CSS keyframe animation (`animationIterationCount === 'infinite'`).

---

## Execution & Rollout Checklist

- [ ] Gate 6 passes cleanly via `pnpm gate`
- [ ] Gate 7 passes all 36 theme contrast combinations via `pnpm test:run`
- [ ] Gate 8 & Gate 9 pass via `pnpm gate:visual` and in `.github/workflows/ci.yml`
