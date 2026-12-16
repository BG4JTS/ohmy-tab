---

id: wiki.state-and-storage
title: State Management, Dotfiles Schema & 3-Tier Storage
summary: L1/L2/L3 storage hierarchy, Zustand stores with atomic selectors, debounced cross-tab sync, Valibot Dotfiles schema, and OPFS/IndexedDB media storage.
covers:

- src/stores/**
- src/schemas/**
- src/storage/**

---

# State Management, Dotfiles Schema & 3-Tier Storage

## 1. Three-Tier Storage Architecture

```mermaid
flowchart TB
    L1["L1: localStorage<br/>omt:l1:theme-snapshot, omt:l1:locale<br/>Sync <1ms read by public/boot.js"]
    L2["L2: browser.storage.local<br/>omt:l2:settings (debounced 300ms + cross-tab sync)<br/>Widget sandbox storage & API keys"]
    L3["L3: IndexedDB (omt-media-db) + OPFS<br/>Local images/videos (>2MB -> OPFS) & wallpaper pack files"]

    L2 -->|"Sync snapshot on theme/locale write"| L1
    L2 -->|"References media/pack IDs"| L3
```

## 2. Zustand Stores (`src/stores/`)

- **Mandatory Rule**: Always subscribe with narrow atomic selectors (`useSettingsStore((s) => s.theme.paradigm)`). Never call `useSettingsStore()` without a selector.
- **`src/stores/use-settings-store.ts`**:
  - Primary persisted store (`L2_STORAGE_KEY = 'omt:l2:settings'`), extending `OhMyTabDotfiles`.
  - Uses `createDebouncedStorage(300)` and `subscribeCrossTabStorage` from `src/stores/debounced-storage.ts` so multiple open New Tab pages stay synchronized without thrashing disk I/O.
  - Exposes `flushSettingsStorage()` for deterministic test/export flushes.
  - Theme mutations automatically call `applyAndPersistTheme(...)` to update DOM CSS variables and the L1 boot snapshot.
  - Sanitizes `WidgetInstanceConfig` against prototype pollution keys (`__proto__`, `constructor`, `prototype`) and enforces string/entry limits.
- **`src/stores/use-wallpaper-preview-store.ts`**:
  - Ephemeral (non-persisted) preview state while browsing wallpapers in `WallpaperGalleryModal` / `WallpaperPreviewBar`.
- **`src/stores/use-debug-store.ts`**:
  - Ephemeral runtime diagnostics state (enabled flag, ring-buffered log entries) powering `DebugInspector`.

## 3. Dotfiles Schema & Validation (`src/schemas/`)

- **`src/schemas/dotfiles-defaults.ts`**:
  - Pure TypeScript types, URL/template safety guards (`isSafeHttpUrl`, `isSafeHttpsUrl`, `isSafeSearchTemplate`), default desktop layout (`DEFAULT_DESKTOP_ITEMS`), and `DEFAULT_DOTFILES`.
  - Single source of truth for `desktopItems` (no legacy migration shims).
- **`src/schemas/dotfiles.ts`**:
  - Full `Valibot` runtime schema (`OhMyTabDotfilesSchema`) validating every imported JSON or `omt2:` Base64URL share code.
  - Rejects unsafe URL schemes (`javascript:`, `vbscript:`, `data:text/html`), oversized CSS (`> 16384` chars), invalid hex colors, and prototype pollution keys.

## 4. L3 Local Media & Pack Storage (`src/storage/wallpaper-db.ts`)

- Database: IndexedDB `omt-media-db` (v2) with three object stores:
  - `wallpapers` (binary blobs for media `<= 2MB` or when OPFS is unavailable)
  - `library_meta` (`LocalWallpaperMeta` records keyed by `id`)
  - `pack_files` (extracted file buffers for local web/scene wallpaper packs)
- **OPFS Offloading**: Media blobs larger than `OPFS_SIZE_THRESHOLD_BYTES` (`2 MB`) are stored in Origin Private File System when supported, keeping IndexedDB lean.

## 5. Common Modification Recipes

- **Add a new persisted user setting**:
  1. Add the type and default value in `src/schemas/dotfiles-defaults.ts`.
  2. Add the corresponding `Valibot` field in `src/schemas/dotfiles.ts` (use `v.optional(..., defaultVal)` for backward-compatible dotfiles parsing).
  3. Add the action to `SettingsState` and implementation in `src/stores/use-settings-store.ts`.
  4. Run `pnpm wiki:sync && pnpm test:run`.
- **Add a new L1/L2 storage key**: Prefix with `omt:l1:` / `omt:l2:` / `omt:cache:` so `scripts/wiki-sync.mjs` automatically tracks it in `docs/wiki/_generated/runtime-contracts.md`.
