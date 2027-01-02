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
- Published official store listings (Full edition): Chrome Web Store (`miikiiikflnppfcmegijpijmkefaogfe`: `https://chromewebstore.google.com/detail/ohmytab/miikiiikflnppfcmegijpijmkefaogfe`) and Microsoft Edge Add-ons (`loificcpdpeijdiobkndeajbemeegkka`: `https://microsoftedge.microsoft.com/addons/detail/ohmytab/loificcpdpeijdiobkndeajbemeegkka`).
- CI/CD builds, audits, and packages **full** Chrome & Edge builds exclusively (the separate store-only edition has been retired; both official stores distribute the Full edition).
- Declares `manifest.permissions: ['storage', 'unlimitedStorage']`, `optional_permissions: ['bookmarks', 'topSites', 'favicon']`, `default_locale: 'en'` (`public/_locales/{en,zh_CN}/messages.json`), and `sandbox.pages: ['pack-sandbox.html', 'widget-sandbox.html']` (full profile) with strict null-origin CSP.
- **Custom Vite Plugin (`scanUsedPhosphorWeights` + `prunePhosphorDefModule`) & Icon Chunking**: Statically scans `src/` for `@phosphor-icons/react` imports (resolving literal ternaries, stripping comments/strings/JSX text before non-JSX reference checks, and honoring `PHOSPHOR_DYNAMIC_FILE_WEIGHTS` overrides) to strip unused SVG weights at build time. `scanColdStartPhosphorIcons` traces static imports from `src/entrypoints/newtab/main.tsx` (excluding dynamic `import()` edges) so `manualChunks` splits cold-start icons and `@phosphor-icons/react/dist/lib/` into `icons-core` while consolidating secondary icons into `icons-secondary` (excluded from `newtab.html` `modulepreload`). Tailwind v4 is scoped via `@import "tailwindcss" source("../");` in `src/styles/globals.css`.

## 2. Quality Gate Ladder (`pnpm gate` & `pnpm gate:visual`)

See `docs/wiki/_generated/gates-and-scripts.md` for exact current thresholds and `package.json` commands.

| Gate           | Command / Script                                           | What It Enforces                                                                                                                                                                                                 |
| :------------- | :--------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Gate 1**     | `pnpm check` (`biome.json`)                                | Formatting, lint, import sorting, and static a11y rules                                                                                                                                                          |
| **Gate 2**     | `pnpm typecheck` (`tsconfig.json`)                         | Strict TypeScript compilation (`tsc --noEmit`)                                                                                                                                                                   |
| **Gate 3 & 7** | `pnpm test:run` (`vitest.config.ts`)                       | Unit/component tests (`tests/*.test.ts(x)`) + 36-combo WCAG AA contrast matrix (`tests/themes.test.ts`)                                                                                                          |
| **Gate 4**     | `pnpm build` / `pnpm build:edge`                           | WXT Chromium & Edge MV3 production builds                                                                                                                                                                        |
| **Gate 5**     | `pnpm audit:budget` (`scripts/quality-gate.mjs`)           | Gzip bundle budgets, cold-start preload total gzip budget (`newtab.html` scripts/modulepreload/css), `boot.js` raw size, forbidden cold-start preloads, zero default sensitive permissions, MV3 sandbox CSP      |
| **Gate 6**     | `pnpm audit:hygiene` (`scripts/design-hygiene-gate.mjs`)   | Zero hardcoded hex/rgb/hsl colors in UI dirs, zero `transition-all`, zero static `id="omt-..."` in widgets, zero arbitrary z-index, `<= 400` lines per component                                                 |
| **i18n Gate**  | `pnpm audit:i18n` (`scripts/i18n-audit-gate.mjs`)          | 5 static i18n checks: `key-parity`, `placeholder-parity`, `dead-key-scan`, `core-budget` (`<= 80` keys / `<= 4.5 KB`), and `no-eager-all-locales`                                                                |
| **Registry**   | `pnpm validate:registry` (`scripts/validate-registry.mjs`) | Schema & integrity validation for `registry/*.json` and `registry/widgets/*`                                                                                                                                     |
| **Gate 8 & 9** | `pnpm gate:visual` (`e2e/*.spec.ts`)                       | Real Chromium Playwright zero-overlap / no-crush / hit-test audit (`e2e/layout-audit.spec.ts`), cold-start/drag perf budget (`e2e/perf-budget.spec.ts`), visual snapshots & Axe A11y (`e2e/visual-a11y.spec.ts`) |
| **Gate 10**    | `pnpm audit:wiki` (`scripts/wiki-audit-gate.mjs`)          | 100% source coverage in `docs/wiki/topics/`, 0 dead links/phantom paths, 0 internal-plan/local-path leaks, up-to-date `docs/wiki/_generated/`                                                                    |

