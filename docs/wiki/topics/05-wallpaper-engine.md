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

| Source   | Renderer                                                                              | Backing Data                                                                                                                              |
| :------- | :------------------------------------------------------------------------------------ | :---------------------------------------------------------------------------------------------------------------------------------------- |
| `none`   | Solid `--omt-bg`                                                                      | Theme token only                                                                                                                          |
| `preset` | CSS gradient/art preset                                                               | `src/themes/studio-presets.ts`                                                                                                            |
| `bing`   | Image layer (`WallpaperBackdrop.tsx`)                                                 | `src/wallpapers/providers/bing-provider.ts`                                                                                               |
| `online` | Image layer                                                                           | Unsplash / Wallhaven / NASA-Wikimedia / Pexels / Custom HTTPS URL                                                                         |
| `live`   | DPR-aware `<canvas>` (`LiveCanvasBackdrop.tsx`)                                       | `src/themes/live-wallpapers.ts` (`aurora`, `starfield`, `rain`, `waves`, `constellation`, `mesh-flow`, `matrix`)                          |
| `local`  | Image or `<video>` (`ManagedBackdropVideo.tsx`)                                       | L3 `omt-media-db` / OPFS (`src/storage/wallpaper-db.ts`)                                                                                  |
| `pack`   | Isolated iframe (`PackSandboxBackdrop.tsx`) or WebGL2 canvas (`PkgSceneBackdrop.tsx`) | Local web pack (`pack_files` via `public/pack-sandbox.html`) or unpacked `.pkg` 2D scene (`packs/<pkgOpfsId>/` via `WebGl2SceneRenderer`) |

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
- **Native `.pkg` 2D Scene Engine (`src/wallpapers/pkg/`)**:
  - `pkg-unpacker.ts`: Supports `PKGV\d{4}` archives with `Blob.slice` streaming (`streamUnpackPkgBlobToOpfs`) to OPFS `/packs/<pkgOpfsId>/`, path normalization, and executable filtering.
  - `tex-decoder.ts`: Decodes `TEXV`/`TEXI`/`TEXB0001–0004`/`TEXS0001–0003` textures (embedded PNG/JPEG/GIF/WebP/BMP/MP4 via `FreeImageFormat` + magic sniffing, S3TC DXT1/3/5 + BC7 GPU upload, raw RGBA/RG/R/float formats, and multi-image sprite sheets).
  - `scene-renderer.ts` & `scene-particles.ts`: Resolves the 3-tier asset chain (`scene.json` → `models/*.json` → `materials/*.json` → `materials/*.tex`), renders orthographic layers + 12 GLSL effects + 2D particle emitters in `PkgSceneBackdrop.tsx` (lazy-loaded, DPR capped at 2, pointer parallax, audio spectrum, `visibilitychange` 0% GPU pause, skipped video texture upload when hidden, and full GL/Blob cleanup on failure or `dispose()`). `ManagedBackdropVideo.tsx` downgrades video `preload` to `metadata` under `prefers-reduced-motion: reduce`.
- **Light / Dark Mode Scene Linking (`src/wallpapers/mode-link.ts`)**:
  - `WallpaperConfig.modeLink` binds independent `WallpaperSceneBinding` snapshots (source, media/pack IDs, and optional visual grading) to `light` and `dark` slots, persisted in Dotfiles JSON.
  - `WallpaperBackdrop.tsx` (`use-backdrop-media.ts`) listens to `prefers-color-scheme: dark` changes for `system` mode, resolves effective settings via `resolveEffectiveWallpaper()`, and optionally syncs M3 seed color on switch.
  - Configured via `WallpaperModeLinkCard.tsx` (in `WallpaperTab.tsx`) and `WallpaperGalleryModal.tsx` (`targetMode` banner & slot binding).
- **Gallery & Preview UI (`src/components/wallpaper/`)**: `WallpaperGalleryModal.tsx` (lazy), `WallpaperGalleryContent.tsx`, `WallpaperGridCard.tsx`, `WallpaperLocalSection.tsx`, `LocalPackImportPanel.tsx`, `WallpaperApiKeysPopover.tsx`, `WallpaperPreviewBar.tsx`, `WallpaperModeLinkCard.tsx`, `PkgSceneBackdrop.tsx`, `use-backdrop-media.ts`, `use-wallpaper-actions.ts`.

## 4. Common Modification Recipes

- **Add a new online wallpaper provider**:
  1. Create `src/wallpapers/providers/<name>-provider.ts` returning `WallpaperProviderResult`.
  2. Register its `WallpaperProviderId` in `src/wallpapers/types.ts` and `fetchWallpapersByProvider` in `src/wallpapers/index.ts`.
  3. Add optional API key field in `src/wallpapers/api-keys.ts` and `WallpaperApiKeysPopover.tsx` if required.
  4. Request any extra fetch host via `optional_permissions` (`src/utils/browser-permissions.ts`), never default `host_permissions`.
