---

id: design.theme-m3-specification
version: 1.1.0
scope: ui, design-system, theming, material-design-3
gate_command: pnpm gate
---

# Design Specification Prompt: Multi-Paradigm Theme Engine & Google Material Design 3

## 1. Core Architectural Philosophy

OhMyTab ships a **Multi-Paradigm Theme Engine**. Every UI component consumes ONLY semantic `--omt-*` CSS variables and `[data-paradigm="..."]` structural hooks — **never hardcoded hex colors or paradigm-specific Tailwind utility overrides scattered across widgets**.

- **Default Paradigm (`zen-bento`)**: Active on fresh install. Calm mineral neutrals, subtle `1px` specular borders, `16px` container corners, restrained tactile motion.
- **Flagship Custom Paradigm (`material-you-m3`)**: Non-default highlight theme implementing authentic **Google Material Design 3 (Material You)** as the primary visual hero when active.
- **Developer Paradigm (`terminal-mono`)**: High-contrast wireframe aesthetic (`3px–4px` sharp corners, `0px` blur, `0` drop shadow, `90ms` crisp response).

---

## 2. Authentic Material Design 3 (`material-you-m3`) Requirements

When working on `src/themes/m3-engine.ts` or styling widgets under `[data-paradigm="material-you-m3"]`:

1. **HCT Dynamic Color Science**:
   - Use `@material/material-color-utilities` (`Hct`, `SchemeTonalSpot`, `SchemeVibrant`, `SchemeExpressive`, `SchemeMonochrome`, `MaterialDynamicColors`).
   - Derive all semantic tokens mathematically from `seedColor` (hex) + `isDark` + `variant`:
     - Canvas background → `surface` / `surfaceContainerLowest`
     - Standard Bento cards → `surfaceContainerLow` / `surfaceContainer`
     - Interactive OmniBar & elevated chips → `surfaceContainerHigh` / `surfaceContainerHighest`
     - Primary accents → `primary`, `onPrimary`, `primaryContainer`, `onPrimaryContainer`
     - Secondary/Tertiary accents → `secondaryContainer`, `onSecondaryContainer`, `tertiaryContainer`, `onTertiaryContainer`
     - Destructive/Error pairs → `--omt-danger` (`error`) and `--omt-on-danger` (`onError`)
     - Hairlines → `outlineVariant` (subtle) and `outline` (focus/inputs)
2. **M3 as Primary Visual Hero (Tonal Elevation over Glass Blur & Wallpaper Fusion)**:
   - M3 surfaces do NOT use frosted glass blur (`--omt-surface-blur: 0px`), muddy black drop shadows, or white glass inset hairlines (`--omt-card-inset-highlight: none`). Hierarchy is communicated strictly through HCT tonal container steps.
   - When `material-you-m3` is active, **HCT Tonal Surface is the primary visual hero**: colorful preset wallpapers MUST recede or yield to the HCT tonal canvas rather than overpowering M3 surfaces.
   - Likewise, under `terminal-mono`, colorful gradient wallpapers are suppressed by default in favor of crisp solid/grid surfaces.
3. **Whole-Canvas Geometry Cohesion**:
   - Widget containers use `28px` (`--omt-radius-card: 28px`) organic rounding.
   - OmniBar, primary action buttons, search engine chips, and the Floating Utility Dock (`--omt-radius-dock`) use full-pill (`--omt-radius-pill: 9999px`) shapes in M3, while adapting cleanly to `zen-bento` (`16px`) and `terminal-mono` (`4px`).
   - App Icon Tiles (`--omt-radius-app-icon`) MUST harmonize with the active paradigm rather than clashing with widget cards.
   - Interactive elements use M3 Emphasized Decelerate easing (`cubic-bezier(0.05, 0.7, 0.1, 1)`) and subtle state-layer hover tinting (`8%` hover / `12%` press).
4. **Accessibility Contract (Gate 7 Enforced)**:
   - All foreground/background pairs (`onBg/bg`, `onSurface/surface*`, `onPrimary/primary`, `onPrimaryContainer/primaryContainer`, `onDanger/danger`) MUST pass automated WCAG AA (`>= 4.5:1`) contrast assertions across all `3 paradigms × 2 modes × 6 seed presets` (36 combinations).
