---

id: workflows.create-widget
version: 1.1.0
scope: widget-development
gate_command: pnpm gate
---

# Workflow Prompt: Create a New Bento Widget

Use this prompt template when adding or refactoring a widget in `src/widgets/<widget-name>/`:

## Prompt Template

> Create or refactor the `<WidgetName>` Bento widget in `src/widgets/<kebab-name>/`:
> 1. **UI Primitives & Token Compliance** (see `design.ui-primitives-and-motion`):
>    - Compose with shared primitives in `src/ui/` and semantic `--omt-*` CSS variables only. Zero hardcoded hex/rgb colors, zero `transition-all`, and zero arbitrary `z-[...]` magic numbers.
>    - Automatically adapt across `zen-bento` (default), `material-you-m3` (M3 HCT tonal surfaces & `28px` radii), and `terminal-mono` in both Light and Dark modes.
> 2. **Dual-Axis Container-Query Density** (see `design.layout-and-responsive-grid`):
>    - Declare only tile sizes the widget genuinely supports in `WIDGET_STORE_ITEMS`.
>    - Adapt padding, header action density, and layout via `@container omt-widget` (`container-type: size`) across every supported tier (`2x1` Compact / `2x2` Square / `4x2` Wide / `4x3` Tall) with zero crushed bodies, zero horizontal overflow, and zero double scrollbars.
> 3. **Multi-Instance Safety & Iconography**:
>    - Use React `useId()` for all `aria-labelledby`, `htmlFor`, and `id` bindings (never static `id="omt-..."`).
>    - Use `@phosphor-icons/react` exclusively. No emojis or hand-rolled SVG paths.
> 4. **Reactivity & Performance**:
>    - Subscribe only to the specific Zustand slice needed via atomic selectors.
>    - Keep timers, keyboard listeners, or transient input state encapsulated inside the widget leaf component.
>    - Render any popovers/menus via `PortalOverlay` (`document.body`), never trapped inside `WidgetShell`.
>    - Never block mount on network calls; render cached local data immediately and refresh asynchronously.
> 5. **Clean Dev Schema**:
>    - Update `src/schemas/dotfiles.ts` cleanly via Valibot as a single source of truth (during pre-release dev, do NOT add legacy JSON compatibility shims).
> 6. **Verification**:
>    - Add unit/component tests in `tests/` covering empty states, multi-instance rendering, user interactions, and keyboard accessibility, then run `pnpm gate` (and `pnpm gate:visual` once deployed).
