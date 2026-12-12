---

id: workflows.pr-quality-gate
version: 1.0.0
scope: code-review, testing, security-audit
gate_command: pnpm gate
---

# Workflow Prompt: Pre-Merge Quality & Security Gate Review

Run this checklist and `pnpm gate` before committing or opening a pull request:

1. **Performance & Bundle Check**:
   - Does `pnpm build && pnpm audit:budget` pass without raising the JS gzip budget?
   - Are new modals, drawers, or secondary panels wrapped in `React.lazy()`?
   - Are Zustand subscriptions using narrow atomic selectors?
2. **Theme Paradigm Integrity**:
   - Does `zen-bento` remain the out-of-the-box default?
   - Does switching to `material-you-m3` render proper HCT tonal containers, `28px` card radii, full-pill controls, and WCAG AA foreground contrast in both Light and Dark modes?
3. **Privacy & MV3 Security**:
   - Does `.output/chrome-mv3/manifest.json` request ONLY `storage` and `unlimitedStorage` in `permissions`?
   - Are all external inputs / URLs validated via `src/schemas/dotfiles.ts`?
4. **Automated Gate Execution**:
   - Execute `pnpm gate` and confirm 0 errors across Biome, TypeScript, Vitest, WXT Build, and Budget Audit.