## 3. Automation Hooks & CI

- **`lefthook.yml`**:
  - `pre-commit`: `pnpm exec biome check --staged` (fast staged-only lint & format)
  - `commit-msg`: `node scripts/validate-commit-msg.mjs` (Conventional Commits)
  - `pre-push`: `pnpm gate:smart` (diff-aware routing across T0–T3)
- **`.github/workflows/ci.yml`**: Runs `node scripts/smart-gate.mjs` (T0–T3 diff-aware routing against PR base / push `before`, fail-closed to T3 when git base is unavailable or `.github/workflows/ci.yml` changes) with concurrency cancellation, optional manual `full` dispatch (`--full`), and a friendly `if: failure()` Job Summary detecting stale `docs/wiki/_generated/`.
- **`.github/workflows/release.yml`**: Runs static/unit gates (1, 2, 3, 6, 7, 10, i18n, registry), packages Chrome full / Edge full zips once each (auditing the Chrome full `.output/` artifact via `audit:budget`), publishes the GitHub Release, and optionally uploads & auto-submits non-prerelease tags to Microsoft Edge Add-ons Publish API v1.1 and Chrome Web Store Publish API v2 (`DEFAULT_PUBLISH`).
- **`.github/workflows/deploy-pages.yml`**: Validates the registry, builds `site/`, assembles `_site`, and deploys to GitHub Pages (skipping failed `Sync Bing` `workflow_run` completions).

## 4. Utility Scripts (`scripts/`)

- `scripts/lib/gate-reporter.mjs`: Shared mentor-style 4-section (`WHERE` / `WHY` / `HOW` / `FIX`) diagnostic formatter and `Next Steps` summary helper used across quality gates.
- `scripts/new-blueprint.mjs`: Scaffolds an offline declarative YAML widget (`registry/blueprints/<id>.yaml`), appends it to `registry/catalog.json`, and runs `validate-registry.mjs` (`pnpm new:blueprint <id>`).
- `scripts/new-widget.mjs`: Scaffolds a sandboxed widget as a single-file `.js` (`--single`) or multi-file pack (`--pack`, bundling `omt-sdk.iife.js` + `omt-preset.css`) (`pnpm new:widget <id>`).
- `scripts/new-locale.mjs`: Copies `src/i18n/locales/en-US/` into a new BCP-47 locale directory with rewritten export prefixes and prints registration instructions (`pnpm new:locale <lang>`).
- `scripts/smart-gate.mjs`: Risk-tiered, diff-aware quality gate router (`pnpm gate:smart`, supports `--dry-run`, `--base <ref>`, `--files <csv>`, `--full`, `--visual`) mapping changed paths to T0–T3 verification sets, printing auto-fix vs manual `Next Steps` on failure.
- `scripts/i18n-audit-gate.mjs`: Static 5-check i18n audit gate (`pnpm audit:i18n`, supports `--fix` to insert `TODO:` placeholders for missing non-base locale keys).
- `scripts/wiki-sync.mjs`: Zero-dependency static extractor generating `docs/wiki/_generated/*.md` (`pnpm wiki:sync`, supports `--check`).
- `scripts/wiki-audit-gate.mjs`: Gate 10 anti-drift & privacy audit (`pnpm audit:wiki`, supports `--diff-base <ref>` / `--staged` / `--fix`).
- `scripts/generate-icons.mjs`: Generates extension icons (`public/icon/{16,32,48,128}.png`).
- `scripts/validate-commit-msg.mjs`: Enforces Conventional Commit message format with rewrite suggestions and type cheatsheet.
