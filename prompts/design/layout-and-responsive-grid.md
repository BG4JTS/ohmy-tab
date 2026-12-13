---

id: design.layout-and-responsive-grid
version: 1.0.0
scope: layout, grid, responsive-widgets, drag-drop
gate_command: pnpm gate
---

# Design Specification Prompt: Responsive Grid, Widget Density & Zero-Overlap Layout (v0.2.3)

Use this prompt contract whenever modifying `DesktopGrid`, `WidgetShell`, desktop item schemas, or any Bento widget layout in **OhMyTab**.

---

## 1. Dual-Axis Container Query Density (`container-type: size`)

Because `.omt-desktop-grid` uses fixed row tracks (`112px–120px`), a single static widget layout will inevitably crush or overflow at compact sizes (e.g., `2x1` has only `120px` height).

Every `.omt-widget-slot` MUST declare `container-type: size; container-name: omt-widget;`, and every widget + `WidgetShell` MUST adapt across **four explicit density tiers**:

| Tile Tier         | Typical Dimensions | Padding & Spacing | Layout Density Rules                                                                                                                                                  |
| :---------------- | :----------------- | :---------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`2x1` Compact** | `~220px × 120px`   | `p-3`, `gap-1.5`  | Single-row horizontal summary only. Hide inline forms/footers; expose configuration via compact icon trigger or popover. **Body visible height MUST stay `>= 48px`**. |
| **`2x2` Square**  | `~220px × 256px`   | `p-4`, `gap-2`    | Single-line header (collapse secondary text labels into icon-only buttons). Single primary content region; zero double scrollbars.                                    |
| **`4x2` Wide**    | `~456px × 256px`   | `p-5`, `gap-2.5`  | Full header with badges/tabs, multi-column item grid where applicable, inline quick-add input.                                                                        |
| **`4x3` Tall**    | `~456px × 392px`   | `p-5`, `gap-3`    | Spacious list/editor view with generous vertical breathing room and optional footer bar.                                                                              |

### Anti-Crush & Single-Scroll Invariants

- Never nest a scrollable `<textarea>` or list inside a scrollable `WidgetShell` body so that two scrollbars appear simultaneously. Let the single primary content region own scrolling via `min-h-0 flex-1`.
- Never allow horizontal overflow (`scrollWidth > clientWidth`) inside any widget at any declared tile size in `WIDGET_STORE_ITEMS`.
- If a widget cannot render meaningfully at `2x1`, do NOT advertise `'2x1'` in its allowed `sizes` list.

---

## 2. Zero-Overlap Edit Mode & Safe Controls

- **No Out-of-Bounds Badges**: Edit-mode remove (`×`) and resize controls MUST NOT protrude outside the tile bounding box (`-top-2 -left-2` / `-top-2 -right-2` collides across `14px–16px` grid gaps).
- Render edit controls strictly inside the tile's safe inset (`top-2 right-2` / `top-2 left-2`) or inside a dedicated non-overlapping edit header bar.
- Avoid synchronous full-tile rotation jitter on large `4x2` / `4x3` cards; prefer a clean edit-mode dashed frame, subtle scale/elevation cue, or staggered micro-motion restricted to compact `1x1` tiles.

---

## 3. Pointer + FLIP Drag-and-Drop Reordering

- Replace raw HTML5 `draggable` ghost bitmaps and jarring `grid-auto-flow: dense` teleports with **Pointer Events + lightweight FLIP (`First, Last, Invert, Play`)** reordering.
- Show a crisp semantic drop placeholder matching the dragged tile's footprint (`border: 1.5px dashed var(--omt-primary)` + tinted container fill).
- Preserve keyboard accessibility for reordering and resizing via context menu / edit controls.

---

## 4. Multi-Instance Safety & Single-Source Data Model

1. **Dynamic Instance IDs**:
   - Users can add multiple copies of the same widget type. Every widget MUST use React `useId()` for heading `aria-labelledby`, `<label htmlFor>`, and input `id` attributes. Static DOM IDs (e.g., `id="omt-todo-heading"`) are forbidden.
2. **Single-Source Layout Schema (Dev Pre-Release Clean Cut)**:
   - Because OhMyTab is in pre-release development, **do NOT add or maintain backward-compatibility shims for legacy Dotfiles JSON formats**.
   - Consolidate desktop state cleanly around `layout.desktopItems` (removing dual-track `layout.widgets` and fragmented desktop app vs. quick-link duplication so OmniBar search, Desktop Grid, and Store read from one coherent source).

---

## 5. Verification Command

Run `pnpm gate` (and `pnpm gate:visual` once Phase 1 gates are deployed) to confirm zero tile collisions, zero crushed bodies, zero horizontal overflow, and zero duplicate DOM IDs across `1440×900`, `1024×768`, and `640×800` viewports.
