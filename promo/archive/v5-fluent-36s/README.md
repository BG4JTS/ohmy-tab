# OhMyTab v1.1.0 Promo Pipeline (16:9 · 1080p · 60fps)

Reproducible, code-driven promo film pipeline for OhMyTab v1.1.0:

1. **Capture real extension assets** (`node promo/capture.mjs`):
   Serves `.output/chrome-mv3` locally and drives Playwright Chromium at 2× Retina to capture crisp Chinese screenshots & real interactive clips (paradigm shifts, OmniBar inline calculator, `每日运势` / `今天吃什么` declarative widgets, Pointer+FLIP Bento drag, and click-to-style customization).
2. **Synthesize synchronized BGM + Foley SFX** (`node promo/audio.mjs`):
   Generates a 52-second, 120 BPM Microsoft Fluent-inspired tactile minimal electronica score + frame-exact UI Foley soundscape directly from `promo/cues.mjs` (48kHz stereo mastered via FFmpeg). Optional drop-in override: place your own `promo/assets/bgm.mp3` and re-run.
3. **Render deterministic 60fps master MP4** (`node promo/render.mjs`):
   Drives `promo/scene/index.html` frame-by-frame (`window.__seek(t)`), pipes raw frames directly into FFmpeg, muxes audio, and outputs:
   - `promo/.cache/out/ohmytab-v1.1-promo-16x9.mp4`
   - `promo/.cache/out/cover-16x9.png`
   - `promo/.cache/out/contact-sheet.png`

## Quick Run

```bash
pnpm build
node promo/capture.mjs
node promo/audio.mjs
node promo/render.mjs
```

To hot-swap only the audio track without re-rendering frames (~3s):

```bash
node promo/audio.mjs
node promo/render.mjs --mux-only
```
