---

title: Architecture Tour & First PR
description: Understand OhMyTab's sub-16ms cold start, 3-tier storage, UI token system, DebugInspector, and end-to-end PR workflow.
---

# Architecture Tour & First PR

> **Full Chinese Guide Available**: The complete, up-to-date guide is currently maintained in Simplified Chinese: [架构导览与首个 PR 实战 (ZH)](../zh/contributors/architecture-tour.md). Translation PRs are welcome!

## Key Topics Covered

- **Sub-16ms cold start**: Synchronous L1 snapshot bootstrap via `public/boot.js`, Safe Style Mode (`?safe-style=1`), and lazy-loaded UI islands inside `src/entrypoints/newtab/NewTabApp.tsx`.
- **Three-tier storage**: L1 `localStorage` snapshot, L2 `browser.storage.local` + Zustand (`omt:l2:settings`), and L3 IndexedDB (`omt-media-db`) + OPFS offloading (> 2 MB).
- **UI & design guardrails**: Reusing `src/ui/` primitives, `--omt-*` semantic tokens across all three paradigms, Portal Z-index ladder (`src/ui/PortalOverlay.tsx` + `src/styles/globals.css`), dual-axis container queries, and the 400-line file cap.
- **`DebugInspector`**: Runtime diagnostics overlay (`Overview`, `Tokens`, `Storage`, `Sandbox`, `Logs`) and `window.__OMT_DEBUG__` handle (`src/components/debug/DebugInspector.tsx`).
- **First L2 PR workflow**: Running `pnpm dev`, `pnpm fix`, `pnpm gate:smart`, and troubleshooting common quality gate failures.

See also [CONTRIBUTING.md](../../CONTRIBUTING.md) and [good-first-issues.md](../good-first-issues.md).
