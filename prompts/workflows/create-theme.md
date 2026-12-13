---

id: workflows.create-theme
version: 1.0.0
scope: theme-development
gate_command: pnpm gate
---

# Workflow Prompt: Author a New Full Theme Paradigm or Preset

Use this prompt template when extending `src/themes/` with a new design paradigm or starter preset:

## Prompt Template

> Add the `<ThemeName>` theme paradigm/preset to `src/themes/`:
> 1. **Full Token Coverage**: Populate every semantic token defined in `ThemeTokens` (`src/themes/types.ts`) — background, 3 surface container tiers, text hierarchy, primary/accent pairs, border/outline tokens, corner radius scale (`card`, `control`, `pill`), surface blur, and motion easing curve.
> 2. **Light & Dark Parity**: Provide calibrated definitions for both `light` and `dark` color modes without inverting mid-page.
> 3. **Contrast Audit**: Verify foreground/background token pairs meet WCAG AA (`>= 4.5:1` for body text, `>= 3:1` for large display numerals and interactive borders).
> 4. **Zero-FOUC Compatibility**: Ensure computed tokens serialize cleanly into `L1ThemeSnapshot` (< 4KB JSON) for instant `public/boot.js` injection.
> 5. **Unit Tests**: Add token completeness and contrast/serialization assertions in `tests/themes.test.ts` and verify `pnpm gate` passes.
