---

id: wiki.wallpaper-engine
title: Wallpaper Engine, Providers & Local Dynamic Pack Sandbox
summary: Seven wallpaper sources, 5 online providers with user API key storage, rotation scheduler, OPFS/IDB local library, and isolated pack-sandbox.html runtime.
covers:

- public/pack-sandbox.html
- src/wallpapers/**
- src/components/wallpaper/**
- src/hooks/use-showcase-mode.ts
- src/styles/showcase.css

---

# Wallpaper Engine, Providers & Local Dynamic Pack Sandbox

## 1. Supported Wallpaper Sources (`WallpaperConfig.source`)

| Source   | Renderer                                        | Backing Data                                                                                                     |
| :------- | :---------------------------------------------- | :--------------------------------------------------------------------------------------------------------------- |
| `none`   | Solid `--omt-bg`                                | Theme token only                                                                                                 |
| `preset` | CSS gradient/art preset                         | `src/themes/studio-presets.ts`                                                                                   |
| `bing`   | Image layer (`WallpaperBackdrop.tsx`)           | `src/wallpapers/providers/bing-provider.ts`                                                                      |
| `online` | Image layer                                     | Unsplash / Wallhaven / NASA-Wikimedia / Pexels / Custom HTTPS URL                                                |
| `live`   | DPR-aware `<canvas>` (`LiveCanvasBackdrop.tsx`) | `src/themes/live-wallpapers.ts` (`aurora`, `starfield`, `rain`, `waves`, `constellation`, `mesh-flow`, `matrix`) |
| `local`  | Image or `<video>` (`ManagedBackdropVideo.tsx`) | L3 `omt-media-db` / OPFS (`src/storage/wallpaper-db.ts`)                                                         |
| `pack`   | Isolated iframe (`PackSandboxBackdrop.tsx`)     | Local web/video/scene pack in `pack_files` store rendered via `public/pack-sandbox.html`                         |

## 2. Online Providers & Rotation (`src/wallpapers/`)

- `index.ts`: Unified `fetchWallpapersByProvider(provider, query, keys)` dispatcher and rotation scheduler (`shouldRotateWallpaper`, `computeNextRotationPatch` for `off` | `tab` | `hourly` | `daily`).
- `providers/`: `bing-provider.ts`, `unsplash-provider.ts`, `wallhaven-provider.ts`, `nasa-wikimedia-provider.ts`, `pexels-provider.ts`.
- `api-keys.ts`: Local user API key management (stored locally in extension storage, never committed or transmitted to third parties other than the selected provider).
- `types.ts`: Shared `WallpaperItem`, `WallpaperProviderId`, `WallpaperQuery`, `WallpaperProviderResult`, `WallpaperApiKeys`.

## 3. Local Dynamic Pack Importer & Sandbox (`pack-sandbox.html`)

```mermaid
flowchart LR
    Zip["Local Folder / Pack Files"] --> Importer["src/wallpapers/pack-importer.ts<br/>(project.json parser + safety checks)"]
    Importer --> DB["L3 wallpaper-db.ts (pack_files)"]
    DB --> Runtime["src/wallpapers/pack-sandbox-runtime.ts"]
    Runtime -->|"postMessage (ArrayBuffers + props)"| Sandbox["public/pack-sandbox.html<br/>(MV3 null-origin sandbox)"]
    Audio["pack-audio-bridge.ts (BGM FFT)"] -.->|"Optional audio array"| Sandbox
```

- **Security Boundary**: `public/pack-sandbox.html` is declared in `manifest.sandbox.pages` with strict MV3 sandbox CSP (NO `allow-same-origin`; `child-src blob:` enabled to frame rewritten local pack HTML).
- **Interactive Controls**: `PackPropertiesEditor.tsx` & `PackPropertyField.tsx` expose parsed `project.json` properties (color, slider, bool, combo, text) to live-update the running pack.
- **Gallery & Preview UI (`src/components/wallpaper/`)**: `WallpaperGalleryModal.tsx` (lazy), `WallpaperGalleryContent.tsx`, `WallpaperGridCard.tsx`, `WallpaperLocalSection.tsx`, `LocalPackImportPanel.tsx`, `WallpaperApiKeysPopover.tsx`, `WallpaperPreviewBar.tsx`, `use-wallpaper-actions.ts`.

## 4. Common Modification Recipes

- **Add a new online wallpaper provider**:
  1. Create `src/wallpapers/providers/<name>-provider.ts` returning `WallpaperProviderResult`.
  2. Register its `WallpaperProviderId` in `src/wallpapers/types.ts` and `fetchWallpapersByProvider` in `src/wallpapers/index.ts`.
  3. Add optional API key field in `src/wallpapers/api-keys.ts` and `WallpaperApiKeysPopover.tsx` if required.
  4. Request any extra fetch host via `optional_permissions` (`src/utils/browser-permissions.ts`), never default `host_permissions`.
