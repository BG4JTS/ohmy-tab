# OhMyTab Anti-Slop Audit — Project-Specific Targets & Calibration

This reference calibrates `anti-slop-audit` to OhMyTab's exact architecture so Phase 1 stays high-signal with minimal false positives.

---

## 1. Existing Gate Coverage vs. Anti-Slop Blind Spots

| Existing Gate (`pnpm gate`)   | Already Enforced                                                                                            | Remaining Blind Spot (Anti-Slop Focus)                                                                                                     |
| :---------------------------- | :---------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------- |
| Gate 1 (`pnpm check`)         | Biome format, recommended lint, import sort, static a11y                                                    | `biome-ignore` abuse, architectural bloat, empty `catch` semantics                                                                         |
| Gate 2 (`pnpm typecheck`)     | Strict TS 7 (`tsc --noEmit`)                                                                                | `as any`, `as unknown as`, `@ts-ignore`, `@ts-expect-error`                                                                                |
| Gate 3 & 7 (`pnpm test:run`)  | Unit tests pass + 36-combo WCAG AA matrix                                                                   | Fake tests, weak assertions, over-mocking, low mutation score                                                                              |
| Gate 5 (`pnpm audit:budget`)  | Bundle gzip budgets, known `FORBIDDEN_PRELOADS`, manifest perms/CSP                                         | Newly added heavy modules statically imported before joining `FORBIDDEN_PRELOADS`                                                          |
| Gate 6 (`pnpm audit:hygiene`) | Colors, `transition-all`, static widget IDs, z-index, `<= 400` lines on `src/{components,widgets}/**/*.tsx` | `> 400`-line `.ts` logic modules in `src/stores/`, `src/wallpapers/`, `src/storage/`, `src/widgets/declarative/`, `src/utils/`, `scripts/` |
| Gate 10 (`pnpm audit:wiki`)   | 100% file coverage in `docs/wiki/topics/`, 0 dead links, fresh `_generated/`                                | Semantic drift in `README*.md`, `AGENTS.md`, `prompts/**`, `PRIVACY.md`, wiki prose, and test names                                        |

---

## 2. StrykerJS Targeted Mutation Tiers

Never run StrykerJS un-scoped across all 258 files. Use tiered targeting:

### Tier 1 — Security & Data-Integrity Boundaries (Default in `stryker.config.json`)

| Source Module                                            | Primary Test Suite(s)                                     | Why Tier 1                                       |
| :------------------------------------------------------- | :-------------------------------------------------------- | :----------------------------------------------- |
| `src/themes/css-sanitizer.ts`                            | `tests/css-sanitizer.test.ts`                             | Prevents CSS injection & exfiltration            |
| `src/utils/safe-fetch.ts`                                | `tests/safe-fetch.test.ts`                                | SSRF/scheme/timeout/size guard for network calls |
| `src/utils/safe-math.ts`                                 | `tests/v02-utils.test.ts`                                 | Safe math expression parser (no `eval`)          |
| `src/widgets/declarative/expr-engine.ts`                 | `tests/declarative-expr.test.ts`                          | Untrusted expression evaluation boundary         |
| `src/widgets/sandbox/protocol.ts`                        | `tests/widget-sandbox-bridge.test.ts`                     | Iframe RPC message validation & nonce protocol   |
| `src/widgets/sandbox/host-bridge.ts`                     | `tests/widget-sandbox-bridge.test.ts`                     | Sandbox host permission & RPC enforcement        |
| `src/widgets/sandbox/capabilities/widget-fetch-proxy.ts` | `tests/widget-fetch-proxy.test.ts`                        | Sandboxed widget network capability proxy        |
| `src/schemas/dotfiles.ts`                                | `tests/dotfiles.test.ts`                                  | Settings import/export schema validation         |
| `src/stores/slices/desktop-widget-slice.ts`              | `tests/store-sync.test.ts`, `tests/desktop-media.test.ts` | Core desktop grid & widget state invariants      |

### Tier 2 — Binary Decoders, Codecs & Core Engines (Scoped / Deep Audit)

