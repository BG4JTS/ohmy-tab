---

id: workflows.pr-quality-gate
version: 1.1.0
scope: code-review, testing, security-audit, visual-quality
gate_command: pnpm gate
---

# Workflow Prompt: Pre-Merge Quality, Visual & Security Gate Review

Run this checklist and the automated gate commands before committing or opening a pull request:

1. **Performance & Bundle Check**:
   - Does `pnpm build && pnpm audit:budget` pass without raising the JS gzip budget (`entry <= 35 KB`, `total <= 215 KB`, `boot.js <= 1.5 KB` raw)?
   - Are modals, drawers, and secondary panels wrapped in `React.lazy()` and kept under `400` lines per file?
   - Are Zustand subscriptions using narrow atomic selectors?
2. **Theme Paradigm Cohesion & M3 Primary Visual**:
   - Does `zen-bento` remain the out-of-the-box default?
   - When `material-you-m3` is active, are HCT tonal containers the primary visual hero (zero frosted blur, zero white inset glass hairline, harmonious wallpaper handling, full-pill dock/controls)?
   - Do all `3 paradigms × 2 modes × 6 seed presets` pass WCAG AA contrast (`Gate 7`)?
3. **Layout, Portal Overlays & Motion Hygiene**:
   - Are all popovers, menus, drawers, and dialogs rendered through `Portal` using the global Z-index ladder (never trapped inside `backdrop-filter` or `opacity < 1` ancestors)?
   - Do all widgets adapt cleanly across their declared tile sizes (`2x1` / `2x2` / `4x2` / `4x3`) with zero overlap, zero crushed bodies, zero double scrollbars, and `useId()` multi-instance safety?
   - Are hardcoded hex/rgb colors and `transition-all` absent from `src/components/` and `src/widgets/` (`Gate 6`), and do enter/exit transitions respect `prefers-reduced-motion`?
4. **Privacy, Clean Schema & MV3 Security**:
   - Does `.output/chrome-mv3/manifest.json` request ONLY `storage` and `unlimitedStorage` in `permissions`?
   - Are all external inputs / URLs validated via `src/schemas/dotfiles.ts`, with zero dead legacy JSON shims?
5. **LLM Repo Wiki Synchronization**:
   - Did you run `pnpm wiki:sync` so `docs/wiki/_generated/*` reflects all file/export/store/script changes?
   - If architecture, invariants, or modification recipes changed, did you update the corresponding `docs/wiki/topics/*.md`?
   - Does `docs/wiki/` stay strictly present-tense and public-safe (no internal plans, roadmaps, credentials, or local paths)?
6. **Automated Gate Execution**:
   - Execute `pnpm gate` (Gates 1–7, Registry, Gate 10 Wiki audit) and confirm 0 errors.
   - For UI/CSS/layout changes, execute `pnpm gate:visual` (Gates 8–9: Playwright zero-overlap / hit-test / visual regression / Axe A11y).
