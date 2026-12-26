---

id: wiki.build-testing-and-gates
title: Build Pipeline, Testing & 10-Layer Quality Gates
summary: WXT MV3 build & Phosphor icon pruning, Vitest unit/WCAG tests, Playwright visual/geometry audits, scripts/, Lefthook git hooks, and GitHub Actions CI.
covers:

- scripts/**

---

# Build Pipeline, Testing & 10-Layer Quality Gates

## 1. Build System (`wxt.config.ts`)

- Targets Chromium MV3 for both Chrome (`pnpm build` -> `.output/chrome-mv3`) and MS Edge (`pnpm build:edge` -> `.output/edge-mv3`).
- Supports dual-profile builds via `OMT_BUILD_PROFILE=store | full` (`__OMT_STORE_BUILD__`). `store` builds (`pnpm build:store` / `pnpm build:edge:store`) remove `'unsafe-eval'` from `content_security_policy.sandbox`, exclude `widget-sandbox.html`, and gate JS sandbox execution paths for store compliance.
- Declares `manifest.permissions: ['storage', 'unlimitedStorage']`, `optional_permissions: ['bookmarks', 'topSites', 'favicon']`, `default_locale: 'en'` (`public/_locales/{en,zh_CN}/messages.json`), and `sandbox.pages: ['pack-sandbox.html', 'widget-sandbox.html']` (full profile) with strict null-origin CSP.
- **Custom Vite Plugin (`scanUsedPhosphorWeights` + `prunePhosphorDefModule`)**: Statically scans `src/` for `@phosphor-icons/react` imports and strips unused icon weights at build time to keep bundle size within budget.

## 2. Quality Gate Ladder (`pnpm gate` & `pnpm gate:visual`)

See `docs/wiki/_generated/gates-and-scripts.md` for exact current thresholds and `package.json` commands.

| Gate           | Command / Script                                           | What It Enforces                                                                                                                                                 |
| :------------- | :--------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Gate 1**     | `pnpm check` (`biome.json`)                                | Formatting, lint, import sorting, and static a11y rules                                                                                                          |
| **Gate 2**     | `pnpm typecheck` (`tsconfig.json`)                         | Strict TypeScript compilation (`tsc --noEmit`)                                                                                                                   |
| **Gate 3 & 7** | `pnpm test:run` (`vitest.config.ts`)                       | Unit/component tests (`tests/*.test.ts(x)`) + 36-combo WCAG AA contrast matrix (`tests/themes.test.ts`)                                                          |
| **Gate 4**     | `pnpm build` / `pnpm build:edge`                           | WXT Chromium & Edge MV3 production builds                                                                                                                        |
| **Gate 5**     | `pnpm audit:budget` (`scripts/quality-gate.mjs`)           | Gzip bundle budgets, `boot.js` raw size, forbidden cold-start preloads, zero default sensitive permissions, MV3 sandbox CSP                                      |
| **Gate 6**     | `pnpm audit:hygiene` (`scripts/design-hygiene-gate.mjs`)   | Zero hardcoded hex/rgb/hsl colors in UI dirs, zero `transition-all`, zero static `id="omt-..."` in widgets, zero arbitrary z-index, `<= 400` lines per component |
| **i18n Gate**  | `pnpm audit:i18n` (`scripts/i18n-audit-gate.mjs`)          | 5 static i18n checks: `key-parity`, `placeholder-parity`, `dead-key-scan`, `core-budget` (`<= 80` keys / `<= 4.5 KB`), and `no-eager-all-locales`                |
| **Registry**   | `pnpm validate:registry` (`scripts/validate-registry.mjs`) | Schema & integrity validation for `registry/*.json` and `registry/widgets/*`                                                                                     |
| **Gate 8 & 9** | `pnpm gate:visual` (`e2e/*.spec.ts`)                       | Real Chromium Playwright zero-overlap / no-crush / hit-test audit (`e2e/layout-audit.spec.ts`), visual snapshots & Axe A11y (`e2e/visual-a11y.spec.ts`)          |
| **Gate 10**    | `pnpm audit:wiki` (`scripts/wiki-audit-gate.mjs`)          | 100% source coverage in `docs/wiki/topics/`, 0 dead links/phantom paths, 0 internal-plan/local-path leaks, up-to-date `docs/wiki/_generated/`                    |

## 3. Automation Hooks & CI

- **`lefthook.yml`**:
  - `pre-commit`: `pnpm check`, `pnpm typecheck`, `pnpm audit:wiki`
  - `commit-msg`: `node scripts/validate-commit-msg.mjs` (Conventional Commits)
  - `pre-push`: `pnpm test:run` + wiki semantic drift advisory
- **`.github/workflows/ci.yml`**: Runs Gates 1–7, Registry validation, Gate 10 Wiki audit, Chrome + Edge MV3 builds, and Playwright Gates 8–9 on every push/PR to `main`.

## 4. Utility Scripts (`scripts/`)

- `scripts/smart-gate.mjs`: Risk-tiered, diff-aware quality gate router (`pnpm gate:smart`, supports `--dry-run`, `--base <ref>`, `--files <csv>`, `--full`, `--visual`) mapping changed paths to T0–T3 verification sets.
- `scripts/i18n-audit-gate.mjs`: Static 5-check i18n audit gate (`pnpm audit:i18n`).
- `scripts/wiki-sync.mjs`: Zero-dependency static extractor generating `docs/wiki/_generated/*.md` (`pnpm wiki:sync`, supports `--check`).
- `scripts/wiki-audit-gate.mjs`: Gate 10 anti-drift & privacy audit (`pnpm audit:wiki`, supports `--diff-base <ref>` / `--staged`).
- `scripts/generate-icons.mjs`: Generates extension icons (`public/icon/{16,32,48,128}.png`).
- `scripts/validate-commit-msg.mjs`: Enforces Conventional Commit message format.
