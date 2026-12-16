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
- **`update-checker.ts`**:
  - Compares installed extension version against `registry/version.json` to notify users of new releases without telemetry.

## 3. Static Registry Assets (`registry/`)

- `registry/catalog.json`: Master index of official sandboxed widgets.
- `registry/version.json`: Latest release version metadata.
- `registry/bing-daily.json` & `registry/wallpapers-curated.json`: Curated wallpaper feeds (auto-synced by `.github/workflows/sync-bing.yml`).
- `registry/widgets/*`: Official reference sandboxed widgets (`year-progress`, `github-repo-pulse`, `particle-clock`, `pixel-pomodoro`, `rss-reader`), each containing `manifest.json`, `index.html`, and bundled `omt-sdk.iife.js` (+ optional `omt-preset.css`).

## 4. Common Modification Recipes

- **Add or update an official marketplace widget**:
  1. Add/edit `registry/widgets/<id>/{manifest.json,index.html,...}` and register it in `registry/catalog.json`.
  2. Run `pnpm validate:registry` (`scripts/validate-registry.mjs`) to verify schema compliance, manifest parity, and HTTPS safety.
  3. Update `OFFLINE_FALLBACK_CATALOG` in `src/marketplace/registry-client.ts` if offline availability is desired.
