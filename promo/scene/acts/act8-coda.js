import {
  CX,
  CY,
  drawGalleryBg,
  drawOhMyTabMark,
  easeInCubic,
  easeOutCubic,
  easeOutQuint,
  FONT_SANS,
  lerp,
  PALETTE,
  seg,
} from '../motion.js';

/**
 * Act VIII · 致敬落版与纯粹留白 (86.71s – 100.0s · Bars 52..60 · Silence @ 93.5s)
 * Homage:
 *   87.6s–90.0s : "给人们趁手的工具。"          (Give people wonderful tools)
 *   90.0s–93.35s: "生来顺手，生而由你。"         (And they'll do wonderful things)
 *   93.4s–100.0s: Pure Silence + Centered OhMyTab Logo
 */
export function renderAct8(ctx, t) {
  drawGalleryBg(ctx);

  // ── Line 1: 87.55s – 90.05s · "给人们趁手的工具。" ─────────────────────────
  if (t >= 87.55 && t < 90.05) {
    const fadeIn = easeOutCubic(seg(t, 87.55, 88.15));
    const fadeOut = 1 - easeInCubic(seg(t, 89.55, 90.05));
    const alpha = fadeIn * fadeOut;
    const dy = lerp(10, 0, fadeIn);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `500 38px ${FONT_SANS}`;
    ctx.fillStyle = '#1d1d1f';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('给人们趁手的工具。', CX, CY + dy);
    ctx.restore();
    return;
  }

  // ── Line 2: 90.05s – 93.35s · "生来顺手，生而由你。" ───────────────────────
  if (t >= 90.05 && t < 93.35) {
    const fadeIn = easeOutCubic(seg(t, 90.05, 90.65));
    const fadeOut = 1 - easeInCubic(seg(t, 92.85, 93.35));
    const alpha = fadeIn * fadeOut;
    const dy = lerp(10, 0, fadeIn);

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `600 44px ${FONT_SANS}`;
    ctx.fillStyle = PALETTE.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('生来顺手，生而由你。', CX, CY - 10 + dy);

    ctx.font = `400 20px ${FONT_SANS}`;
    ctx.fillStyle = '#71717a';
    ctx.fillText('Ready from tab one. Built to be yours.', CX, CY + 38 + dy);
    ctx.restore();
    return;
  }

  // ── Pure Silent Coda: 93.40s – 100.0s · Iconic Centered OhMyTab Logo ──────
  if (t >= 93.4) {
    const fadeIn = easeOutQuint(seg(t, 93.4, 94.2));
    const fadeOut = 1 - easeInCubic(seg(t, 98.7, 99.9));
    const alpha = fadeIn * fadeOut;
    const scale = lerp(0.92, 1.0, fadeIn);

    ctx.save();
    ctx.globalAlpha = alpha;
    drawOhMyTabMark(ctx, CX, CY - 26, 136 * scale, {
      bg: '#1c1c20',
      tileMain: '#ffffff',
      tileAccent: '#34d399',
      tileSub: '#94a3b8',
      radiusRatio: 0.24,
      alpha: 1,
    });

    ctx.font = `600 34px ${FONT_SANS}`;
    ctx.fillStyle = '#1d1d1f';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('OhMyTab', CX, CY + 78);

    ctx.font = `400 18px ${FONT_SANS}`;
    ctx.fillStyle = '#6e6e73';
    ctx.fillText('v1.1  ·  Chrome & Edge  ·  GPL-3.0 Open Source', CX, CY + 116);
    ctx.restore();
  }
}
