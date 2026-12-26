import {
  appleSpring,
  CX,
  CY,
  clamp,
  drawGalleryBg,
  easeInCubic,
  easeInOutCubic,
  easeInOutQuint,
  easeOutCubic,
  easeOutQuint,
  FONT_MONO,
  FONT_SCRIPT,
  lerp,
  lerpHex,
  PALETTE,
  rgba,
  roundRectPath,
  seg,
} from '../motion.js';

/**
 * Act I · 开场觉醒 (0.00s – 13.41s · Bars 0..7)
 * Homage: Macintosh "hello." -> Orbit Disc -> Click Wheel (<16ms) ->
 *         Optical Aperture -> Touch ID Fingerprint (02 Perms) ->
 *         Blue Checkmark (Zero Tracking) -> Twin Light/Dark Pills
 */
export function renderAct1(ctx, t, beat, audio) {
  drawGalleryBg(ctx);

  // ── 1A: 0.00s – 2.25s · Sculptural Blank Tab "hello." ──────────────────────
  if (t < 2.25) {
    const enter = appleSpring(seg(t, 0.05, 0.75), 7.2, 8.5);
    const morphOut = easeInOutQuint(seg(t, 1.65, 2.25));

    const w = lerp(218, 290, morphOut) * lerp(0.86, 1, enter);
    const h = lerp(268, 290, morphOut) * lerp(0.86, 1, enter);
    const rad = lerp(20, 145, morphOut);
    const fill = lerpHex('#dedfe3', '#6e7077', morphOut);

    ctx.save();
    ctx.translate(CX, CY);
    ctx.shadowColor = rgba('#000000', 0.08 * (1 - morphOut));
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 14;
    roundRectPath(ctx, -w / 2, -h / 2, w, h, rad);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // Inner recessed screen & minimal tab details fade out during circle morph
    const innerAlpha = 1 - easeOutCubic(seg(t, 1.55, 1.98));
    if (innerAlpha > 0.01) {
      ctx.globalAlpha = innerAlpha * enter;
      // Top micro tab strip
      roundRectPath(ctx, -78, -98, 156, 118, 12);
      ctx.fillStyle = '#f8f9fb';
      ctx.fill();
      ctx.strokeStyle = rgba('#000000', 0.08);
      ctx.lineWidth = 2;
      ctx.stroke();

      // Tiny horizontal slot (homage to Mac floppy slot / OmniBar slit)
      roundRectPath(ctx, 14, 54, 62, 7, 3.5);
      ctx.fillStyle = '#a1a4ad';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(-62, 57.5, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#b4b7bf';
      ctx.fill();

      // Animated cursive "hello." reveal with clipping wipe
      const writeU = easeOutCubic(seg(t, 0.25, 1.25));
      ctx.save();
      ctx.beginPath();
      ctx.rect(-74, -92, 148 * writeU, 108);
      ctx.clip();
      ctx.font = `italic 500 44px ${FONT_SCRIPT}`;
      ctx.fillStyle = PALETTE.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('hello.', 0, -38);
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // ── 1B: 2.25s – 3.95s · Concentric Orbit Disc (50x Daily Rhythm) ───────────
  if (t < 3.95) {
    const u = seg(t, 2.25, 3.95);
    const toWheel = easeInOutQuint(seg(t, 3.4, 3.95));
    const rOuter = lerp(145, 174, toWheel) + beat.pulse * 4;

    ctx.save();
    ctx.translate(CX, CY);

    // Outer disc
    ctx.beginPath();
    ctx.arc(0, 0, rOuter, 0, Math.PI * 2);
    ctx.fillStyle = lerpHex('#6e7077', '#d2d4da', toWheel);
    ctx.fill();

    // Inner track ring
    ctx.beginPath();
    ctx.arc(0, 0, rOuter * 0.72, 0, Math.PI * 2);
    ctx.strokeStyle = rgba('#ffffff', 0.45 * (1 - toWheel));
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // Orbiting white pearls (homage to 0:02 orbiting circles)
    const rot = u * Math.PI * 2.2;
    const orbs = [
      { dist: rOuter * 0.42, rad: 34, angle: rot + 0.35 },
      { dist: rOuter * 0.74, rad: 15, angle: rot - 0.15 },
      { dist: rOuter * 0.18, rad: 14, angle: -rot * 1.4 },
    ];
    for (const o of orbs) {
      const ox = Math.cos(o.angle) * o.dist * (1 - toWheel);
      const oy = Math.sin(o.angle) * o.dist * (1 - toWheel);
      ctx.beginPath();
      ctx.arc(ox, oy, lerp(o.rad, 62, toWheel * 0.35), 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.globalAlpha = 1 - toWheel * 0.7;
      ctx.fill();
    }

    // Center white wheel hub emerges as we transition into 1C
    if (toWheel > 0.05) {
      ctx.globalAlpha = toWheel;
      ctx.beginPath();
      ctx.arc(0, 0, 62 * toWheel, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // ── 1C: 3.95s – 5.85s · Precision Click-Wheel Dial (<16ms Cold Start) ──────
  if (t < 5.85) {
    const shrink = easeInOutQuint(seg(t, 5.25, 5.85));
    const rOuter = lerp(174, 72, shrink);
    const rInner = lerp(62, 42, shrink);
    const dialColor = lerpHex('#d2d4da', '#222026', shrink);
    const sweepAngle = -Math.PI / 2 + easeOutQuint(seg(t, 4.05, 5.15)) * Math.PI * 2;

    ctx.save();
    ctx.translate(CX, CY);

    // Wheel body
    ctx.beginPath();
    ctx.arc(0, 0, rOuter, 0, Math.PI * 2);
    ctx.fillStyle = dialColor;
    ctx.fill();

    // Cobalt high-speed <16ms sweep arc
    if (shrink < 0.7) {
      ctx.save();
      ctx.globalAlpha = 1 - shrink / 0.7;
      ctx.beginPath();
      ctx.arc(0, 0, (rOuter + rInner) / 2, -Math.PI / 2, sweepAngle);
      ctx.strokeStyle = rgba(PALETTE.cobalt, 0.24);
      ctx.lineWidth = rOuter - rInner;
      ctx.stroke();

      // Leading crisp hand
      const hx = Math.cos(sweepAngle) * (rOuter - 10);
      const hy = Math.sin(sweepAngle) * (rOuter - 10);
      ctx.beginPath();
      ctx.moveTo(
        Math.cos(sweepAngle) * (rInner + 6),
        Math.sin(sweepAngle) * (rInner + 6),
      );
      ctx.lineTo(hx, hy);
      ctx.strokeStyle = PALETTE.cobalt;
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Crisp cardinal micro-labels (homage to iPod Click Wheel MENU / PLAY)
      ctx.font = `700 18px ${FONT_MONO}`;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('16ms', 0, -118);
      ctx.fillText('0ms', 0, 118);
      ctx.fillText('L1', -118, 0);
      ctx.fillText('BOOT', 118, 0);
      ctx.restore();
    }

    // Center white core
    ctx.beginPath();
    ctx.arc(0, 0, rInner, 0, Math.PI * 2);
    ctx.fillStyle = lerpHex('#ffffff', '#312e36', shrink);
    ctx.fill();

    if (shrink < 0.5) {
      ctx.globalAlpha = 1 - shrink * 2;
      ctx.font = `700 22px ${FONT_MONO}`;
      ctx.fillStyle = PALETTE.ink;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('<16ms', 0, 1);
    }
    ctx.restore();
    return;
  }

  // ── 1D: 5.85s – 7.60s · Dark Optical Aperture & 300ms Blink Shutter ────────
  if (t < 7.6) {
    const u = seg(t, 5.85, 7.6);
    const bloomOut = easeInOutCubic(seg(t, 7.15, 7.6));
    const r = lerp(72, 92, bloomOut) + beat.pulse * 5;
    // Quick stylized blink shutter right around 6.55s
    const blinkAmt = Math.sin(seg(t, 6.35, 6.85) * Math.PI);

    ctx.save();
    ctx.translate(CX, CY);
    ctx.scale(1, 1 - blinkAmt * 0.86);

    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = lerpHex('#222026', PALETTE.crimson, bloomOut * 0.65);
    ctx.fill();

    // Inner optical rings
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2);
    ctx.strokeStyle = rgba('#ffffff', 0.45 * (1 - bloomOut));
    ctx.lineWidth = 3;
    ctx.stroke();

    // Glint crescent rotating smoothly
    const rot = u * Math.PI * 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.5, rot, rot + 1.85);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(0, 0, r * 0.25, 0, Math.PI * 2);
    ctx.fillStyle = '#0e0d12';
    ctx.globalAlpha = 1 - bloomOut;
    ctx.fill();
    ctx.restore();
    return;
  }

  // ── 1E: 7.60s – 9.75s · Crimson "02" Permissions Security Fingerprint ──────
  if (t < 9.75) {
    const enter = easeOutQuint(seg(t, 7.6, 8.35));
    const collapse = easeInOutQuint(seg(t, 9.2, 9.75));
    const ringCount = 8;

    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(lerp(-0.25, 0.12, seg(t, 7.6, 9.75)));

    for (let i = 0; i < ringCount; i += 1) {
      const frac = (i + 1) / ringCount;
      const baseR = lerp(18, 126, frac);
      const r = lerp(baseR * enter, 68, collapse);
      const arcStart = i * 1.15 + Math.sin(i * 2.1) * 0.4;
      const arcLen = lerp(Math.PI * 1.38, Math.PI * 2, collapse);
      const col = lerpHex(PALETTE.crimson, PALETTE.cobalt, collapse);

      ctx.beginPath();
      ctx.arc(0, 0, r, arcStart, arcStart + arcLen);
      ctx.strokeStyle = col;
      ctx.lineWidth = lerp(5.5, 6.5, collapse);
      ctx.lineCap = 'round';
      ctx.globalAlpha = collapse > 0.2 ? (i === 4 ? 1 : 1 - collapse) : 0.92;
      ctx.stroke();

      // Secondary broken ridge for organic fingerprint silhouette
      if (collapse < 0.7 && i > 1) {
        ctx.beginPath();
        ctx.arc(0, 0, r, arcStart + arcLen + 0.28, arcStart + Math.PI * 1.88);
        ctx.strokeStyle = PALETTE.crimson;
        ctx.lineWidth = 5.5;
        ctx.globalAlpha = 0.85 * (1 - collapse / 0.7);
        ctx.stroke();
      }
    }

    // Crisp "02" badge pulsing gently at the fingerprint center
    const labelAlpha =
      easeOutCubic(seg(t, 8.0, 8.4)) * (1 - easeInCubic(seg(t, 9.05, 9.35)));
    if (labelAlpha > 0.01) {
      ctx.rotate(-lerp(-0.25, 0.12, seg(t, 7.6, 9.75)));
      ctx.globalAlpha = labelAlpha;
      ctx.beginPath();
      ctx.arc(0, 0, 34, 0, Math.PI * 2);
      ctx.fillStyle = '#ededf0';
      ctx.fill();
      ctx.font = `700 28px ${FONT_MONO}`;
      ctx.fillStyle = PALETTE.crimson;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('02', 0, 1);
    }
    ctx.restore();
    return;
  }

  // ── 1F: 9.75s – 11.55s · Cobalt Zero-Tracking Checkmark ✓ ──────────────────
  if (t < 11.55) {
    const checkDraw = easeOutQuint(seg(t, 9.85, 10.45));
    const splitOut = easeInOutQuint(seg(t, 11.05, 11.55));
    const r = lerp(68, 28, splitOut) + beat.pulse * 4;

    ctx.save();
    ctx.translate(CX, CY);

    if (splitOut < 0.85) {
      ctx.globalAlpha = 1 - splitOut / 0.85;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.strokeStyle = PALETTE.cobalt;
      ctx.lineWidth = 6.5;
      ctx.stroke();

      // Animated vector checkmark path: (-26, 2) -> (-7, 21) -> (28, -18)
      const p1 = Math.min(1, checkDraw * 2.2);
      const p2 = clamp((checkDraw - 0.42) / 0.58);
      ctx.beginPath();
      ctx.moveTo(-25, 2);
      ctx.lineTo(lerp(-25, -7, p1), lerp(2, 20, p1));
      if (p2 > 0) {
        ctx.lineTo(lerp(-7, 27, p2), lerp(20, -18, p2));
      }
      ctx.strokeStyle = PALETTE.cobalt;
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    // Twin capsules emerge horizontally right as checkmark splits
    if (splitOut > 0.15) {
      const s = seg(splitOut, 0.15, 1);
      const sep = lerp(0, 128, easeOutCubic(s));
      const pw = lerp(36, 114, s);
      const ph = lerp(36, 56, s);
      ctx.globalAlpha = s;

      // Left Light Mode pill
      roundRectPath(ctx, -sep - pw / 2, -ph / 2, pw, ph, ph / 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      // Right Dark Mode pill
      roundRectPath(ctx, sep - pw / 2, -ph / 2, pw, ph, ph / 2);
      ctx.fillStyle = PALETTE.ink;
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // ── 1G: 11.55s – 13.41s · Twin Light / Dark Mode Pills Orbit & Collide ─────
  const u = seg(t, 11.55, 13.41);
  // Orbit gracefully, then whip inward right at 13.41s (Bar 8 DROP!)
  const collide = easeInCubic(seg(t, 12.88, 13.41));
  const angle = easeInOutCubic(u) * Math.PI * 1.18;
  const dist = lerp(128, 0, collide) + audio.rms * 14;
  const pw = lerp(114, 58, collide);
  const ph = 56;

  ctx.save();
  ctx.translate(CX, CY);
  ctx.rotate(angle);

  // Light Mode capsule (left)
  ctx.save();
  ctx.translate(-dist, 0);
  ctx.shadowColor = rgba('#000000', 0.08);
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRectPath(ctx, -pw / 2, -ph / 2, pw, ph, ph / 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.beginPath();
  ctx.arc(pw * 0.2, 0, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = '#9ca3af';
  ctx.fill();
  ctx.restore();

  // Dark Mode capsule (right)
  ctx.save();
  ctx.translate(dist, 0);
  ctx.shadowColor = rgba('#000000', 0.14);
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 6;
  roundRectPath(ctx, -pw / 2, -ph / 2, pw, ph, ph / 2);
  ctx.fillStyle = PALETTE.ink;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.beginPath();
  ctx.arc(-pw * 0.2, 0, 5.5, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.restore();

  ctx.restore();
}
