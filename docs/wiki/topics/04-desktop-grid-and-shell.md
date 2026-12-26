---

id: wiki.desktop-grid-and-shell
title: Desktop Bento Grid, Widget Shell, Theme Studio & Store UI
summary: Responsive Bento desktop grid, Pointer+FLIP drag-and-drop, dual-axis @container WidgetShell, context menus, Theme Studio drawer tabs, and Widget/App Store modals.
covers:

- src/components/*.ts
- src/components/*.tsx
- src/components/studio/**
- src/components/store/**
- src/components/onboarding/**
- src/components/help/**

---

# Desktop Bento Grid, Widget Shell, Theme Studio & Store UI

## 1. Desktop Grid & Responsive Container Architecture

- **`src/components/DesktopGrid.tsx`** & **`src/components/DesktopGridTile.tsx`**:
  - Renders `desktopItems` from `useSettingsStore` through memoized `DesktopGridTile` slots (`AppIconTile.tsx`, `DeclarativeWidgetHost.tsx`, or lazy `WidgetSandboxHost.tsx`).
  - Supports edit mode (`Alt+L`) with zero-overlap action controls and drag-to-reorder powered by `src/components/use-pointer-flip.ts` (Pointer Events + FLIP animation, cached `DOMRect` hit-testing, zero third-party DnD dependencies).
  - Opens `TileContextMenu.tsx` (Portal-backed) for resizing, configuring, or removing tiles.
- **`src/components/WidgetShell.tsx`**:
  - Establishes a dual-axis CSS container (`@container omt-widget` with `container-type: size`) so every widget adapts cleanly across `2x1`, `2x2`, `4x2`, and `4x3` tile sizes without double scrollbars or crushed content.
  - Wraps each widget in `ErrorBoundary` + `Suspense` and routes built-in widgets via `WIDGET_REGISTRY` or sandboxed widgets via lazy `WidgetSandboxHost`.

## 2. Theme Studio Drawer (`src/components/ThemeStudioDrawer.tsx` & `src/components/studio/`)

Lazy-loaded side drawer (`Alt+,`) split into cohesive sub-tabs (`<= 400` lines each):

- `AppearanceTab.tsx`: Paradigm switcher (`zen-bento` / `material-you-m3` / `terminal-mono`), light/dark/system mode, M3 seed color & variant, font family, and workspace presets.
- `WallpaperTab.tsx`: Quick wallpaper source controls, blur/dimming sliders, `ForegroundOpacityCard.tsx`, and entry to `WallpaperGalleryModal`.
- `LayoutTab.tsx`: Hero clock toggle, grid density/spacing, Zen mode, and BGM settings.
- `DotfilesTab.tsx`: JSON export/import, `omt2:` Base64URL share codes, Custom CSS editor, and reset-to-defaults.

## 3. Widget & App Store (`src/components/WidgetGalleryModal.tsx` & `src/components/store/`)

Lazy-loaded modal (`Alt+A`) with category rail (`StoreCategoryRail.tsx`) and 3 main sections:

- `WidgetStoreTab.tsx`: Core declarative widgets catalog (`src/components/widget-store-catalog.ts`) with live embedded declarative previews.
- `AppStoreTab.tsx` + `CustomAppForm.tsx`: Quick-add app shortcuts and custom URL tiles.
- `OnlineMarketTab.tsx` + `CustomOnlineInstaller.tsx` + `WidgetConsentModal.tsx`: Browse/install sandboxed widgets from the online registry or custom HTTPS manifest URLs, plus local `.omtw` / `.js` import with explicit permission consent (`storage` & allowlisted `domains`).

## 4. Other Shell Components (`src/components/`)

- `WallpaperBackdrop.tsx` & `LiveCanvasBackdrop.tsx`: Full-bleed background renderer (DPR-aware Canvas animations + image/video/pack layers).
- `BgmPlayer.tsx`: Lazy ambient audio player popover (Portal-backed).
- `ShortcutsModal.tsx`: Thin compatibility wrapper opening `HelpCenterModal` on the `shortcuts` tab (`?`).
- `src/components/onboarding/`: Lazy 3-step `OnboardingModal.tsx` (live paradigm/mode/preset setup), `OnboardingTourOverlay.tsx` (`data-omt-part` spotlight tour via `PortalOverlay`), and `onboarding-steps.ts`.
- `src/components/help/`: Lazy 4-tab `HelpCenterModal.tsx` (`QuickStartTab.tsx`, `ShortcutsTab.tsx`, `FaqPrivacyTab.tsx`, `FeedbackAboutTab.tsx`, `AiFeedbackCard.tsx`, `GitHubFeedbackCard.tsx`) with safe-style recovery, real-time optional permission revocation, equal-weight dual feedback paths (AI + direct Feedback Portal vs. GitHub manual), sanitized feedback preview/export, and manual update checking. Also surfaced via the `ThemeStudioDrawer` header button, `CanvasContextMenu`, `QuickStartTab`, and OmniBar `> feedback`.

## 5. Common Modification Recipes

- **Add a new Theme Studio setting control**: Place it in the matching `src/components/studio/*Tab.tsx`, bind via atomic `useSettingsStore` selectors, and keep each `.tsx` file `<= 400` lines (Gate 6).
- **Add a new core declarative widget to the Store UI**: Register its `DeclarativeWidgetSpec` in `src/widgets/declarative/core-blueprints.ts` and add store metadata in `src/components/widget-store-catalog.ts`.
