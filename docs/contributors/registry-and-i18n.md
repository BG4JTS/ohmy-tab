---

title: Registry & i18n Contribution Guide
description: Submit zero-code theme presets, curated wallpapers, community widgets, and new language packs to OhMyTab.
---

# Registry & i18n Contribution Guide

> **Full Chinese Guide Available**: The complete, up-to-date guide is currently maintained in Simplified Chinese: [市场投稿与多语言翻译指南 (ZH)](../zh/contributors/registry-and-i18n.md). Translation PRs are welcome!

## Key Topics Covered

- **Zero-code L0 submissions**: Contributing theme seeds and workspace templates in `registry/presets.json`, plus properly attributed curated wallpapers in `registry/wallpapers-curated.json`.
- **Community widget listing**: Registering declarative blueprints and Manifest v2 sandbox widgets in `registry/catalog.json`, validated by `pnpm validate:registry` (`scripts/validate-registry.mjs`).
- **Adding new locales**: Scaffolding via `pnpm new:locale <lang>`, registering in `src/i18n/registry.ts` and `src/i18n/runtime.ts`, and understanding the 9 namespaces (`core` strict budget: max 80 keys / 4.5 KB raw + 8 lazy namespaces).
- **i18n audit workflow**: Using `pnpm audit:i18n`, `--fix`, and `--strict-todo` (`scripts/i18n-audit-gate.mjs`).

See also [CONTRIBUTING.md](../../CONTRIBUTING.md) and [good-first-issues.md](../good-first-issues.md).
