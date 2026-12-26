# OhMyTab v1.1.0 Flagship Tribute Film (16:9 · 1080p · 60fps · 100s)

> A heartfelt motion-graphics tribute to Apple's iconic 2019 keynote opening film _"Wonderful Tools"_ (《了不起的设计》) — built as a 100% deterministic, code-driven 2D vector + Retina canvas pipeline synchronized to the exact `144.06 BPM` (56-bar) musical arc.

## Directory Layout

- `promo/timeline.mjs` — `144.06 BPM` beat/bar math, 8-Act cue sheet, and 25-frame proof sheet timestamps.
- `promo/audio.mjs` — Extracts & loudness-normalizes (`-14 LUFS`, 48kHz stereo AAC) the local reference BGM and computes a 60fps 4-band (`rms`/`bass`/`mid`/`high`) reactivity envelope (`bgm-envelope.json`).
- `promo/capture.mjs` — Captures 6 real 2× Retina OhMyTab v1.1.0 theme screenshots from `.output/chrome-mv3`.
- `promo/scene/` — Pure 2D HTML5 Canvas motion-graphics engine split cleanly into `motion.js`, `director.js`, and 8 modular acts (`acts/act1-intro.js` .. `acts/act8-coda.js`).
- `promo/render.mjs` — Parallel GPU-CDP frame renderer + hardware H.264 encoder (`nvenc`/`qsv`/`amf`/`libx264`).
- `promo/archive/v5-fluent-36s/` — Complete archive of the previous 36s Fluent 3D concept film.
- `promo/assets/` _(gitignored)_ — Local reference BGM media (`ref-apple-2019.mp4`). Never commit copyrighted third-party audio to the public repository.

## Quick Run

```bash
# 1. Place the local reference video/audio at promo/assets/ref-apple-2019.mp4
# 2. Build extension & capture 6 Retina showcase screens
pnpm build
node promo/capture.mjs

# 3. Extract & master 100s BGM + 60fps reactivity envelope
node promo/audio.mjs

# 4. Fast 25-frame visual QA proof sheet (~8s)
node promo/render.mjs --proof

# 5. Optional: render a single act with synced BGM for motion QA (~10s)
node promo/render.mjs --segment=act2

# 6. Render full 100s 1080p 60fps master MP4 + cover + contact sheet
node promo/render.mjs
```

Outputs are written to `promo/.cache/out/`:

- `ohmytab-v1.1-tribute-16x9.mp4`
- `cover-16x9.png`
- `contact-sheet-100s.png`
- `proof-sheet.png`
