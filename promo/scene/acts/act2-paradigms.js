import {
  appleSpring,
  CX,
  CY,
  drawGalleryBg,
  easeInCubic,
  easeInOutCubic,
  easeInOutQuint,
  easeOutCubic,
  easeOutQuint,
  FONT_MONO,
  lerp,
  lerpHex,
  PALETTE,
  RAINBOW_5,
  rgba,
  roundRectPath,
  seg,
} from '../motion.js';

/**
 * Act II · 三大设计范式与样式工作室 (13.41s – 26.74s · Bars 8..15 · PEAK @ 24.0s)
 * Homage: 5 Colorful iMacs (M3 HCT) -> 5 Articulated Lamps (Zen Bento) ->
 *         5 Precision Blades (Terminal Mono) -> Architectural Tower ->
 *         L1/L2/L3 Color Bar -> 24.0s Rainbow Pinwheel -> Symmetrical Mirror Fold
 */
export function renderAct2(ctx, t, beat, audio) {
  drawGalleryBg(ctx);

  // ── 2A: 13.41s – 15.80s · Bar 8 DROP: 5 Material Design 3 HCT Petals ───────
  if (t < 15.8) {
    const burst = appleSpring(seg(t, 13.41, 14.35), 6.2, 9.5);
    const toZen = easeInOutQuint(seg(t, 15.25, 15.8));
    const spin = seg(t, 13.41, 15.8) * Math.PI * 0.9;
    const dist = lerp(12, 138, burst) + beat.pulse * 8;

    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(spin);

    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      const col = lerpHex(RAINBOW_5[i], '#ffffff', toZen);
      ctx.save();
      ctx.rotate(a);
      ctx.translate(0, -dist);

      // M3 28px organic squircle container shell
      const w = lerp(96, 86, toZen) * lerp(0.4, 1, burst);
      const h = lerp(112, 92, toZen) * lerp(0.4, 1, burst);
      const r = lerp(28, 16, toZen);
      ctx.shadowColor = rgba('#000000', 0.11);
      ctx.shadowBlur = 20;
      ctx.shadowOffsetY = 8;
      roundRectPath(ctx, -w / 2, -h / 2, w, h, r);
      ctx.fillStyle = col;
      ctx.fill();
      ctx.shadowColor = 'transparent';

      // Inner tonal container pill (authentic Material You M3 token detail)
      if (toZen < 0.8) {
        ctx.globalAlpha = 1 - toZen / 0.8;
        roundRectPath(ctx, -w * 0.34, -h * 0.32, w * 0.68, h * 0.42, 12);
        ctx.fillStyle = rgba('#ffffff', 0.35);
        ctx.fill();
        roundRectPath(ctx, -w * 0.24, h * 0.2, w * 0.48, 11, 5.5);
        ctx.fillStyle = rgba('#ffffff', 0.85);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // ── 2B: 15.80s – 17.90s · 5 Zen Bento Articulated Modules (Homage: 5 Lamps) ─
  if (t < 17.9) {
    const u = seg(t, 15.8, 17.9);
    const toBlades = easeInOutQuint(seg(t, 17.35, 17.9));
    const spin = 0.9 * Math.PI + u * Math.PI * 1.15;
    const dist = lerp(138, 156, easeOutCubic(u)) + audio.bass * 12;

    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(spin);

    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.rotate(a);
      ctx.translate(0, -dist);

      // Articulated Zen Bento arm + crisp 16px mineral tile collapsing to thin line
      const armAlpha = 1 - toBlades;
      if (armAlpha > 0.02) {
        ctx.save();
        ctx.globalAlpha = armAlpha;
        ctx.strokeStyle = '#c4c7cf';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 42);
        ctx.lineTo(28, 8);
        ctx.lineTo(0, -28);
        ctx.stroke();

        // Base disc
        ctx.beginPath();
        ctx.arc(0, 46, 22, 0, Math.PI * 2);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        ctx.strokeStyle = rgba('#000000', 0.08);
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.restore();
      }

      // Floating Bento tile -> flattens into razor blade
      const tw = lerp(84, 72, toBlades);
      const th = lerp(52, 5, toBlades);
      const tr = lerp(14, 2.5, toBlades);
      roundRectPath(ctx, -tw / 2, -28 - th / 2, tw, th, tr);
      ctx.fillStyle = lerpHex('#ffffff', PALETTE.ink, toBlades);
      ctx.fill();
      if (toBlades < 0.5) {
        ctx.strokeStyle = rgba('#000000', 0.1 * (1 - toBlades * 2));
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // ── 2C: 17.90s – 19.60s · 5 Terminal Mono Phosphor Blades ──────────────────
  if (t < 19.6) {
    const u = seg(t, 17.9, 19.6);
    const snapTower = easeInOutQuint(seg(t, 19.05, 19.6));
    const spin = u * Math.PI * 1.45;
    const dist = lerp(156, 24, snapTower);

    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(spin * (1 - snapTower));

    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
      ctx.save();
      ctx.rotate(a * (1 - snapTower));
      ctx.translate(lerp(0, (i - 2) * 26, snapTower), -dist * (1 - snapTower));

      const len = lerp(74, 260, snapTower);
      const thick = lerp(5, 18, snapTower);
      roundRectPath(ctx, -len / 2, -thick / 2, len, thick, 2.5);
      ctx.fillStyle = lerpHex(PALETTE.ink, '#e6e8ec', snapTower);
      ctx.fill();

      // Phosphor green terminal signal tip
      if (snapTower < 0.65) {
        ctx.fillStyle = PALETTE.phosphor;
        ctx.globalAlpha = 1 - snapTower / 0.65;
        ctx.fillRect(len / 2 - 14, -thick / 2, 14, thick);
      }
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // ── 2D: 19.60s – 21.55s · Bento Architectural Grid Monolith (Mac Pro Homage)
  if (t < 21.55) {
    const enter = appleSpring(seg(t, 19.6, 20.15), 7.0, 9.0);
    const flatten = easeInOutQuint(seg(t, 20.95, 21.55));

    const w = lerp(136, 290, flatten) * lerp(0.9, 1, enter);
    const h = lerp(310, 26, flatten) * lerp(0.9, 1, enter);
    const r = lerp(14, 13, flatten);

    ctx.save();
    ctx.translate(CX, CY);

    // Top & bottom machined handles fade on flatten
    if (flatten < 0.5) {
      ctx.globalAlpha = 1 - flatten * 2;
      ctx.strokeStyle = '#c5c8d0';
      ctx.lineWidth = 6;
      roundRectPath(ctx, -w * 0.36, -h / 2 - 22, w * 0.72, 28, 12);
      ctx.stroke();
      roundRectPath(ctx, -w * 0.36, h / 2 - 6, w * 0.72, 24, 10);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Tower body
    ctx.shadowColor = rgba('#000000', 0.1 * (1 - flatten * 0.5));
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    roundRectPath(ctx, -w / 2, -h / 2, w, h, r);
    ctx.fillStyle = lerpHex('#f7f8fa', '#ffffff', flatten);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = rgba('#000000', 0.12);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Precision grid perforations (Bento grid matrix)
    const dotsAlpha = 1 - easeOutCubic(seg(t, 20.85, 21.25));
    if (dotsAlpha > 0.02) {
      ctx.globalAlpha = dotsAlpha;
      const cols = 5;
      const rows = 12;
      for (let rIdx = 0; rIdx < rows; rIdx += 1) {
        for (let cIdx = 0; cIdx < cols; cIdx += 1) {
          const dx = (cIdx - (cols - 1) / 2) * 20;
          const dy = (rIdx - (rows - 1) / 2) * 21;
          ctx.beginPath();
          ctx.arc(dx, dy, 4.4, 0, Math.PI * 2);
          ctx.fillStyle = '#c4c8d1';
          ctx.fill();
        }
      }
    }
    ctx.restore();
    return;
  }

  // ── 2E: 21.55s – 23.40s · 3-Layer Style Studio Color Bar (L1 · L2 · L3) ────
  if (t < 23.4) {
    const _u = seg(t, 21.55, 23.4);
    const fillProg = easeInOutCubic(seg(t, 21.65, 23.05));
    const charge = easeInCubic(seg(t, 23.0, 23.4));
    const bw = lerp(290, 320, fillProg) * (1 - charge * 0.35);
    const bh = 26 + beat.pulse * 3;

    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(charge * 0.45);

    // Base white capsule
    ctx.shadowColor = rgba('#000000', 0.09);
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 6;
    roundRectPath(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // Clip animated vibrant color sweep inside capsule (homage to 0:22 orange bar)
    ctx.save();
    roundRectPath(ctx, -bw / 2, -bh / 2, bw, bh, bh / 2);
    ctx.clip();

    const segW = bw * lerp(0.28, 0.72, fillProg);
    const xStart = bw / 2 - segW;
    const grad = ctx.createLinearGradient(xStart, 0, bw / 2, 0);
    grad.addColorStop(0, PALETTE.coral);
    grad.addColorStop(0.55, PALETTE.amber);
    grad.addColorStop(1, PALETTE.cobalt);
    ctx.fillStyle = grad;
    ctx.fillRect(xStart, -bh / 2, segW + 4, bh);
    ctx.restore();

    // Subtle L1 / L2 / L3 ticks above the bar
    const tickAlpha = 1 - charge;
    if (tickAlpha > 0.02) {
      ctx.globalAlpha = tickAlpha * 0.65;
      ctx.font = `600 15px ${FONT_MONO}`;
      ctx.fillStyle = PALETTE.graphite;
      ctx.textAlign = 'center';
      ctx.fillText('L1', -bw * 0.34, -26);
      ctx.fillText('L2', 0, -26);
      ctx.fillText('L3', bw * 0.34, -26);
    }
    ctx.restore();
    return;
  }

  // ── 2F: 23.40s – 25.35s · 24.0s PEAK! 36/36 WCAG HCT Rainbow Pinwheel ──────
  if (t < 25.35) {
    const burst = appleSpring(seg(t, 23.4, 24.25), 5.8, 10.5);
    const toMirror = easeInOutQuint(seg(t, 24.85, 25.35));
    const spin = seg(t, 23.4, 25.35) * Math.PI * 1.15;
    const bladeColors = [
      PALETTE.coral,
      PALETTE.cobalt,
      PALETTE.sage,
      PALETTE.iris,
      PALETTE.amber,
      PALETTE.teal,
    ];

    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(spin * (1 - toMirror));

    const count = 6;
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2;
      const targetAngle = i % 2 === 0 ? 0 : Math.PI;
      ctx.save();
      ctx.rotate(lerp(a, targetAngle, toMirror));
      const len = lerp(60, 225, burst) * lerp(1, 1.35, toMirror) + audio.rms * 24;
      const thick = lerp(24, 14, toMirror);

      // Colored outer half + crisp white inner half (homage to 0:24 rainbow pinwheel)
      roundRectPath(ctx, 14 * (1 - toMirror), -thick / 2, len, thick, thick / 2);
      ctx.fillStyle = lerpHex(bladeColors[i], '#ffffff', toMirror);
      ctx.fill();

      if (toMirror < 0.6) {
        roundRectPath(ctx, 14, -thick / 2, len * 0.45, thick, thick / 2);
        ctx.fillStyle = '#ffffff';
        ctx.globalAlpha = 1 - toMirror / 0.6;
        ctx.fill();
      }
      ctx.restore();
    }

    // Center flash ring on the exact 24.0s musical peak
    const peakFlash = Math.exp(-Math.abs(t - 24.0) * 9);
    if (peakFlash > 0.02) {
      ctx.beginPath();
      ctx.arc(0, 0, 26 + (1 - peakFlash) * 210, 0, Math.PI * 2);
      ctx.strokeStyle = rgba(PALETTE.coral, peakFlash * 0.45);
      ctx.lineWidth = 4;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // ── 2G: 25.35s – 26.74s · Symmetrical Light ↔ Dark Mirror Butterfly ────────
  const _u = seg(t, 25.35, 26.74);
  const spread = easeOutQuint(seg(t, 25.35, 26.15));
  const foldIn = easeInOutCubic(seg(t, 26.25, 26.74));

  ctx.save();
  ctx.translate(CX, CY);

  // Diagonal architectural reflection wings (homage to 0:26 symmetrical MacBooks)
  const wingLen = lerp(420, 220, foldIn);
  const wingAngle = lerp(0.54, 0.08, foldIn) * spread;

  for (const dir of [-1, 1]) {
    ctx.save();
    ctx.scale(dir, 1);

    // Upper & lower mirrored screen planes
    for (const vDir of [-1, 1]) {
      ctx.save();
      ctx.translate(24, vDir * 10);
      ctx.rotate(vDir * -wingAngle);
      roundRectPath(ctx, 0, -5, wingLen, 10, 5);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.restore();
    }

    // Crisp horizontal base deck with micro ports
    roundRectPath(ctx, 16, -12, lerp(360, 190, foldIn), 24, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = rgba('#000000', 0.09);
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Micro indicator dots near center hinge
    ctx.fillStyle = PALETTE.graphite;
    ctx.fillRect(36, -3, 14, 6);
    ctx.fillRect(58, -3, 6, 6);
    ctx.restore();
  }
  ctx.restore();
}
