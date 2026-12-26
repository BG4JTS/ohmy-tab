---

id: wiki.widgets-and-sandbox
title: Built-in Widgets, OmniBar & Open Sandboxed Widget Runtime
summary: 9 built-in Bento widgets, OmniBar 2.0 command palette, dual-channel MV3 widget sandbox isolation, omt:* RPC protocol, capability proxies, and @ohmytab/widget-sdk.
covers:

- public/widget-sandbox.html
- src/widgets/**
- src/developer/**
- src/components/developer/**
- src/styles/declarative-blocks.css
- packages/widget-sdk/src/**

---

# Built-in Widgets, OmniBar & Open Sandboxed Widget Runtime

## 1. Declarative Widgets & Shell Widgets (`src/widgets/`)

Desktop grid widgets run on the embedded declarative engine (`src/widgets/declarative/`):

- **Core Offline Blueprints (`src/widgets/declarative/core-blueprints.ts`)**: `core-clock`, `core-quick-links`, `core-todo`, `core-scratchpad`, `core-pomodoro`, `core-countdown`, `core-year-progress`, `core-habit-heatmap`, `core-bookmarks`.
- **Declarative Runtime**: `schema.ts` (Valibot spec validation), `expr-engine.ts` (zero-`eval` interpolation & pipes including `pickByDay`, `pickByIndex`, `split`), `system-sources.ts` (pure offline `daily-seed` & `holiday-countdown` helpers), `data-pipeline.ts` (`static`, `http-json`, `rss-atom`, `ical`, `local-kv`, `browser`, `system`; bounded 64-entry LRU response cache with scope-isolated in-flight deduplication and in-memory `local-kv` read cache invalidated on `storage` events), `blocks/` (native `--omt-*` UI primitives, isolated interactive leaves & clickable `action` support on `Text`/`Badge`/`Metric`/`Header`), `adapters/` (Glance, Homepage, Adaptive Cards, RSS/OPML), `yaml-codec.ts`, and `DeclarativeWidgetHost.tsx` (supports `kv-cycle`, `kv-random-pick`, and live `omt:ota-updated` hot-refresh without clobbering user config/KV).
- **Hero Shell Widgets**: `clock/ClockWidget.tsx` (top hero clock) and **OmniBar (`omnibar/`)** (`OmniBarWidget.tsx`, `OmniBarRuntime.tsx`, `OmniBarDropdown.tsx`, `OmniBarEntryRow.tsx`, `omnibar-utils.ts`, `omnibar-suggest.ts`, `omnibar-history.ts`, `omnibar-palette.ts` — live multi-provider query completion displayed directly in the real-time dropdown with instant loading feedback, CORS fallback with cooldown & privacy filtering, local search history `omt:l1:search-history`, direct domain/URL detection, instant local QuickLinks/apps/granted-bookmarks search, custom engine prefix + `Tab`/`Space` switching with `Backspace` reset, `>` command palette, CSP-safe `=` & auto-detected inline calculator, IME composition guard, and `Ctrl+Enter` new-tab navigation).
- **Developer Options (`src/developer/schema.ts`, `src/components/developer/DeveloperSandboxDrawer.tsx`)**: Hidden by default; unlocked via 7-tap version unlock in Dotfiles tab with 4 security levels (`disabled`, `strict-local`, `allowlisted`, `experimental`), granular RPC/network switches, and Kill Switch.

**Built-in Widget Invariants** (enforced by Gate 6 & Gate 8):

- Must adapt to declared sizes (`2x1`, `2x2`, `4x2`, `4x3`) via `@container omt-widget`.
- Must use React `useId()` for all DOM IDs (static `id="omt-..."` is forbidden).
- Must stay `<= 400` lines per `.tsx` file.

## 2. Open Sandboxed Widget Architecture (`src/widgets/sandbox/`)

Third-party and marketplace widgets execute inside a **null-origin MV3 sandbox** with zero access to extension APIs, host DOM, or ambient cookies.

```mermaid
flowchart LR
    Host["WidgetSandboxHost.tsx<br/>+ use-widget-sandbox-runtime.ts"]
    Bridge["host-bridge.ts<br/>(Valibot protocol.ts validator)"]
    Theme["theme-bridge.ts<br/>(28 --omt-* tokens)"]
    Caps["capabilities/<br/>widget-storage.ts & widget-fetch-proxy.ts"]
    Frame["public/widget-sandbox.html<br/>(MV3 sandbox page)"]
    Inner["Inner Blob/Remote Iframe<br/>(strict CSP + packages/widget-sdk)"]

    Host <--> Bridge
    Bridge --> Theme
    Bridge --> Caps
    Host <-->|"postMessage (omt:*)"| Frame
    Frame <-->|"postMessage relay"| Inner
```

### Key Sandbox Modules

- `protocol.ts`: `SANDBOX_PROTOCOL_VERSION = 1`, `SANDBOX_THEME_TOKEN_KEYS` (28 synced tokens), and `Valibot` schemas validating every `SandboxToHost` (`omt:ready`, `omt:rpc`) and `HostToSandbox` (`omt:init`, `omt:theme`, `omt:resize`, `omt:lifecycle`, `omt:config`, `omt:rpc:res`) frame with prototype-pollution checks.
- `host-bridge.ts`: Routes validated RPC requests to capability handlers:
  - `capabilities/widget-storage.ts`: Per-widget namespaced key-value storage (`storage.get/set/remove/clear`), only when `manifest.permissions.storage === true`.
  - `capabilities/widget-fetch-proxy.ts`: `GET`/`HEAD` HTTPS proxy enforcing strict `manifest.permissions.domains` allowlist, timeout limits (`500–15000ms`), and SSRF/private-network blocking.
- `theme-bridge.ts`: Snapshots current `--omt-*` tokens, paradigm, and mode and pushes updates on theme change.
- `widget-pack-importer.ts`, `zip-extractor.ts`, `js-widget-parser.ts`, `widget-pack-storage.ts`: Import local `.omtw` (ZIP) or single-file `.js` widget packages and persist their files in L3 storage.
- `widget-config.ts`: Pure `buildResolvedWidgetConfig()` helper shared by `DeclarativeWidgetHost.tsx` and `use-widget-sandbox-runtime.ts`.
- `WidgetConfigModal.tsx`: Dynamically renders per-instance config forms from `manifest.configSchema` (lazy-loaded by `DeclarativeWidgetHost.tsx` on demand).

## 3. Widget SDK (`packages/widget-sdk/`)

- `packages/widget-sdk/src/index.ts`: Lightweight client SDK (`omt.ready`, `omt.onTheme`, `omt.onResize`, `omt.onConfig`, `omt.storage.*`, `omt.fetch`) compiled via `packages/widget-sdk/build.mjs` into `dist/omt-sdk.{mjs,iife.js,d.ts}` + `dist/omt-preset.css`.

## 4. Common Modification Recipes

- **Add a new declarative widget**: Define a `DeclarativeWidgetSpec` in `src/widgets/declarative/core-blueprints.ts` or `registry/blueprints/*.yaml`, add store metadata in `src/components/widget-store-catalog.ts` or `registry/catalog.json`, then run `pnpm wiki:sync && pnpm gate`.
- **Add a new sandbox RPC capability**: Define request/response schemas in `src/widgets/sandbox/protocol.ts`, enforce permission checks in `src/widgets/sandbox/host-bridge.ts`, expose client method in `packages/widget-sdk/src/index.ts`, and add unit tests in `tests/widget-sandbox-bridge.test.ts`.
