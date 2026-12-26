import {
  CX,
  CY,
  drawGalleryBg,
  easeInCubic,
  easeInOutCubic,
  easeInOutQuint,
  easeOutQuint,
  lerp,
  lerpHex,
  PALETTE,
  roundRectPath,
  seg,
} from '../motion.js';

/** Sample a smooth heart curve centered at (0, 0) for morphing from a circle */
function sampleHeartPoint(theta, scale) {
  const s = Math.sin(theta);
  const c = Math.cos(theta);
  const x = 16 * s * s * s;
  const y = -(
    13 * c -
    5 * Math.cos(2 * theta) -
    2 * Math.cos(3 * theta) -
    Math.cos(4 * theta)
  );
  return [x * scale, y * scale];
}

/**
 * Act VI · 开源初心与心跳高潮 (66.72s – 73.38s · Bars 40..43 · MAX PEAK @ 72.0s)
 * Homage: Single Crimson Ring -> Live BGM-Beating Red Heart ->
 *         72.0s Monumental Solid Red Circle -> Sleek Side-Profile Card Spine
 */
export function renderAct6(ctx, t, beat, audio) {
  drawGalleryBg(ctx);

  // ── 6A: 66.72s – 71.35s · Crimson Ring -> Live BGM-Synced Beating Heart ────
  if (t < 71.35) {
    const toHeart = easeInOutQuint(seg(t, 68.75, 69.75));
    const fillIn = easeInOutCubic(seg(t, 70.85, 71.35));
    // Authentic physical heartbeat synced to real BGM bass + rhythmic pulse!
    const heartBeat =
      1 + (audio.bass * 0.14 + beat.pulse * 0.08) * (0.4 + 0.6 * toHeart);
    const ringR = 102 * heartBeat;
    const heartScale = 6.2 * heartBeat;

    ctx.save();
    ctx.translate(CX, CY);

    const steps = 120;
    ctx.beginPath();
    for (let i = 0; i <= steps; i += 1) {
      const theta = (i / steps) * Math.PI * 2;
      const cx = Math.sin(theta) * ringR;
      const cy = -Math.cos(theta) * ringR;
      const [hx, hy] = sampleHeartPoint(theta, heartScale);
      const px = lerp(cx, hx, toHeart);
      const py = lerp(cy, hy, toHeart);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();

    if (fillIn > 0.01) {
      ctx.fillStyle = PALETTE.crimson;
      ctx.globalAlpha = fillIn;
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    ctx.strokeStyle = PALETTE.crimson;
    ctx.lineWidth = lerp(22, 16, toHeart);
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
    return;
  }

  // ── 6B: 71.35s – 73.38s · 72.0s MAX PEAK! Monumental Crimson Disc -> Spine ─
  const swell = easeOutQuint(seg(t, 71.35, 72.15));
  const compress = easeInOutQuint(seg(t, 72.85, 73.38));

  ctx.save();
  ctx.translate(CX, CY);

  if (compress < 0.08) {
    const r = lerp(110, 268, swell) + audio.bass * 26;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = '#dc2626';
    ctx.fill();
  } else {
    // Compresses horizontally into Act VII's sleek vertical side-profile card spine!
    const w = lerp(536, 72, compress);
    const h = lerp(536, 268, compress);
    const rad = Math.min(w, h) / 2;
    roundRectPath(ctx, -w / 2, -h / 2, w, h, rad);
    ctx.fillStyle = lerpHex('#dc2626', '#d8dbe2', easeInCubic(compress));
    ctx.fill();

    // Preserve the signature crimson crown dot as the silver spine forms
    if (compress > 0.45) {
      const dotA = seg(compress, 0.45, 1);
      ctx.globalAlpha = dotA;
      ctx.beginPath();
      ctx.arc(0, -56, 13, 0, Math.PI * 2);
      ctx.fillStyle = '#dc2626';
      ctx.fill();
    }
  }
  ctx.restore();
}
