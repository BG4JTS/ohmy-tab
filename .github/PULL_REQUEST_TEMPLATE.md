## Summary / 变更说明

<!-- Briefly describe what this PR does and why. -->

Closes #

## Type of Change / 变更类型

- [ ] `feat`: New feature / 新功能
- [ ] `fix`: Bug fix / 问题修复
- [ ] `refactor`: Code refactoring / 重构
- [ ] `docs`: Documentation or Repo Wiki update / 文档或 Wiki 更新
- [ ] `chore` / `ci` / `test`: Tooling, CI, or tests / 工程、CI 或测试

## Quality Gate Checklist / 质量门禁核对

- [ ] `pnpm gate` passes with zero errors (Biome, TypeScript, Design Hygiene, i18n, Wiki, Registry, Vitest + 36-combo WCAG, MV3 Build, Bundle Budget)
- [ ] `pnpm gate:visual` passes (required for UI / CSS / layout changes)
- [ ] `pnpm wiki:sync` run and affected `docs/wiki/topics/*.md` updated (if files, exports, store actions, keys, or budgets changed)
- [ ] Cold-start `< 16ms` Zero-FOUC & lazy-loading boundaries preserved (`public/boot.js` untouched or within budget; secondary UI uses `React.lazy()`)
- [ ] Minimal permissions preserved (`manifest.permissions` remains `["storage", "unlimitedStorage"]` only)

## Screenshots / Verification Notes (Optional)

<!-- Attach before/after screenshots for UI changes (Light & Dark, Zen / M3 / Mono if applicable). -->
