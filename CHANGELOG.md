# Changelog

All notable changes to OhMyTab are documented in this file.
Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), versioning follows [Semantic Versioning](https://semver.org/).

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
