---

id: wiki.widgets-and-sandbox
title: Built-in Widgets, OmniBar & Open Sandboxed Widget Runtime
summary: 8 built-in Bento widgets, OmniBar 2.0 command palette, dual-channel MV3 widget sandbox isolation, omt:* RPC protocol, capability proxies, and @ohmytab/widget-sdk.
covers:

- public/widget-sandbox.html
- src/widgets/**
- packages/widget-sdk/src/**

---

# Built-in Widgets, OmniBar & Open Sandboxed Widget Runtime

## 1. Built-in Widgets (`src/widgets/`)

All 8 desktop widgets are lazy-loaded via `WIDGET_REGISTRY` (`src/widgets/registry.ts`):

- `clock` (`clock/ClockDesktopWidget.tsx`, hero `clock/ClockWidget.tsx`)
- `quick-links` (`quick-links/QuickLinksWidget.tsx`, `QuickLinkCard.tsx`, `QuickLinkEditor.tsx`)
- `scratchpad` (`scratchpad/ScratchpadWidget.tsx`)
- `todo` (`todo/TodoWidget.tsx`)
- `pomodoro` (`pomodoro/PomodoroWidget.tsx`)
- `countdown` (`countdown/CountdownWidget.tsx`)
- `weather` (`weather/WeatherWidget.tsx`, `weather/weather-client.ts` — opt-in Open-Meteo)
- `bookmarks` (`bookmarks/BookmarksWidget.tsx` — gated by optional `bookmarks` permission)
- **OmniBar 2.0 (`omnibar/`)**: `OmniBarWidget.tsx`, `OmniBarDropdown.tsx`, `omnibar-utils.ts` — custom search engine prefixes, instant local QuickLinks search, `>` command palette, and CSP-safe `=` inline calculator (`src/utils/safe-math.ts`).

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
- `WidgetConfigModal.tsx`: Dynamically renders per-instance config forms from `manifest.configSchema`.

## 3. Widget SDK (`packages/widget-sdk/`)

- `packages/widget-sdk/src/index.ts`: Lightweight client SDK (`omt.ready`, `omt.onTheme`, `omt.onResize`, `omt.onConfig`, `omt.storage.*`, `omt.fetch`) compiled via `packages/widget-sdk/build.mjs` into `dist/omt-sdk.{mjs,iife.js,d.ts}` + `dist/omt-preset.css`.

## 4. Common Modification Recipes

- **Add a new built-in widget**: Follow `prompts/workflows/create-widget.md` — create `src/widgets/<id>/`, add `<id>` to `WidgetId` in `src/schemas/dotfiles-defaults.ts` & `src/schemas/dotfiles.ts`, register lazy entry in `src/widgets/registry.ts`, add store metadata in `src/components/widget-store-catalog.ts`, then run `pnpm wiki:sync && pnpm gate`.
- **Add a new sandbox RPC capability**: Define request/response schemas in `src/widgets/sandbox/protocol.ts`, enforce permission checks in `src/widgets/sandbox/host-bridge.ts`, expose client method in `packages/widget-sdk/src/index.ts`, and add unit tests in `tests/widget-sandbox-bridge.test.ts`.
