import {
  appleSpring,
  CX,
  CY,
  drawGalleryBg,
  easeInOutCubic,
  easeInOutQuint,
  easeOutQuint,
  lerp,
  lerpHex,
  PALETTE,
  rgba,
  roundRectPath,
  seg,
} from '../motion.js';

/**
 * Act V · 呼吸间奏与 30 款声明式组件 (53.39s – 66.72s · Bars 32..39 · Bridge)
 * Homage: Angled Oval Pill -> 2x4 Wireframe Bento Grid -> 4+1 Layered Stack ->
 *         Clock/Focus Icon -> 8-Petal Fortune Flower -> Fast Engine Disc ->
 *         3 Concentric Engineering Rings
 */
export function renderAct5(ctx, t, beat, audio) {
  drawGalleryBg(ctx);

  // ── 5A: 53.39s – 55.30s · Tilted Oval Pill Bridge (0:54 Homage) ────────────
  if (t < 55.3) {
    const u = seg(t, 53.39, 55.3);
    const out = easeInOutQuint(seg(t, 54.75, 55.3));
    const rot = lerp(0.36, 0, easeInOutCubic(u));

    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(rot);
    ctx.globalAlpha = 1 - out;

    const w = lerp(220, 250, u);
    const h = lerp(108, 120, u);
    // Outer concentric fine outline
    roundRectPath(ctx, -w / 2 - 48, -h / 2 - 48, w + 96, h + 96, (h + 96) / 2);
    ctx.strokeStyle = rgba('#71717a', 0.42);
    ctx.lineWidth = 2.2;
    ctx.stroke();

    // Inner matte black capsule
    roundRectPath(ctx, -w / 2, -h / 2, w, h, h / 2);
    ctx.fillStyle = PALETTE.ink;
    ctx.fill();

    ctx.beginPath();
    ctx.arc(-20, 0, 12, 0, Math.PI * 2);
    ctx.fillStyle = '#3f3f46';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(16, 0, 6, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(38, 0, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#a1a1aa';
    ctx.fill();
    ctx.restore();
    return;
  }

  // ── 5B: 55.30s – 57.55s · 2×4 Pastel Wireframe Bento Grid (0:56 Homage) ───
  if (t < 57.55) {
    const enter = easeOutQuint(seg(t, 55.3, 56.05));
    const stack = easeInOutQuint(seg(t, 57.0, 57.55));
    const colors = [
      '#34d399',
      '#60a5fa',
      '#fbbf24',
      '#a78bfa',
      '#f87171',
      '#38bdf8',
      '#818cf8',
      '#4ade80',
    ];

    ctx.save();
    ctx.translate(CX, CY);

    const cell = 138;
    const gap = 30;
    for (let i = 0; i < 8; i += 1) {
      const row = Math.floor(i / 4);
      const col = i % 4;
      const gx = (col - 1.5) * (cell + gap);
      const gy = (row - 0.5) * (cell + gap);
      // Staggered spring entrance & smooth collapse into central layered stack
      const delay = i * 0.04;
      const localEnter = appleSpring(seg(enter, delay, 1), 6.5, 8.5);
      const tx = lerp(gx * localEnter, (i - 3.5) * 28, stack);
      const ty = lerp(gy * localEnter, 0, stack);
      const w = lerp(cell, 390, stack);
      const h = lerp(cell, 310, stack);
      const rad = lerp(28, 12, stack);

      roundRectPath(ctx, tx - w / 2, ty - h / 2, w, h, rad);
      ctx.strokeStyle = rgba(colors[i], 0.65);
      ctx.lineWidth = lerp(2.6, 2.2, stack);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // ── 5C: 57.55s – 59.75s · 4+1 Ecosystem Adapters Layered Stack (0:58) ─────
  if (t < 59.75) {
    const u = seg(t, 57.55, 59.75);
    const collapse = easeInOutQuint(seg(t, 59.15, 59.75));
    const layers = [
      { dx: -120, scale: 0.72, col: '#94a3b8' },
      { dx: -82, scale: 0.81, col: '#64748b' },
      { dx: -44, scale: 0.9, col: '#f87171' },
      { dx: 120, scale: 0.72, col: '#34d399' },
      { dx: 82, scale: 0.81, col: '#38bdf8' },
      { dx: 44, scale: 0.9, col: '#fbbf24' },
      { dx: 0, scale: 1.0, col: '#f05a46' },
    ];

    ctx.save();
    ctx.translate(CX, CY);
    const breathe = Math.sin(u * Math.PI) * 24;

    for (const l of layers) {
      const dx = (l.dx + (l.dx !== 0 ? Math.sign(l.dx) * breathe : 0)) * (1 - collapse);
      const w = lerp(420 * l.scale, 224, collapse);
      const h = lerp(330 * l.scale, 224, collapse);
      const rad = lerp(12, 52, collapse);
      roundRectPath(ctx, dx - w / 2, -h / 2, w, h, rad);
      ctx.fillStyle = rgba('#f6f6f8', l.dx === 0 ? 0.92 : 0.45 * (1 - collapse));
      ctx.fill();
      ctx.strokeStyle = rgba(l.col, l.dx === 0 ? 0.75 : 0.55 * (1 - collapse));
      ctx.lineWidth = 2.4;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // ── 5D: 59.75s – 61.75s · Icon 1: Focus / Pomodoro Squircle (1:00 Music) ───
  if (t < 61.75) {
    const pop = appleSpring(seg(t, 59.75, 60.45), 6.5, 9.2);
    const morph = easeInOutQuint(seg(t, 61.2, 61.75));
    const size = lerp(224, 180, morph) * lerp(0.84, 1, pop);

    ctx.save();
    ctx.translate(CX, CY);
    ctx.globalAlpha = 1 - morph * 0.85;

    // Translucent porcelain squircle frame
    ctx.shadowColor = rgba('#000000', 0.06);
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 8;
    roundRectPath(ctx, -size / 2, -size / 2, size, size, 52);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = rgba('#000000', 0.06);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Vibrant gradient Pomodoro / Clock glyph inside
    const grad = ctx.createLinearGradient(-50, -55, 55, 55);
    grad.addColorStop(0, '#ec4899');
    grad.addColorStop(0.5, '#8b5cf6');
    grad.addColorStop(1, '#3b82f6');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 11;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 4, 54, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 1.55 * pop);
    ctx.stroke();

    // Crisp clock hands
    ctx.beginPath();
    ctx.moveTo(0, 4);
    ctx.lineTo(0, -24);
    ctx.moveTo(0, 4);
    ctx.lineTo(22, 16);
    ctx.stroke();

    // Top crown stem
    ctx.beginPath();
    ctx.moveTo(-16, -62);
    ctx.lineTo(16, -62);
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.restore();
    return;
  }

  // ── 5E: 61.75s – 63.75s · Icon 2: 8-Petal Fortune & Widget Lotus (1:02) ───
  if (t < 63.75) {
    const enter = appleSpring(seg(t, 61.75, 62.45), 6.2, 8.8);
    const fold = easeInOutQuint(seg(t, 63.2, 63.75));
    const spin = seg(t, 61.75, 63.75) * Math.PI * 0.65;
    const petalCols = [
      '#34d399',
      '#2dd4bf',
      '#38bdf8',
      '#60a5fa',
      '#a78bfa',
      '#22d3ee',
      '#4ade80',
      '#10b981',
    ];

    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(spin);

    const dist = lerp(52, 0, fold) * enter + audio.mid * 10;
    const rx = lerp(42, 54, fold) * enter;
    const ry = lerp(66, 54, fold) * enter;

    ctx.globalCompositeOperation = 'multiply';
    for (let i = 0; i < 8; i += 1) {
      const a = (i / 8) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(0, -dist, rx, ry, 0, 0, Math.PI * 2);
      ctx.fillStyle = rgba(
        lerpHex(petalCols[i], PALETTE.ink, fold),
        lerp(0.55, 0.9, fold),
      );
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // ── 5F: 63.75s – 65.25s · Icon 3: Declarative Zero-Eval Spark Disc (1:04) ─
  if (t < 65.25) {
    const enter = appleSpring(seg(t, 63.75, 64.25), 7.0, 9.5);
    const toRings = easeInOutQuint(seg(t, 64.75, 65.25));
    const r = lerp(112, 138, toRings) * lerp(0.86, 1, enter) + beat.pulse * 5;

    ctx.save();
    ctx.translate(CX, CY);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#1b1d1c';
    ctx.fill();

    // Vivid phosphor lime geometric lightning / speed glyph
    if (toRings < 0.75) {
      ctx.globalAlpha = 1 - toRings / 0.75;
      ctx.fillStyle = '#a3e635';
      ctx.beginPath();
      ctx.moveTo(10, -54);
      ctx.lineTo(-34, 8);
      ctx.lineTo(-2, 8);
      ctx.lineTo(-14, 56);
      ctx.lineTo(36, -10);
      ctx.lineTo(4, -10);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // ── 5G: 65.25s – 66.72s · Icon 4: 3 Concentric Engineering Rings (1:06) ───
  const _u = seg(t, 65.25, 66.72);
  const sweep = easeOutQuint(seg(t, 65.25, 66.15));
  const isolateRed = easeInOutCubic(seg(t, 66.22, 66.72));

  ctx.save();
  ctx.translate(CX, CY);

  // Dark backing disc fades cleanly into porcelain for Act VI's lone crimson ring
  if (isolateRed < 0.95) {
    ctx.globalAlpha = 1 - isolateRed;
    ctx.beginPath();
    ctx.arc(0, 0, 140, 0, Math.PI * 2);
    ctx.fillStyle = '#1b1d1c';
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const rings = [
    {
      r: lerp(108, 104, isolateRed),
      col: PALETTE.crimson,
      maxA: Math.PI * 2,
      keep: true,
    },
    { r: 78, col: '#84cc16', maxA: Math.PI * 1.55, keep: false },
    { r: 48, col: '#38bdf8', maxA: Math.PI * 1.25, keep: false },
  ];

  for (const rg of rings) {
    const aAlpha = rg.keep ? 1 : 1 - isolateRed;
    if (aAlpha <= 0.01) continue;
    ctx.save();
    ctx.globalAlpha = aAlpha;
    const endA = rg.keep
      ? -Math.PI / 2 + lerp(rg.maxA * 0.65 * sweep, Math.PI * 2, isolateRed)
      : -Math.PI / 2 + rg.maxA * sweep;
    ctx.beginPath();
    ctx.arc(0, 0, rg.r, -Math.PI / 2, endA);
    ctx.strokeStyle = rg.col;
    ctx.lineWidth = 22;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
}
