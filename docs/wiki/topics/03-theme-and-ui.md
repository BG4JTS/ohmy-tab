---

id: wiki.theme-and-ui
title: Multi-Paradigm Theme Engine & Shared UI Primitives
summary: Zen Bento, Material You (M3 HCT), and Terminal Mono token generation, wallpaper color quantization, src/ui/ primitives, and global Portal Z-index ladder.
covers:

- src/themes/**
- src/ui/**
- src/components/style-editor/**
- src/styles/globals.css
- src/styles/tokens-slots.css

---

# Multi-Paradigm Theme Engine & Shared UI Primitives

## 1. Multi-Paradigm Theme Engine (`src/themes/`)

OhMyTab treats themes as complete design-system paradigms (color, surface elevation, shape radii, state layers, motion curves), not accent-color swaps.

| Dimension         | `zen-bento` (Default)                       | `material-you-m3` (Flagship Opt-in)                                 | `terminal-mono`                                 |
| :---------------- | :------------------------------------------ | :------------------------------------------------------------------ | :---------------------------------------------- |
| **Color Engine**  | Mineral neutral palette + restrained accent | Lazy `@material/material-color-utilities` HCT dynamic tonal palette | High-contrast monospace surface & crisp borders |
| **Surface Blur**  | Subtle frosted glass + 1px hairline         | `--omt-surface-blur: 0px` (pure HCT tonal containers)               | Crisp matte surface                             |
| **Shape Radii**   | `16px` cards / `12px` controls              | `28px` containers / `9999px` full-pill bars & dock                  | `4px` sharp corners                             |
| **Motion Easing** | `180ms cubic-bezier(0.2, 0, 0, 1)`          | M3 Emphasized Decelerate `400ms cubic-bezier(0.05, 0.7, 0.1, 1)`    | Snappy minimal transitions                      |

### Key Modules in `src/themes/`

- `types.ts`: `ThemeParadigm`, `ColorMode`, `M3Variant`, `ThemeConfig`, `ThemeTokenMap`.
- `presets.ts` & `tokens-shared.ts`: Baseline token sets for `zen-bento` and `terminal-mono`, plus shared semantic tokens (`--omt-danger`, `--omt-on-danger`, state layers, typography).
- `m3-engine.ts`: **Lazy-loaded chunk (`m3-color-engine`)** computing HCT tonal surfaces (`surfaceContainerLowest` -> `surfaceContainerHighest`), primary/secondary/tertiary containers, and outline variants.
- `apply-theme.ts`: Resolves `system` mode, computes tokens (synchronously for Zen/Terminal; lazily for M3), applies `--omt-*` variables + `data-paradigm` / `data-mode` on `<html>`, injects `#omt-custom-css`, and writes `localStorage['omt:l1:theme-snapshot']`.
- `wallpaper-quantizer.ts`: Extracts dominant seed colors from local wallpapers using `QuantizerCelebi` + `Score` for Material You wallpaper-adaptive theming.
- `studio-presets.ts` & `live-wallpapers.ts`: Built-in Theme Studio workspace presets and CSS/canvas live wallpaper definitions.

## 2. Shared UI Primitives & Portal Z-Index Ladder (`src/ui/`, `src/styles/globals.css`)

All components in `src/components/` and `src/widgets/` MUST compose from `src/ui/` and semantic `--omt-*` tokens (enforced by Gate 6 `scripts/design-hygiene-gate.mjs`):

- **Primitives (`src/ui/`)**: `Surface`, `Button`, `IconButton`, `Badge`, `Input`, `SegmentedControl`, `Popover`, `ContextMenu`, `Dialog`, `Drawer`, `PortalOverlay`, `ErrorBoundary`.
- **Portal Rule**: Every transient overlay (`Popover`, `ContextMenu`, `Dialog`, `Drawer`) renders through `PortalOverlay` (`createPortal(..., document.body)`) so it is never trapped inside `backdrop-filter` or `opacity < 1` stacking contexts.
- **Global Z-Index Ladder** (use `.omt-z-*` classes / `--omt-z-*` vars; raw `z-[...]` or numeric `zIndex` is forbidden by Gate 6):
  - `backdrop (-10)` < `canvas (0)` < `dock (20)` < `omnibar (30)` < `popover (40)` < `modal / drawer (50)`
- **CSS Hygiene**: Zero hardcoded `#hex` / `rgb()` / `hsl()` in UI dirs, zero `transition-all`, all components `<= 400` lines.

## 3. Common Modification Recipes

- **Add a new semantic `--omt-*` CSS token**:
  1. Define fallback in `src/styles/globals.css`.
  2. Emit the token in `src/themes/tokens-shared.ts` (or `presets.ts` + `m3-engine.ts`).
  3. If sandboxed widgets should inherit it, add the key to `SANDBOX_THEME_TOKEN_KEYS` in `src/widgets/sandbox/protocol.ts`.
  4. Verify WCAG AA contrast across all 36 `paradigm × mode × seed` combinations with `pnpm test:run`.
- **Add a new overlay component**: Wrap its content in `src/ui/PortalOverlay.tsx` and use an existing `.omt-z-*` tier.
