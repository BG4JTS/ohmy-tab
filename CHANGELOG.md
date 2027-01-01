# Changelog

All notable changes to OhMyTab are documented in this file.
Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versioning follows [Semantic Versioning](https://semver.org/).

## [1.1.2] - 2027-01-01

### Added

- **Store Auto-Update & User Controls:** Added Chrome Web Store / Edge Add-ons auto-update badge and local user-controlled preference toggles (`autoShowWhatsNew` and `autoCheckUpdates`) in **Help Center → Feedback & About**.
- **Automatic What's New After Update:** Automatically opens **Help Center → Feedback & About** with a What's New banner and release notes link when a newer extension version is detected on boot (respecting the user's `autoShowWhatsNew` toggle).
- **OTA Emergency Security Notice Banner:** Extended `version.json` `announcement` schema with optional `severity` (`info` | `warning` | `critical`), `maxAffectedVersion`, `actionUrl`, and `actionLabel` fields, plus `EmergencyNoticeBanner` for timely security advisories via the existing Store-Safe OTA channel.

## [1.1.1] - 2027-01-01

### Added

- **OTA Update Notice Banner:** Added an in-app update notice banner alongside the OTA probing/304 cache fix.
- **Docs Portal & Tooling ("Tomes & Trails"):** Added the human-facing bilingual docs hub, user & contributor guides, Help Center and official site portal links, public docs CI audit, `docs:sync` script, and three-track Chinese guide reorganization.

### Fixed

- **Security Hardening (Batch 1):** Enforced LZ4/TEX bounds checks and Zip Slip guards, made declarative domains fail-closed with sanitized block `className`s, validated `safeFetch` redirects per hop using `redirect: manual`, and hardened sandbox CSP, comment-safe head injection, and relay allowlists.
- **UI, Storage & Theme Stability (Batches 2–4):** Added LIFO overlay stack, IME composition guards, and safe-style `baseTokens`; introduced serial write queue, quota signal, L3 CSS rollback, and tile `ErrorBoundary`; preserved M3/mono zero-blur, opacity guards, shortcut defaults, and drag stability.
- **OTA Probing & 304 Cache:** Fixed OTA manifest probing cache and HTTP `304` handling bugs.
- **CI Workflows:** Fixed Edge Add-ons API upload, `bing-daily` branch sync, and dev dependency overrides.

## [1.1.0] - 2026-12-27

### Added

- **Store-Safe Declarative OTA Engine:** Added `ota-manager.ts`, `ota-schema.ts`, `registry/ota-manifest.json`, `presets.json`, and `runtime-config.json` with ETag 304 caching and channel-aware (`chrome` / `edge` / `github`) update checks.
- **Declarative Engine Expansion & 14 Registry Widgets:** Added `system-sources.ts`, new blueprints (`daily-fortune`, `daily-fun-fact`, `holiday-countdown`, `meal-decider`), and expanded `registry/catalog.json`.
- **Official Homepage & Chrome Web Store Listing:** Launched the `site/` homepage assembled via GitHub Pages with kinetic keyword sweeps and spotlight scan hierarchy, and published the Chrome Web Store Full listing.
- **AI Diagnostics Feedback & Contributor Onboarding:** Added bilingual AI feedback interview prompt generator, structured `omt-feedback` diagnostics card, quick feedback links, `CONTRIBUTING.md`, `docs/WIDGET-SDK.md`, `docs/good-first-issues.md`, starter examples, `.devcontainer`, and `new:blueprint` / `new:widget` / `new:locale` scaffolders.
- **Audit & Smart Gate Tooling:** Added risk-tiered `smart-gate.mjs`, `knip`, `stryker`, `anti-slop-audit`, `e2e/perf-budget.spec.ts`, and `i18n --strict-todo` enforcement.

### Changed

- **Cold-Start & Bundle Optimization ("Swift & Still"):** Trimmed cold-start `modulepreload` leaks (`core-blueprints`, `registry-schema`, `wallpaper-db`, `opfs-idb-helpers`), deduplicated L1 theme writes, lazy-split config/drawer/modal tabs, and consolidated 42 Phosphor icon chunks into `icons-core` and `icons-secondary`.
- **Runtime Performance:** Eliminated per-frame `getComputedStyle` in `LiveCanvasBackdrop`, batched particle draw calls, memoized `DesktopGridTile`, cached FLIP `DOMRect`s, paused hidden clock timers, and added bounded LRU + in-flight dedup + KV caching in `data-pipeline`.
- **Release & CI Workflows:** Adopted `smart-gate` in CI, dropped store-lite CI builds in favor of Full packages across GitHub/Chrome/Edge, and added Dependabot and optional Edge Add-ons Publish API upload.
- **Codebase Cleanup & Test Coverage:** Deduplicated storage/pack helpers, pruned dead exports and type escapes, fixed doc drift, and closed sandbox/core coverage gaps (`host-bridge.ts`, `protocol.ts`, `lz4-decompress`, `tex-decoder`, `yaml-codec`, `contrast-advisor`, `pack-importer`).

### Fixed

- **Security Hardening:** Added iframe `sandbox`, CSP meta, `ev.source` checks, and cleanup in `pack-sandbox.html` and `widget-sandbox.html` / `js-widget-parser.ts`; switched `css-sanitizer.ts` `url()` / `image-set()` to an allowlist with backslash-escape decoding; routed registry and OTA fetches through `safeFetch` with timeout and size caps; hardened pack path traversal checks with OPFS rollback.
- **Resource Leaks & Sandbox Races:** Resolved resource leaks, sandbox race conditions, and silent failure paths identified in the self-audit.
- **Showcase Quick-Look:** Kept Showcase quick-look active on `Space` key repeat (#2).
- **Accessibility & E2E Visual Gate:** Added missing `aria-label`s to `CountdownViewBlock` inputs, optimized `LiveClockBlock` visibility/formatters, hardened issue URLs and playground CSP, and restored Playwright visual gate passing 37/37.

## [1.0.0] - 2026-12-19

### Added

- **Multi-Paradigm Design System:** Complete `zen-bento` (default), `material-you-m3` (HCT tonal engine via `@material/material-color-utilities`), and `terminal-mono` design paradigms verified across 36 WCAG AA combinations.
- **3-Layer Style Studio:** L1 Style Lab visual sliders, L2 click-to-style inspector (`data-omt-part`), L3 Pro CSS Studio with safe-style recovery (`Alt+Shift+0`), and `omt-style1:` shareable style packs.
- **Wallpaper Engine 3.0:** 7 backdrop engines including native `.pkg` 2D Scene WebGL2 renderer, local HTML/video dynamic packs (`pack-sandbox.html`), 7 generative live canvases, Light/Dark scene linking, Showcase Mode, and online wallpaper galleries.
- **Bento Workspace & OmniBar 2.0:** Pointer + FLIP drag-and-drop grid, dual-axis `@container` widget tiles, customizable floating dock, Zen Focus Mode (`Alt+Z`), command palette (`>`), inline CSP-safe calculator (`=`), and live query suggestions.
- **Declarative Widget Engine & Ecosystem Adapters:** 9 core offline blueprints, zero-`eval` runtime supporting 7 data pipelines, YAML/JSON blueprint editor, and Glance / Homepage / Adaptive Cards / RSS-OPML adapters.
- **Onboarding, Help Center & Zero-Telemetry Feedback:** 3-step non-blocking setup modal, `data-omt-part` spotlight tour, 4-tab Help Center (`?`) with live optional-permission viewer/revoker, and sanitized diagnostics export.
- **Store-Safe Dual-Profile Build (`OMT_BUILD_PROFILE=store | full`):** Store builds remove `'unsafe-eval'` and `widget-sandbox.html` for full Chrome Web Store & Microsoft Edge Add-ons MV3 compliance; full developer JS sandbox remains available in GitHub sideload builds.
- **Bilingual Store Metadata & Privacy Policy:** Added `public/_locales/{en,zh_CN}/messages.json`, `homepage_url`, and bilingual `PRIVACY.md` deployed via GitHub Pages.
- **10-Layer Quality Gates:** Automated Biome, strict TypeScript, design hygiene, i18n parity/budget, wiki coverage, registry validation, Vitest + WCAG matrix, MV3 bundle/security audits (full & store), and Playwright geometry/a11y checks.
