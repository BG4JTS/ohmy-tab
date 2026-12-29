---

title: Wallpaper Engine 3.0 & Troubleshooting
description: Explore all 7 wallpaper sources, light/dark mode linking, the .pkg 2D scene compatibility matrix, local video/web packs, and performance FAQs.
---

# Wallpaper Engine 3.0 & Troubleshooting

> **Full Guide Available in Simplified Chinese**: The complete English translation of this page is coming soon. For the full reference and compatibility matrix, please read the [Simplified Chinese edition (`壁纸引擎 3.0 与排障`)](../zh/user/wallpapers.md). Translation PRs are warmly welcome — see [`CONTRIBUTING.md`](../../CONTRIBUTING.md).

## Key Topics Covered

- **7 Wallpaper Sources Compared**: `none`, `preset` (4 CSS gradients), `bing` (daily gallery with market/resolution options), `online` (Unsplash, Wallhaven, NASA/Wikimedia, Pexels, custom JSON), `live` (7 procedural Canvas scenes), `local` (offline images & MP4/WebM/M4V/OGV videos), and `pack` (local Web dynamic packs & `.pkg` 2D scenes).
- **Light / Dark Mode Linking (`modeLink`)**: Binding independent wallpaper scenes and visual adjustments to Light and Dark color modes, with optional automatic M3 seed color extraction on switch.
- **`.pkg` 2D Scene Compatibility Matrix**: Supported `.tex` texture formats (embedded MP4/PNG/JPEG/GIF/WebP/BMP, DXT1/3/5/BC7, raw RGBA/RG/R/float, LZ4 mipmaps, `TEXS` sprites), 12 GLSL effects (`shake`, `waterripple`, `waterwaves`, `foliage`, `scroll`, `pulse`, `godrays`, `bloom`, `blur`, `tint`, `blend`, `mask`), 2D particle emitters, and clear boundaries for `.mdl` 3D scenes and blocked executables.
- **Local Web & Video Packs**: Importing folders with `project.json` (up to 250 files / 512 MB), sandbox isolation, and `general.properties` control mapping (`color`, `slider`, `bool`, `combo`, `textinput`, `text`).
- **Performance & Troubleshooting FAQ**: Black screen diagnosis, background tab auto-pause (0% GPU via `wePauseOnHidden`), FPS limits (`weFpsLimit`), API key / proxy setup, and clearing L3 local wallpaper storage.

## Related Guides

- [Getting Started in 5 Minutes](./getting-started.md)
- [Styling & Custom CSS](./styling-and-css.md)
- [Dotfiles & Privacy FAQ](./dotfiles-and-privacy.md)
