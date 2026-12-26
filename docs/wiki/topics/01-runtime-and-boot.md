---

id: wiki.runtime-and-boot
title: Runtime Boot, Entrypoints, i18n & Debug Inspector
summary: Zero-FOUC <16ms cold-start sequence, NewTabApp shell, global keyboard shortcuts, bilingual i18n, optional browser permissions, and Debug Inspector.
covers:

- public/boot.js
- src/env.d.ts
- src/commands/**
- src/entrypoints/**
- src/i18n/**
- src/utils/**
- src/services/**
- src/hooks/use-newtab-shortcuts.ts
- src/components/debug/**

---

# Runtime Boot, Entrypoints, i18n & Debug Inspector

## 1. Cold-Start Execution Sequence

```mermaid
sequenceDiagram
    participant HTML as src/entrypoints/newtab/index.html
    participant Boot as public/boot.js (sync, <1.5KB)
    participant Main as src/entrypoints/newtab/main.tsx
    participant App as src/entrypoints/newtab/NewTabApp.tsx
    participant Store as useSettingsStore (L2)

    HTML->>Boot: Synchronous <script src="/boot.js"> in <head>
    Boot->>Boot: Read localStorage['omt:l1:theme-snapshot']
    Boot-->>HTML: Set data-paradigm, data-mode, --omt-* vars, #omt-custom-css
    HTML->>Main: Load ES module bundle & mount React 19
    Main->>App: Render WallpaperBackdrop, ClockWidget, OmniBarWidget
    App->>Store: Rehydrate L2 settings & applyAndPersistTheme()
    App-->>App: Lazy-load DesktopGrid, modals, drawers, BgmPlayer, DebugInspector
```

## 2. Entrypoint & Lazy Boundary Contract

- **Critical-path eager components** (`src/entrypoints/newtab/NewTabApp.tsx`):
  - `WallpaperBackdrop`, `ClockWidget` (hero clock), `OmniBarWidget`, and bottom dock controls.
- **Strictly lazy-loaded via `React.lazy()`** (verified by `FORBIDDEN_COLD_PRELOADS` in `scripts/quality-gate.mjs`):
  - `DesktopGrid`, `BgmPlayer`, `ThemeStudioDrawer`, `HelpCenterModal`, `OnboardingModal`, `OnboardingTourOverlay`, `ShortcutsModal`, `WidgetGalleryModal`, `WallpaperGalleryModal`, `WallpaperPreviewBar`, `DebugInspector`.
- **High-frequency leaf isolation**: Per-second clock ticks live inside `ClockWidget` / `ClockDesktopWidget`, never in `NewTabApp` or Zustand stores.

## 3. Global Keyboard Shortcuts (`src/entrypoints/newtab/NewTabApp.tsx`)

| Shortcut                 | Action                                                                 |
| :----------------------- | :--------------------------------------------------------------------- |
| `Escape`                 | Close all open drawers/modals, exit edit mode, clear wallpaper preview |
| `Alt+Z`                  | Toggle Zen Focus Mode (`layout.zenMode`)                               |
| `Alt+A`                  | Toggle Widget/App Gallery modal                                        |
| `Alt+L`                  | Toggle Desktop Grid edit mode                                          |
| `Alt+M`                  | Quick-switch between `material-you-m3` and `zen-bento`                 |
| `Alt+Shift+D`            | Toggle Debug Inspector overlay (`useDebugStore`)                       |
| `Alt+,`                  | Toggle Theme Studio Drawer                                             |
| `?` (non-editable focus) | Toggle Keyboard Shortcuts modal                                        |

## 4. Subsystems Covered

- **i18n (`src/i18n/`)**:
  - `registry.ts`: Single source of truth `LOCALE_REGISTRY`, `SUPPORTED_LOCALES`, `LOCALE_PREFERENCES`, and BCP-47 fallback chain resolution (`matchBcp47Locale`, `getLocaleFallbackChain`).
  - `types.ts`: 9-namespace union (`I18nNamespace`: `core`, `desktop`, `studio`, `style-editor`, `wallpaper`, `store`, `widgets`, `debug`, `help`), compile-time placeholder inference (`ExtractPlaceholderKeys<T>`, `MessageParams<T>`), and `NoParamMessageKey`.
  - `core.ts`: Locale resolution (`auto` | `en-US` | `zh-CN`), L1 persistence (`omt:l1:locale`), ICU plural formatting (`{count, plural, ...}`), and lightweight `Intl` helpers.
  - `locales/{en-US,zh-CN}/*.ts`: 8 isomorphic domain-scoped dictionaries (`en-US` is the compile-time source of truth; target locales enforce parity via `satisfies ExactNamespaceDict<...>`).
  - `runtime.ts` & `use-i18n.ts`: Fine-grained `(locale, namespace)` lazy loader with in-flight deduplication and React hook `useI18n(namespaces?)` returning `{ t, locale, resolvedLocale, formatNumber, formatRelativeTime, formatDateTime }`.
  - `test-helpers.ts`: Synchronous/async preload utilities for Vitest (never imported by production code).
- **Utilities (`src/utils/`)**:
  - `browser-permissions.ts`: Wraps `wxt/browser` `permissions.contains/request/remove/getAll` for `optional_permissions` (`bookmarks`, `topSites`, `favicon`, dynamic origin access).
  - `onboarding-storage.ts`: Manages local non-synced onboarding state (`omt:l1:onboarding`), silent migration for upgrading users, and What's New version tracking.
  - `feedback-builder.ts`: Builds strictly allowlisted Markdown environment summaries, clamped GitHub & Feedback Portal (`https://fb.bg4jts.cn/ohmy-tab`) Issue URLs (`<= 1800` chars, with `theme=dark|light` sync on the portal), and downloadable sanitized diagnostics JSON.
  - `ai-feedback-prompt.ts`: Generates bilingual prompts with embedded sanitized environment data instructing any AI to interview the user and emit an `omt-feedback` v1 structured block for automatic parsing.
  - `safe-math.ts`: CSP-safe arithmetic parser/evaluator used by OmniBar `=` calculator (zero `eval`/`Function`).
  - `ambient-audio.ts`: Web Audio API procedural ambient sound generator for `BgmPlayer`.
  - `wallpaper-services.ts`: Helpers for wallpaper URL resolution and image fetching.
- **Debug Inspector (`src/components/debug/`)**:
  - Lazy overlay toggled via `Alt+Shift+D` showing Overview, Logs, Storage (`L1`/`L2`/`L3`), and live CSS Tokens (`DebugOverviewTab`, `DebugLogsTab`, `DebugStorageTab`, `DebugTokensTab`, `debug-diagnostics.ts`).

## 5. Common Modification Recipes

- **Add a UI translation string**: Add the key to both `src/i18n/locales/en-US/<namespace>.ts` and `src/i18n/locales/zh-CN/<namespace>.ts`, declare the namespace in `useI18n('<namespace>')`, and verify with `pnpm audit:i18n` (enforces key parity, placeholder parity, dead-key scan, core budget, and lazy loading).
- **Add a global shortcut**: Add the key handler in `onGlobalKey` inside `src/entrypoints/newtab/NewTabApp.tsx` and document it in `src/components/ShortcutsModal.tsx`.
- **Request an optional browser permission**: Always route through `src/utils/browser-permissions.ts` and declare the permission in `optional_permissions` inside `wxt.config.ts`, never in `permissions`.
