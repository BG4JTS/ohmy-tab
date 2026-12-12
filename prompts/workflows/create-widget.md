---

id: workflows.create-widget
version: 1.0.0
scope: widget-development
gate_command: pnpm gate
---

# Workflow Prompt: Create a New Bento Widget

Use this prompt template when adding a new widget to `src/widgets/<widget-name>/`:

## Prompt Template

> Create the `<WidgetName>` Bento widget in `src/widgets/<kebab-name>/`:
> 1. **Visual Token Compliance**: Style exclusively with semantic `--omt-*` CSS variables so it automatically adapts between `zen-bento` (default) and `material-you-m3` (Google M3 tonal surfaces & `28px` radii) in both Light and Dark modes.
> 2. **Iconography**: Use `@phosphor-icons/react` only. No emojis or hand-rolled SVG paths.
> 3. **Reactivity & Performance**:
>    - Subscribe only to the specific Zustand slice needed via atomic selectors.
>    - Keep any timers, keyboard listeners, or transient input state encapsulated inside the widget component.
>    - Never block mount on network calls; render cached local data immediately and refresh asynchronously.
> 4. **Schema & Dotfiles**: If persistent settings are added, update `src/schemas/dotfiles.ts` with backward-compatible defaults in Valibot.
> 5. **Verification**: Add unit/component tests in `tests/` covering empty states, user interactions, and keyboard accessibility, then run `pnpm gate`.