| Source Module                              | Primary Test Suite(s)                |
| :----------------------------------------- | :----------------------------------- |
| `src/wallpapers/pkg/lz4-decompress.ts`     | `tests/pkg-unpacker.test.ts`         |
| `src/wallpapers/pkg/pkg-unpacker.ts`       | `tests/pkg-unpacker.test.ts`         |
| `src/wallpapers/pkg/tex-decoder.ts`        | `tests/tex-decoder.test.ts`          |
| `src/wallpapers/pack-importer.ts`          | `tests/pack-importer.test.ts`        |
| `src/widgets/declarative/yaml-codec.ts`    | `tests/declarative-adapters.test.ts` |
| `src/widgets/declarative/data-pipeline.ts` | `tests/declarative-pipeline.test.ts` |
| `src/themes/m3-engine.ts`                  | `tests/themes.test.ts`               |
| `src/themes/contrast-advisor.ts`           | `tests/themes.test.ts`               |
| `src/themes/style-compiler.ts`             | `tests/style-compiler.test.ts`       |
| `src/marketplace/ota-manager.ts`           | `tests/ota-manager.test.ts`          |
| `src/marketplace/update-checker.ts`        | `tests/update-checker.test.ts`       |

Targeted run example:

```bash
pnpm audit:mutate -- -m "src/wallpapers/pkg/pkg-unpacker.ts,src/wallpapers/pkg/lz4-decompress.ts"
```

---

## 3. Oversized File Classification (`> 400` Lines)

- **Logic Monoliths (audit as P1 candidates for decomposition)**:
  Procedural engines, stores, importers, decoders, and pipelines (e.g., `scene-renderer.ts`, `pack-importer.ts`, `desktop-widget-slice.ts`, `data-pipeline.ts`, `tex-decoder.ts`, `wallpaper-db.ts`, `icon-uri.ts`, `safe-fetch.ts`, `bing-provider.ts`).
- **Static Data / Schema / Stylesheet Tables (triage as P2 or Verified Safe)**:
  Pure declarative defaults, catalogs, blueprint presets, i18n dictionaries, and global token CSS (e.g., `dotfiles-defaults.ts`, `core-blueprints.ts`, `official-blueprints.ts`, `globals.css`). Flag only if business logic has leaked into them.

---

## 4. Silent Failure Triage Calibration

- **High-Risk Zones (default P0/P1 if errors are swallowed silently)**:
  - `src/storage/wallpaper-db.ts` (IndexedDB/OPFS quota or corruption)
  - `src/stores/debounced-storage.ts` (L2 persistence loss)
  - `src/widgets/sandbox/host-bridge.ts` & `use-widget-sandbox-runtime.ts` (RPC security/lifecycle errors)
  - `src/wallpapers/pack-importer.ts` & `src/widgets/sandbox/widget-pack-importer.ts` (corrupt archive handling)
  - `src/marketplace/ota-manager.ts` & `registry-client.ts` (update verification errors)
- **Expected Defensive Resilience (verify intent before flagging)**:
  - `public/boot.js` (must never throw during synchronous `<head>` cold start)
  - Probing `localStorage` / `navigator.storage` / optional Chrome APIs with explicit fallback behavior and structured debug logging.

---

## 5. High-Risk Runtime Resource Surfaces

Prioritize manual inspection in Dimension 5 for:

1. **WebGL & Canvas**: `src/wallpapers/pkg/scene-renderer.ts`, `src/wallpapers/pkg/scene-particles.ts`, `src/components/LiveCanvasBackdrop.tsx`, `src/components/wallpaper/PkgSceneBackdrop.tsx`.
2. **Audio & Video & Blob URLs**: `src/components/BgmPlayer.tsx`, `src/utils/ambient-audio.ts`, `src/wallpapers/pack-audio-bridge.ts`, `src/components/wallpaper/ManagedBackdropVideo.tsx`, `src/components/wallpaper/use-backdrop-media.ts`.
3. **Iframe Sandboxes & RPC**: `public/pack-sandbox.html`, `public/widget-sandbox.html`, `src/components/wallpaper/PackSandboxBackdrop.tsx`, `src/widgets/sandbox/WidgetSandboxHost.tsx`, `src/widgets/sandbox/host-bridge.ts`, `src/widgets/sandbox/use-widget-sandbox-runtime.ts`.
4. **Global Listeners & Timers**: `src/hooks/use-newtab-shortcuts.ts`, `src/hooks/use-showcase-mode.ts`, `src/widgets/clock/ClockWidget.tsx`, `src/stores/debounced-storage.ts`.
