---

id: design.theme-m3-specification
version: 1.0.0
scope: ui, design-system, theming, material-design-3
gate_command: pnpm test:run
---

# Design Specification Prompt: Multi-Paradigm Theme Engine & Google Material Design 3

## 1. Core Architectural Philosophy

OhMyTab ships a **Multi-Paradigm Theme Engine**. Every UI component consumes ONLY semantic `--omt-*` CSS variables and `[data-paradigm="..."]` structural hooks — **never hardcoded hex colors or paradigm-specific Tailwind utility overrides scattered across widgets**.

- **Default Paradigm (`zen-bento`)**: Active on fresh install. Calm mineral neutrals, subtle `1px` specular borders, `16px` container corners, restrained tactile motion.
- **Flagship Custom Paradigm (`material-you-m3`)**: Non-default highlight theme implementing authentic **Google Material Design 3 (Material You)**.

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
     - Hairlines → `outlineVariant` (subtle) and `outline` (focus/inputs)
2. **Tonal Elevation over Glass Blur**:
   - M3 surfaces do NOT use frosted glass blur (`--omt-surface-blur: 0px`) or muddy black drop shadows. Hierarchy is communicated strictly through HCT tonal container steps.
3. **Expressive Geometry & Motion**:
   - Widget containers use `28px` (`--omt-radius-card: 28px`) organic rounding.
   - OmniBar, primary action buttons, and search engine chips use full-pill (`--omt-radius-pill: 9999px`) shapes.
   - Interactive elements use M3 Emphasized Decelerate easing (`cubic-bezier(0.05, 0.7, 0.1, 1)`) and subtle state-layer hover tinting.
4. **Accessibility Contract**:
   - Text tokens (`--omt-on-surface`, `--omt-on-primary`, `--omt-on-primary-container`) must always pair with their matching M3 container token to preserve WCAG AA contrast across every seed hue (`0°–360°`).
