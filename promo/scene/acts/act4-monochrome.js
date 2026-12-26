import {
  appleSpring,
  CX,
  CY,
  drawGalleryBg,
  drawImageCover,
  drawOhMyTabMark,
  easeInCubic,
  easeInOutQuint,
  easeOutCubic,
  easeOutQuint,
  FONT_SANS,
  H,
  lerp,
  PALETTE,
  rgba,
  roundRectPath,
  seg,
  W,
} from '../motion.js';

/**
 * Act IV · 沉浸黑暗与 0% GPU 反转 (40.06s – 53.39s · Bars 24..31 · Peak @ 52s)
 * Homage: Bold Black O -> Multi-Lens Array (7 Wallpaper Engines) ->
 *         Black Squircle (Space Showcase + Real Alpine Aurora) ->
 *         "0% GPU" Minimal Hit -> Soft Spotlight Logo ->
 *         OTA Radar Ripple -> Browser Top Tab & Dock Contour
 */
export function renderAct4(ctx, t, beat, audio, assets) {
  drawGalleryBg(ctx);

  // ── 4A: 40.06s – 41.85s · Bold Monochrome O Ring (0:40 Homage) ─────────────
  if (t < 41.85) {
    const enter = appleSpring(seg(t, 40.06, 40.52), 7.2, 10.0);
    const out = easeInOutQuint(seg(t, 41.35, 41.85));
    const colW = lerp(520, 420, out);

    ctx.save();
    // Architectural white column hairline rules (exact 0:40 visual signature)
    ctx.fillStyle = lerpHexSafe('#f8f9fb', '#cfd2d9', out);
    ctx.fillRect(CX - colW / 2, 0, colW, H);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(CX - colW / 2, 0);
    ctx.lineTo(CX - colW / 2, H);
    ctx.moveTo(CX + colW / 2, 0);
    ctx.lineTo(CX + colW / 2, H);
    ctx.stroke();

    // Commanding bold black O ring
    const r = lerp(168, 92, out) * lerp(0.82, 1, enter) + beat.pulse * 6;
    ctx.beginPath();
    ctx.arc(CX, CY, r, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = lerp(66, 92, out);
    ctx.stroke();
    ctx.restore();
    return;
  }

  // ── 4B: 41.85s – 43.60s · 7 Wallpaper Engine Optical Lens Array (0:42) ────
  if (t < 43.6) {
    const u = seg(t, 41.85, 43.6);
    const merge = easeInOutQuint(seg(t, 43.0, 43.6));
    const colW = lerp(420, 290, merge);

    ctx.save();
    // Sculptural gray vertical plate shrinking cleanly into the black squircle
    const plateH = lerp(H, 290, merge);
    const plateR = lerp(0, 58, merge);
    roundRectPath(ctx, CX - colW / 2, CY - plateH / 2, colW, plateH, plateR);
    ctx.fillStyle = lerpHexSafe('#c7cad2', PALETTE.ink, merge);
    ctx.fill();

    // 4 dark circular wallpaper engine lenses orbiting/merging cleanly
    const lenses = [
      { x: 18, y: -156, r: 92 },
      { x: -102, y: 122, r: 78 },
      { x: 76, y: 196, r: 68 },
      { x: -18, y: -12, r: 54 },
    ];
    for (let i = 0; i < lenses.length; i += 1) {
      const l = lenses[i];
      const wobble = Math.sin(u * Math.PI * 2 + i * 1.4) * 14 * (1 - merge);
      const lx = CX + l.x * (1 - merge) + wobble;
      const ly = CY + l.y * (1 - merge);
      const lr = lerp(l.r, 64, merge);

      ctx.beginPath();
      ctx.arc(lx, ly, lr, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.ink;
      ctx.fill();

      // Subtle cobalt/emerald optical coating glint
      if (merge < 0.7) {
        ctx.beginPath();
        ctx.arc(lx - lr * 0.25, ly - lr * 0.25, lr * 0.22, 0, Math.PI * 2);
        ctx.fillStyle = rgba(
          i % 2 === 0 ? PALETTE.cobalt : PALETTE.teal,
          0.35 * (1 - merge),
        );
        ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  // ── 4C: 43.60s – 45.60s · Pure Black Space Showcase Squircle + Aurora ──────
  if (t < 45.6) {
    const settle = appleSpring(seg(t, 43.6, 44.1), 7.5, 9.0);
    const vanish = easeInCubic(seg(t, 45.15, 45.6));
    const size = lerp(290, 310, settle) * (1 - vanish * 0.55) + beat.pulse * 4;
    const rad = size * 0.21;

    ctx.save();
    ctx.translate(CX, CY);
    ctx.globalAlpha = 1 - vanish;

    ctx.shadowColor = rgba('#000000', 0.18);
    ctx.shadowBlur = 34;
    ctx.shadowOffsetY = 14;
    roundRectPath(ctx, -size / 2, -size / 2, size, size, rad);
    ctx.fillStyle = PALETTE.ink;
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // Real Alpine Aurora Showcase Mode moment breathing cleanly inside the squircle!
    const auroraPeek = Math.sin(seg(t, 43.85, 45.1) * Math.PI);
    if (assets.alpineAurora && auroraPeek > 0.02) {
      drawImageCover(
        ctx,
        assets.alpineAurora,
        -size / 2 + 6,
        -size / 2 + 6,
        size - 12,
        size - 12,
        rad - 4,
        auroraPeek * 0.94,
      );
    }

    // Minimal SPACE keycap silhouette at bottom of dark box
    if (auroraPeek > 0.15) {
      ctx.globalAlpha = auroraPeek * (1 - vanish);
      roundRectPath(ctx, -56, size / 2 - 42, 112, 24, 12);
      ctx.fillStyle = rgba('#000000', 0.55);
      ctx.fill();
      ctx.strokeStyle = rgba('#ffffff', 0.4);
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.font = `600 12px ${FONT_SANS}`;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('SPACE · 赏画', 0, size / 2 - 30);
    }
    ctx.restore();
    return;
  }

  // ── 4D: 45.60s – 47.65s · Crisp Minimal Typography: "0% GPU" (0:46 tv+) ────
  if (t < 47.65) {
    const enter = appleSpring(seg(t, 45.6, 46.15), 7.5, 9.0);
    const exit = easeInCubic(seg(t, 47.2, 47.65));
    const scale = lerp(0.86, 1, enter) * (1 - exit * 0.16);

    ctx.save();
    ctx.translate(CX, CY);
    ctx.scale(scale, scale);
    ctx.globalAlpha = Math.min(1, enter * 1.4) * (1 - exit);

    ctx.font = `700 88px ${FONT_SANS}`;
    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('0% GPU', 0, -6);

    ctx.font = `500 22px ${FONT_SANS}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('切走标签页 · 渲染自动归零', 0, 56);
    ctx.restore();
    return;
  }

  // ── 4E: 47.65s – 49.55s · Luminous Spotlight Bloom + Mini OhMyTab Mark ─────
  if (t < 49.55) {
    const _u = seg(t, 47.65, 49.55);
    const enter = easeOutCubic(seg(t, 47.65, 48.2));
    const toRadar = easeInOutQuint(seg(t, 49.05, 49.55));

    // Off-center pure white luminous spotlight (exact 0:48 homage!)
    const glowX = lerp(CX + 220, CX, toRadar);
    const g = ctx.createRadialGradient(glowX, CY, 20, glowX, CY, 540);
    g.addColorStop(0, rgba('#ffffff', 0.96 * enter));
    g.addColorStop(0.5, rgba('#ffffff', 0.45 * enter));
    g.addColorStop(1, rgba('#ffffff', 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Subtle monochrome OhMyTab mark resolving to center
    const markX = lerp(CX - 36, CX, toRadar);
    const markSize = lerp(74, 152, toRadar) * enter;
    drawOhMyTabMark(ctx, markX, CY, markSize, {
      bg: lerpHexSafe('#9a9da6', PALETTE.sage, toRadar),
      tileMain: '#ffffff',
      tileAccent: lerpHexSafe('#d4d7de', PALETTE.cobalt, toRadar),
      tileSub: '#e4e7ee',
      radiusRatio: lerp(0.24, 0.5, toRadar),
      alpha: enter,
    });
    return;
  }

  // ── 4F: 49.55s – 51.50s · OTA Dual-Track Radar Pulse (0:50 Find My Homage) ─
  if (t < 51.5) {
    const u = seg(t, 49.55, 51.5);
    const enter = appleSpring(seg(t, 49.55, 50.1), 6.8, 9.2);
    const shrink = easeInOutQuint(seg(t, 51.0, 51.5));
    const r = lerp(118, 44, shrink) * lerp(0.75, 1, enter) + audio.mid * 8;
    const sweep = -Math.PI * 0.7 + u * Math.PI * 2.1;

    ctx.save();
    ctx.translate(CX, CY);

    // Outer emerald radar disc
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = lerpHexSafe('#22c55e', PALETTE.ink, shrink);
    ctx.fill();

    if (shrink < 0.75) {
      ctx.save();
      ctx.globalAlpha = 1 - shrink / 0.75;
      // Inner concentric radar rings
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.68, 0, Math.PI * 2);
      ctx.fillStyle = '#4ade80';
      ctx.fill();

      // Rotating cobalt OTA radar cone
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r * 0.96, sweep - 0.52, sweep + 0.52);
      ctx.closePath();
      ctx.fillStyle = rgba(PALETTE.cobalt, 0.65);
      ctx.fill();

      // Center white ring + cobalt beacon dot
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fillStyle = PALETTE.cobalt;
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // ── 4G: 51.50s – 53.39s · Browser Tab Bar Contour Sweep (0:52 Notch Homage)
  const u = seg(t, 51.5, 53.39);
  const toPill = easeInOutQuint(seg(t, 52.85, 53.39));

  ctx.save();
  // Razor-thin architectural V-notch / browser tab silhouette across upper canvas
  if (toPill < 0.85) {
    ctx.globalAlpha = 1 - toPill / 0.85;
    ctx.strokeStyle = '#9ca3af';
    ctx.lineWidth = 2.4;
    const sweepY = lerp(CY + 140, CY + 115, easeOutQuint(u));
    ctx.beginPath();
    ctx.moveTo(CX - 680, -10);
    ctx.lineTo(CX - 140, sweepY - 80);
    ctx.quadraticCurveTo(CX, sweepY + 45, CX + 140, sweepY - 80);
    ctx.lineTo(CX + 680, -10);
    ctx.stroke();
  }

  // Central dark optical lens morphing smoothly into Act V's angled pill
  ctx.translate(CX, CY - 10 * (1 - toPill));
  ctx.rotate(lerp(0, 0.36, toPill));
  const w = lerp(88, 220, toPill);
  const h = lerp(88, 108, toPill);
  const r = h / 2;

  // Outer fine outline halo
  roundRectPath(
    ctx,
    -w / 2 - 44 * toPill,
    -h / 2 - 44 * toPill,
    w + 88 * toPill,
    h + 88 * toPill,
    r + 44 * toPill,
  );
  ctx.strokeStyle = rgba('#71717a', 0.45);
  ctx.lineWidth = 2.2;
  ctx.stroke();

  roundRectPath(ctx, -w / 2, -h / 2, w, h, r);
  ctx.fillStyle = PALETTE.ink;
  ctx.fill();

  // Inner optical micro dots
  ctx.beginPath();
  ctx.arc(-14 * toPill, 0, 10, 0, Math.PI * 2);
  ctx.fillStyle = '#3f3f46';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(16 * toPill, 0, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();
}

function lerpHexSafe(a, b, u) {
  const c = Math.max(0, Math.min(1, u));
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const r = Math.round(
    ((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * c,
  );
  const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * c);
  const bl = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * c);
  return `rgb(${r},${g},${bl})`;
}
