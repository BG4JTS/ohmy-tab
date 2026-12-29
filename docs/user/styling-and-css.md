---

title: Styling & Custom CSS
description: Learn OhMyTab's 3 design paradigms, progressive 3-layer styling workflow, core --omt-* tokens, CSS recipes, sanitizer limits, and Safe Style Mode recovery.
---

# Styling & Custom CSS

> **Full Guide Available in Simplified Chinese**: The complete English translation of this page is coming soon. For copy-pasteable CSS recipes and full token guidance, please read the [Simplified Chinese edition (`主题与自定义 CSS 手册`)](../zh/user/styling-and-css.md). Translation PRs are warmly welcome — see [`CONTRIBUTING.md`](../../CONTRIBUTING.md).

## Key Topics Covered

- **Three Design Paradigms**: `zen-bento` (default mineral neutral), `material-you-m3` (opt-in flagship with offline HCT tonal surfaces and local wallpaper quantization), and `terminal-mono` (crisp 4px wireframe developer theme).
- **Progressive 3-Layer Customization**:
  - **L1 · Style Recipes**: 6 one-click self-contained recipes (`vision-glass`, `spotlight-bar`, `swiss-sharp`, `soft-clay`, `cyber-outline`, `ghost-minimal`).
  - **L2 · Click-to-Style (`Alt+E`)**: Visual element picker targeting the stable `data-omt-part` contract (`src/themes/omt-parts.ts`).
  - **L3 · Pro CSS Studio (`Alt+Shift+C`)**: Autocomplete, live security diagnostics, and standalone `omt-style1:` style pack sharing.
- **Core `--omt-*` Tokens**: Curated reference for surfaces, text/accent colors, borders, radii, blur, typography, and motion tokens (full symbol list in [`docs/wiki/_generated/symbols.md`](../wiki/_generated/symbols.md)).
- **Copy-Paste CSS Recipes**: Hiding footer/meta/app labels, heavy glassmorphism, borderless minimal cards, custom font stacks, and wider OmniBar layouts.
- **CSS Sanitizer & Safe Style Mode (`Alt+Shift+0`)**: Security limits (`32 KB` cap, blocked `@import`/`@charset`/`@namespace`, `url()`/`image-set()` allowlist for local `#id` fragments and safe raster base64 data URIs) and instant non-destructive recovery if custom styles break the layout.

## Related Guides

- [Getting Started in 5 Minutes](./getting-started.md)
- [Wallpaper Engine 3.0 & Troubleshooting](./wallpapers.md)
- [Dotfiles & Privacy FAQ](./dotfiles-and-privacy.md)
