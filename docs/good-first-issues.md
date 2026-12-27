# Good First Issues — Tiered Backlog (`L0` / `L1` / `L2`)

> Curated, self-contained starter tasks for new contributors. Every item names the **exact 1–2 files to touch** and the **single verification command** to run.

---

## `good-first-issue:L0` — Zero-Setup Web Edits (~5 min)

No local environment required — click **Edit** on GitHub and open a PR.

| Task                                                                                   | Files to Edit (1–2 max)                                       | Verification                                     |
| :------------------------------------------------------------------------------------- | :------------------------------------------------------------ | :----------------------------------------------- |
| Add a seasonal or nature **theme seed preset** (`themeSeeds` entry)                    | `registry/presets.json`                                       | `pnpm validate:registry` (CI runs automatically) |
| Add a curated **workspace template** combining existing widgets (`workspaceTemplates`) | `registry/presets.json`                                       | `pnpm validate:registry`                         |
| Add a high-resolution, free-to-use **curated wallpaper** entry                         | `registry/wallpapers-curated.json`                            | `pnpm validate:registry`                         |
| Fix typos, clarify phrasing, or add a missing translation key                          | `src/i18n/locales/en-US/*.ts` & `src/i18n/locales/zh-CN/*.ts` | `pnpm audit:i18n`                                |

## `good-first-issue:L1` — Ecosystem & Blueprint Content (15–30 min)

Run `pnpm new:blueprint <id>` or `pnpm new:widget <id> --single` to scaffold instantly.

| Task                                                                                 | Files to Edit (1–2 max)                                              | Verification                         |
| :----------------------------------------------------------------------------------- | :------------------------------------------------------------------- | :----------------------------------- |
| Create a **Water Intake Counter** declarative widget (`local-kv` + `+250ml` button)  | `registry/blueprints/water-tracker.yaml`, `registry/catalog.json`    | `pnpm validate:registry`             |
| Create a **Reading Progress** declarative widget (`progress` block + `local-kv`)     | `registry/blueprints/reading-progress.yaml`, `registry/catalog.json` | `pnpm validate:registry`             |
| Create a **Quick Breathing Timer** single-file `.js` widget (`// ==OhMyTabWidget==`) | `examples/single-file-widget/` (or submit via Community Issue form)  | Import directly into OhMyTab sandbox |
| Add a new starter snippet to the online **Widget Playground**                        | `site/src/components/playground-templates.ts`                        | `pnpm site:build`                    |

## `good-first-issue:L2` — Scoped UI, Tests & Accessibility (1–2 hrs)

Requires `Node.js >= 20` and `pnpm`. Run `pnpm fix && pnpm gate:smart` before pushing.

| Task                                                                          | Files to Edit (1–2 max)                                             | Verification                                 |
| :---------------------------------------------------------------------------- | :------------------------------------------------------------------ | :------------------------------------------- |
| Add unit tests for `registry-share.ts` URL generation & truncation            | `src/marketplace/registry-share.ts`, `tests/registry-share.test.ts` | `pnpm test:run tests/registry-share.test.ts` |
| Audit keyboard focus rings inside `DeclarativeEditorModal` buttons            | `src/components/store/DeclarativeEditorModal.tsx`                   | `pnpm gate:smart`                            |
| Add a new starter **locale pack** scaffold guide or community translation     | `public/_locales/<lang>/messages.json`, `src/i18n/registry.ts`      | `pnpm audit:i18n`                            |
| Improve responsive spacing of `WidgetPlaygroundSection` on mobile (`< 640px`) | `site/src/components/WidgetPlaygroundSection.tsx`                   | `pnpm site:build`                            |

---

### How to Claim a Task

1. Comment on the matching GitHub Issue (or open one using the **Community Registry Contribution** template).
2. Keep the PR focused on the listed 1–2 files — CI's `smart-gate` automatically selects only the checks your diff needs.
3. Need help? Ask in [GitHub Discussions](https://github.com/BG4JTS/ohmy-tab/discussions).
