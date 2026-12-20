---

id: wiki.marketplace-and-registry
title: Online Marketplace Registry & Update Checker
summary: Static GitHub Pages marketplace registry, Valibot manifest/catalog validation, CDN fallback + offline catalog, update checker, and official sandboxed widgets.
covers:

- src/marketplace/**

---

# Online Marketplace Registry & Update Checker

## 1. Architecture Overview

OhMyTab uses a **zero-backend static registry** hosted via GitHub Pages / jsDelivr CDN, validated at both CI time (`scripts/validate-registry.mjs`) and runtime (`src/marketplace/registry-schema.ts`).

```mermaid
flowchart LR
    Reg["registry/<br/>catalog.json · version.json · bing-daily.json · wallpapers-curated.json · widgets/*"]
    Pages[".github/workflows/deploy-pages.yml<br/>& sync-bing.yml"]
    Client["src/marketplace/registry-client.ts<br/>(CDN fallback + 6h cache + offline fallback)"]
    Schema["src/marketplace/registry-schema.ts<br/>(Valibot + prototype pollution guard)"]
    Updater["src/marketplace/update-checker.ts"]

    Reg --> Pages
    Pages -->|"HTTPS JSON"| Client
    Client --> Schema
    Pages -->|"version.json"| Updater
```

## 2. Core Modules (`src/marketplace/`)

- **`registry-schema.ts`**:
  - `Valibot` schemas for `SandboxedWidgetManifestSchema` (`schemaVersion: 2`), `OnlineRegistryCatalogSchema`, `WidgetConfigFieldSchema`, `isSafeHttpsUrl`, and `hasPrototypePollutionKey`.
  - Enforces strict permission declarations (`permissions.storage: boolean`, `permissions.domains: string[]`) and valid tile sizes (`2x1`, `2x2`, `4x2`, `4x3`).
- **`registry-client.ts`**:
  - Fetches `catalog.json` from configured `registryBaseUrl` or `DEFAULT_REGISTRY_CDNS` with ETag / 6-hour local cache (`omt:cache:registry-catalog:v2`).
  - Ships `OFFLINE_FALLBACK_CATALOG` so the Marketplace tab remains functional completely offline.
- **`ota-schema.ts` & `ota-manager.ts`**:
  - Store-Safe declarative content OTA engine (pure JSON, zero remote code execution).
  - Fetches `ota-manifest.json` with ETag `If-None-Match` / 304 checks (5h TTL, jsDelivr primary + GitHub Pages backup) and selectively refreshes `catalog.json`, `presets.json`, and `runtime-config.json` only when revisions advance.
  - Valibot + prototype-pollution guard rolls back cleanly to previous L2 cache on any bad payload.
  - Hot-updates installed declarative widget specs when semver versions increase while strictly preserving user `config` and `local-kv` data, emitting `omt:ota-updated`.
- **`update-checker.ts`**:
  - Supports `version.json` `schemaVersion: 1 | 2` with per-channel status (`edge`, `chrome`, `github`) and optional bilingual announcements.
  - Detects runtime channel (`detectRuntimeChannel()`) and surfaces `edge-reviewing` / `chrome-store` / `github-release` update advice.

## 3. Static Registry Assets (`registry/`)

- `registry/ota-manifest.json`: Master OTA revision manifest for `catalog`, `presets`, `runtimeConfig`, and `version`.
- `registry/catalog.json`: Master index of 21 official declarative widgets (utility, news, developer, and interactive fun widgets) + sandboxed reference widgets + curated apps.
- `registry/presets.json`: OTA theme color seeds and curated workspace templates.
- `registry/runtime-config.json`: Hot-swappable public mirror endpoints (`rsshub`, `dailyHot`, `newsNow`, `iconCdn`), recommended search engines, and fallback quotes.
- `registry/version.json`: Release version metadata (`schemaVersion: 2`) with channel statuses (`edge`, `chrome`, `github`) and optional announcements.
- `registry/bing-daily.json` & `registry/wallpapers-curated.json`: Curated wallpaper feeds (auto-synced by `.github/workflows/sync-bing.yml`).
- `registry/blueprints/*.yaml`: YAML blueprint sources for official declarative widgets (including `daily-fortune`, `meal-decider`, `holiday-countdown`, and `daily-fun-fact`).
- `registry/widgets/*`: Official reference sandboxed widgets (`year-progress`, `github-repo-pulse`, `particle-clock`, `pixel-pomodoro`, `rss-reader`), each containing `manifest.json`, `index.html`, and bundled `omt-sdk.iife.js` (+ optional `omt-preset.css`).

## 4. Common Modification Recipes

- **Add or update an official marketplace widget**:
  1. Add/edit `registry/widgets/<id>/{manifest.json,index.html,...}` and register it in `registry/catalog.json`.
  2. Run `pnpm validate:registry` (`scripts/validate-registry.mjs`) to verify schema compliance, manifest parity, and HTTPS safety.
  3. Update `OFFLINE_FALLBACK_CATALOG` in `src/marketplace/registry-client.ts` if offline availability is desired.
