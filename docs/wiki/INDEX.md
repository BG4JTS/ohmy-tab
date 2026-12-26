# OhMyTab — LLM Repo Wiki

> **LLM-First Knowledge Base**: Read this index first, then open only the 1–2 topic pages (or `_generated/` fact indexes) needed for your task. Do not scan `src/` blindly before consulting the wiki.

## 1. Repository Snapshot

- **Product**: Open-source (`GPL-3.0-or-later`), privacy-first Chromium Manifest V3 New Tab extension (Chrome & MS Edge).
- **Stack**: `WXT` + `React 19` + `TypeScript (strict)` + `Zustand` + `Tailwind CSS v4` + `@material/material-color-utilities` + `Valibot` + `@phosphor-icons/react`.
- **Hard Invariants**:
  - `manifest.permissions` MUST ONLY contain `["storage", "unlimitedStorage"]`. Sensitive APIs (`bookmarks`, `topSites`, `favicon`) live in `optional_permissions`.
  - Cold start `< 16ms` Zero-FOUC via synchronous `public/boot.js` reading `localStorage['omt:l1:theme-snapshot']`.
  - All secondary UI (modals, drawers, debug inspector, M3 engine, sandbox hosts) is lazy-loaded; cold-start preload list is enforced by `scripts/quality-gate.mjs`.
  - Default theme paradigm is `zen-bento`; `material-you-m3` is the flagship opt-in paradigm; `terminal-mono` is the monospace paradigm.

## 2. Task Routing Table (Start Here)

| If your task involves...                                                               | Read Topic Page                                                           | Check Generated Fact                                      |
| :------------------------------------------------------------------------------------- | :------------------------------------------------------------------------ | :-------------------------------------------------------- |
| Cold start, entrypoints, global shortcuts, i18n, permissions, Debug Inspector          | [01-runtime-and-boot.md](./topics/01-runtime-and-boot.md)                 | [runtime-contracts.md](./_generated/runtime-contracts.md) |
| Settings state, Dotfiles JSON/share codes, `L1`/`L2`/`L3` storage, IndexedDB/OPFS      | [02-state-and-storage.md](./topics/02-state-and-storage.md)               | [runtime-contracts.md](./_generated/runtime-contracts.md) |
| Themes, M3 HCT engine, CSS tokens (`--omt-*`), `src/ui/` primitives, Portal Z-index    | [03-theme-and-ui.md](./topics/03-theme-and-ui.md)                         | [symbols.md](./_generated/symbols.md)                     |
| Desktop Bento grid, drag-drop (FLIP), edit mode, Theme Studio, Widget/App Store        | [04-desktop-grid-and-shell.md](./topics/04-desktop-grid-and-shell.md)     | [code-map.md](./_generated/code-map.md)                   |
| Wallpapers (7 sources), online providers, API keys, local dynamic Pack sandbox         | [05-wallpaper-engine.md](./topics/05-wallpaper-engine.md)                 | [symbols.md](./_generated/symbols.md)                     |
| Built-in widgets, OmniBar, sandboxed widget runtime, RPC bridge, `@ohmytab/widget-sdk` | [06-widgets-and-sandbox.md](./topics/06-widgets-and-sandbox.md)           | [runtime-contracts.md](./_generated/runtime-contracts.md) |
| Online Marketplace registry client, schemas, update checker, GitHub Pages catalog      | [07-marketplace-and-registry.md](./topics/07-marketplace-and-registry.md) | [symbols.md](./_generated/symbols.md)                     |
| WXT build, Phosphor icon pruning, Vitest, Playwright visual gates, Quality Gates 1–10  | [08-build-testing-and-gates.md](./topics/08-build-testing-and-gates.md)   | [gates-and-scripts.md](./_generated/gates-and-scripts.md) |

## 3. Auto-Generated Fact Indexes (`docs/wiki/_generated/`)

Machine-extracted from AST and config via `pnpm wiki:sync` (verified fresh by Gate 10 `pnpm audit:wiki`):

- [code-map.md](./_generated/code-map.md) — Every controlled source file, line count, and owning topic.
- [symbols.md](./_generated/symbols.md) — All TypeScript `export` declarations across `src/` and `packages/widget-sdk/src/`.
- [runtime-contracts.md](./_generated/runtime-contracts.md) — Storage keys (`omt:*`), built-in widgets, sandbox RPC frame types, and Zustand store actions.
- [gates-and-scripts.md](./_generated/gates-and-scripts.md) — `package.json` scripts, bundle/hygiene budgets, and forbidden cold-start chunks.

## 4. Architecture Map

```mermaid
flowchart LR
    Boot["public/boot.js (L1 Sync)"] --> App["src/entrypoints/newtab/NewTabApp.tsx"]
    App --> Store["src/stores/ (Zustand + L2)"]
    App --> Theme["src/themes/ + src/ui/"]
    App --> Wall["src/wallpapers/ + pack-sandbox.html"]
    App --> Grid["DesktopGrid + WidgetShell"]
    Grid --> Builtin["src/widgets/* (9 Built-in)"]
    Grid --> Sandbox["src/widgets/sandbox/ + widget-sandbox.html"]
    Sandbox <--> SDK["packages/widget-sdk/"]
    Store --> Schema["src/schemas/ (Valibot)"]
    Wall --> MediaDB["src/storage/wallpaper-db.ts (L3 IDB/OPFS)"]
    App --> Market["src/marketplace/ + registry/"]
```

## 5. Wiki Maintenance Protocol (For Agents & Contributors)

1. **Before coding**: Read `docs/wiki/INDEX.md` + the relevant `docs/wiki/topics/*.md` + `docs/wiki/_generated/symbols.md`.
2. **After modifying code**:
   - Run `pnpm wiki:sync` whenever files, exports, store actions, storage keys, scripts, or gate budgets change.
   - Update the affected `docs/wiki/topics/*.md` if module architecture, data flows, invariants, or modification recipes changed.
   - Run `pnpm gate` (includes Gate 10 `pnpm audit:wiki`) to verify 100% file coverage, 0 dead links, and up-to-date generated indexes.
3. **Public-Safe Rule**: Never include internal planning docs, unreleased roadmaps, credentials, or local filesystem paths in `docs/wiki/`.
