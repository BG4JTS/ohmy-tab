---

id: design.ui-primitives-and-motion
version: 1.0.0
scope: ui-primitives, overlay, motion, cohesion
gate_command: pnpm gate
---

# Design Specification Prompt: UI Primitives, Portal Overlays & Motion System (v0.2.3)

Use this prompt contract whenever building, refactoring, or reviewing UI components, floating overlays, theme-driven surfaces, or transitions in **OhMyTab**.

---

## 1. Unified UI Primitives (`src/ui/`)

Never scatter hand-rolled inline `style={{ backgroundColor: ..., borderRadius: ... }}` across feature components or widgets. Compose from shared semantic primitives in `src/ui/`:

- **Core Primitives**: `Surface`, `Button`, `IconButton`, `Input`, `SegmentedControl`, `Chip` / `Badge`.
- **Overlay Primitives**: `PortalOverlay`, `Popover`, `ContextMenu`, `Dialog`, `Drawer`.
- **Mandatory Interactive States**:
  - Every clickable control MUST expose consistent `:hover`, `:active`, `:disabled`, and `:focus-visible` states derived from `--omt-state-hover`, `--omt-state-press`, and `--omt-primary` focus ring.
- **Zero Hardcoded Colors**:
  - Never hardcode hex/rgb colors (e.g., `#ef4444`, `#f87171`, `#ffffff`) in `src/components/` or `src/widgets/`.
  - All destructive / alert UI MUST consume `--omt-danger` and `--omt-on-danger` (defined per paradigm in `src/themes/`).
- **Module Size Cap**:
  - Keep individual UI component files `<= 400` lines. Split multi-tab drawers and modals into cohesive sub-panels.

---

## 2. Paradigm Cohesion Matrix (M3 Primary Visual & Zero Visual Clash)

Every surface on screen — Canvas, Wallpaper, Widget Card, App Icon Tile, Floating Dock, OmniBar, and Overlay — MUST speak the same active design language:

| Dimension                               | `zen-bento` (Default)                                                             | `material-you-m3` (Flagship M3 Visual Hero)                                                                                                          | `terminal-mono` (Developer Grid)                                                                             |
| :-------------------------------------- | :-------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------- |
| **Backdrop / Wallpaper**                | Subtle mineral gradient or user wallpaper with glass blur                         | **M3 HCT Tonal Surface is the primary visual hero**; preset/colorful wallpapers recede or yield to HCT tonal backdrop so tonal elevation stays crisp | Solid high-contrast dark/light canvas or faint mono grid; colorful gradient wallpapers suppressed by default |
| **Card Surface & Highlight**            | Translucent glass + `1px` specular inset highlight (`--omt-card-inset-highlight`) | Opaque HCT tonal containers (`surfaceContainerLow` → `Highest`), `0px` blur, **zero white inset hairline**                                           | Crisp opaque surface + `1px` structural hairline border, `0px` blur, `0` drop shadow                         |
| **Floating Dock (`--omt-radius-dock`)** | `16px` balanced pill-bar                                                          | `9999px` full-pill tonal bar                                                                                                                         | `4px` sharp wireframe bar                                                                                    |
| **App Icon (`--omt-radius-app-icon`)**  | `24%` calm rounded tile aligned with mineral surface                              | Organic M3 squircle/tonal container synced with HCT palette                                                                                          | `4px` crisp mono frame                                                                                       |

---

## 3. Portal Overlay Architecture & Global Z-Index Ladder

Never render popovers, dropdowns, or menus inside ancestors that set `backdrop-filter`, `opacity < 1`, `overflow: hidden`, or `transform` (all of which create stacking contexts or break nested glass blur in Chromium).

- **Portal Rule**: All transient overlays (`BgmPlayer` panel, `OmniBar` engine menu & suggestion list, `TileContextMenu`, `Dialog`, `Drawer`) MUST render via `createPortal(..., document.body)` with viewport-clamped positioning (`>= 12px` safe edge margin).
- **Global Z-Index Ladder** (use semantic CSS variables / classes only; no arbitrary `z-[...]` magic numbers):
  1. `--omt-z-backdrop: -10` — Wallpaper / Live Canvas
  2. `--omt-z-canvas: 0` — Main Hero & Desktop Grid
  3. `--omt-z-dock: 20` — Bottom Floating Utility Dock
  4. `--omt-z-omnibar: 30` — OmniBar Active Surface
  5. `--omt-z-popover: 40` — Popovers, Dropdowns, Context Menus
  6. `--omt-z-modal: 50` — Drawers & Modals (Backdrop + Sheet)

---

## 4. Zero-Bloat Motion Architecture

Never install heavy animation libraries (e.g., `framer-motion`, `gsap`) that violate the MV3 bundle budget. Build crisp, physically grounded motion with native Chromium CSS and lightweight helpers:

1. **Enter & Exit Motion Required**:
   - No abrupt mount/unmount pop-in for Drawers, Dialogs, Popovers, Context Menus, or Zen Mode transitions.
   - Prefer native `@starting-style` + `transition-behavior: allow-discrete` (supported across Chrome/Edge 117+) paired with `--omt-ease` and `--omt-duration`.
2. **GPU-Composited Properties Only**:
   - Animate `transform`, `opacity`, `clip-path`, and color/surface tokens only.
   - **Forbidden**: `transition-all` (triggers layout thrashing and unexpected transitions). Progress bars MUST animate `transform: scaleX(...)` rather than `width`.
3. **Paradigm-Calibrated Rhythm**:
   - `zen-bento`: restrained damped `180ms–220ms cubic-bezier(0.2, 0, 0, 1)`.
   - `material-you-m3`: M3 Emphasized Decelerate `300ms–360ms cubic-bezier(0.05, 0.7, 0.1, 1)`.
   - `terminal-mono`: crisp instantaneous `80ms–110ms`.
4. **High-DPI Canvas & Reduced Motion**:
   - All `<canvas>` live wallpapers MUST scale backing store by `window.devicePixelRatio`.
   - Under `@media (prefers-reduced-motion: reduce)`, disable infinite animations, parallax/drift, and spatial displacement transitions while keeping instant clarity.

---

## 5. Verification Command

Run `pnpm gate` (and `pnpm gate:visual` once Phase 1 gates are deployed) and confirm 0 static hygiene violations, 0 stacking-context occlusions, and smooth reduced-motion compliance.
