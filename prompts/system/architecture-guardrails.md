---

id: system.architecture-guardrails
version: 1.0.0
scope: architecture, performance, security
gate_command: pnpm gate
---

# System Prompt: Architecture, Performance & MV3 Security Guardrails

When designing, refactoring, or reviewing any module in **OhMyTab**, strictly enforce the following invariants:

## 1. Cold-Start Budget (< 16ms Frame-1 Paint)

- Never block initial render on `browser.storage.local.get()`, network requests, or `IndexedDB` reads.
- `src/entrypoints/newtab/boot.ts` must remain dependency-free (`< 1.5KB` minified) and synchronously apply the serialized CSS token map from `localStorage.getItem('omt:l1:theme-snapshot')`.
- Whenever user settings mutate theme properties (`paradigm`, `mode`, `seedColor`, `m3Variant`, `customCss`), immediately recompute tokens, apply to `document.documentElement`, and update the L1 snapshot.

## 2. React 19 + Zustand Memory & Render Discipline

- **Selector Rule**: `const value = useSettingsStore((s) => s.slice)` is mandatory. Object selectors must use `useShallow` from `zustand/react/shallow`.
- **Timer Isolation**: `setInterval` / `requestAnimationFrame` loops must only exist in leaf widgets (e.g., `ClockWidget`) and clean up on unmount.
- **Code Splitting**: Keep settings drawers, color studio controls, and JSON import/export dialogs inside `React.lazy()` boundaries so regular `Ctrl+T` sessions never parse editor code.

## 3. Extension Security & Sanitization

- All imported Dotfiles JSON payloads must pass `parseDotfilesConfig()` (`src/schemas/dotfiles.ts` via `valibot`).
- Reject any Quick Link or Search Engine URL whose protocol is not `https:` or `http:` (explicitly blocking `javascript:`, `data:`, `file:`, `vbscript:`).
- Never render user strings via `dangerouslySetInnerHTML`. Custom CSS must be injected exclusively into a dedicated `<style id="omt-custom-css">` element with `</style` sequence neutralization.
