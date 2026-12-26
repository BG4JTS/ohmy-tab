import {
  appleSpring,
  CX,
  CY,
  drawGalleryBg,
  drawImageCircle,
  easeInCubic,
  easeInOutCubic,
  easeInOutQuint,
  easeOutCubic,
  FONT_MONO,
  H,
  lerp,
  lerpHex,
  PALETTE,
  rgba,
  roundRectPath,
  seg,
  W,
} from '../motion.js';

/**
 * Act III · 交互手感与壁纸引擎 3.0 (26.74s – 40.06s · Bars 16..23)
 * Homage: Origami Fold (OmniBar 2.0) -> Twin Styluses (= & >) ->
 *         Wire Loop (Pointer+FLIP Spring) -> AirPods Pop (.pkg Pack) ->
 *         Siri Wave (Live BGM FFT!) -> HomePod Mesh + Live 60fps WE Portal
 */
export function renderAct3(ctx, t, beat, audio, assets) {
  drawGalleryBg(ctx);

  // ── 3A: 26.74s – 29.35s · Architectural Origami Fold -> OmniBar 2.0 ────────
  if (t < 29.35) {
    const _u = seg(t, 26.74, 29.35);
    const fold = easeInOutCubic(seg(t, 26.74, 28.05));
    const openPill = appleSpring(seg(t, 28.05, 28.85), 6.8, 9.2);
    const exit = easeInOutQuint(seg(t, 28.9, 29.35));

    ctx.save();
    ctx.translate(CX, CY);

    if (t < 28.1) {
      // Crisp side-elevation origami geometry (homage to 0:28 laptop line art)
      const upperA = lerp(-Math.PI * 0.38, -Math.PI * 0.14, fold);
      const lowerA = lerp(Math.PI * 0.62, Math.PI * 0.88, fold);
      const len = 185;

      ctx.strokeStyle = PALETTE.graphite;
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Center horizontal deck
      ctx.beginPath();
      ctx.moveTo(-92, 0);
      ctx.lineTo(92, 0);
      ctx.stroke();

      // Upper lid folding
      ctx.beginPath();
      ctx.moveTo(78, -8);
      ctx.lineTo(78 + Math.cos(upperA) * len, -8 + Math.sin(upperA) * len);
      ctx.stroke();

      // Lower stand folding
      ctx.beginPath();
      ctx.moveTo(-78, 10);
      ctx.lineTo(-78 + Math.cos(lowerA) * len, 10 + Math.sin(lowerA) * len);
      ctx.stroke();
    } else {
      // Snaps cleanly into OmniBar 2.0 pill -> then tilts into twin styluses
      const pw = lerp(460, 140, exit) * lerp(0.55, 1, openPill);
      const ph = lerp(76, 16, exit);
      ctx.rotate(lerp(0, -1.25, exit));

      ctx.shadowColor = rgba('#000000', 0.09 * (1 - exit));
      ctx.shadowBlur = 26;
      ctx.shadowOffsetY = 10;
      roundRectPath(ctx, -pw / 2, -ph / 2, pw, ph, ph / 2);
      ctx.fillStyle = lerpHex('#ffffff', PALETTE.graphite, exit);
      ctx.fill();
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = rgba('#000000', 0.08 * (1 - exit));
      ctx.lineWidth = 2;
      ctx.stroke();

      if (exit < 0.4) {
        ctx.globalAlpha = (1 - exit / 0.4) * openPill;
        // Left cobalt badge + crisp inline prompt
        roundRectPath(ctx, -pw / 2 + 16, -20, 40, 40, 20);
        ctx.fillStyle = PALETTE.cobalt;
        ctx.fill();
        ctx.font = `600 22px ${FONT_MONO}`;
        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('>', -pw / 2 + 36, 1);

        ctx.font = `600 25px ${FONT_MONO}`;
        ctx.fillStyle = PALETTE.ink;
        ctx.textAlign = 'left';
        ctx.fillText('= 299 * 0.85', -pw / 2 + 76, 1);

        ctx.fillStyle = PALETTE.cobalt;
        ctx.textAlign = 'right';
        ctx.fillText('254.15', pw / 2 - 26, 1);
      }
    }
    ctx.restore();
    return;
  }

  // ── 3B: 29.35s – 31.40s · Twin Command Styluses (Homage: 0:30 Twin Pencils) ─
  if (t < 31.4) {
    const u = seg(t, 29.35, 31.4);
    const out = easeInOutCubic(seg(t, 30.85, 31.4));
    const slide = Math.sin(u * Math.PI * 2) * 32;

    ctx.save();
    ctx.translate(CX, CY);
    ctx.rotate(lerp(0.28, 0.62, out));

    const bars = [
      { x: -16, dy: -slide, col: PALETTE.graphite, tip: '#ffffff' },
      { x: 16, dy: slide, col: '#52525b', tip: PALETTE.cobalt },
    ];
    for (const b of bars) {
      ctx.save();
      ctx.translate(b.x * (1 - out), b.dy * (1 - out));
      const h = lerp(210, 420, out);
      const w = lerp(14, 4, out);
      roundRectPath(ctx, -w / 2, -h / 2, w, h, w / 2);
      ctx.fillStyle = lerpHex(b.col, '#ffffff', out);
      ctx.fill();

      // White machined collar accent
      if (out < 0.5) {
        ctx.fillStyle = b.tip;
        ctx.fillRect(-w / 2, h * 0.28, w, 26);
      }
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // ── 3C: 31.40s – 33.40s · Pointer+FLIP Spring Bezier Ribbon (0:32 Wire Loop)
  if (t < 33.4) {
    const u = seg(t, 31.4, 33.4);
    const snap = easeInOutQuint(seg(t, 32.85, 33.4));

    ctx.save();
    // Graceful diagonal luminous white ribbon with a central FLIP spring loop
    ctx.shadowColor = rgba('#18181b', 0.14);
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 4;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = lerp(7.5, 11, snap);
    ctx.lineCap = 'round';

    const loopR = lerp(56, 42, snap) + beat.pulse * 6;
    const sweep = easeInOutCubic(u);

    ctx.beginPath();
    // Entry cable from bottom-left
    const x0 = lerp(CX - 340, CX, snap);
    const y0 = lerp(H + 40, CY + 80, snap);
    const x1 = lerp(CX + 380, CX, snap);
    const y1 = lerp(-40, CY - 90, snap);

    ctx.moveTo(x0, y0);
    ctx.bezierCurveTo(
      CX - 140 * (1 - snap),
      CY + 140 * (1 - snap),
      CX - loopR * 1.4,
      CY + loopR * 0.9,
      CX,
      CY - loopR,
    );
    ctx.bezierCurveTo(
      CX + loopR * 1.5,
      CY - loopR * 0.8,
      CX + loopR * 1.1,
      CY + loopR * 1.2,
      CX - loopR * 0.7,
      CY + loopR * 0.2,
    );
    ctx.bezierCurveTo(
      CX - loopR * 1.1,
      CY - loopR * 0.5,
      CX + 120 * (1 - snap),
      CY - 160 * (1 - snap),
      x1,
      y1,
    );
    ctx.stroke();

    // Tiny dragged node bead gliding along the upper sweep
    const bx = lerp(CX + 40, x1 - 40, sweep);
    const by = lerp(CY - 60, y1 + 40, sweep);
    ctx.beginPath();
    ctx.arc(bx, by, lerp(11, 20, snap), 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.restore();
    return;
  }

  // ── 3D: 33.40s – 35.40s · 33.4s Breath Dip: ".pkg" Dynamic Pack Case Pop ───
  if (t < 35.4) {
    const pop = appleSpring(seg(t, 33.4, 34.15), 6.2, 9.8);
    const flatten = easeInOutQuint(seg(t, 34.9, 35.4));
    const cw = lerp(164, 520, flatten);
    const ch = lerp(182, 4, flatten);
    const cr = lerp(34, 2, flatten);

    ctx.save();
    ctx.translate(CX, CY + 46 * (1 - flatten));

    // Floating dual particle / shader badges rising out of the case (homage to AirPods!)
    const rise = appleSpring(seg(t, 33.6, 34.45), 6.5, 8.8) * (1 - flatten);
    if (rise > 0.02) {
      for (const dir of [-1, 1]) {
        ctx.save();
        ctx.translate(dir * 34, -126 * rise - 42);
        ctx.globalAlpha = 1 - flatten;
        ctx.shadowColor = rgba('#000000', 0.08);
        ctx.shadowBlur = 14;
        ctx.shadowOffsetY = 6;
        // Rounded badge head + sleek stem
        roundRectPath(ctx, -18, -28, 36, 34, 16);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
        roundRectPath(ctx, -7, 2, 14, 54, 7);
        ctx.fill();
        ctx.shadowColor = 'transparent';
        ctx.beginPath();
        ctx.arc(dir * -5, -11, 5, 0, Math.PI * 2);
        ctx.fillStyle = dir < 0 ? PALETTE.teal : PALETTE.cobalt;
        ctx.fill();
        ctx.restore();
      }
    }

    // Matte white .pkg case body
    ctx.shadowColor = rgba('#000000', 0.09 * (1 - flatten));
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 12;
    roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, cr);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.shadowColor = 'transparent';

    if (flatten < 0.5) {
      ctx.globalAlpha = (1 - flatten * 2) * pop;
      // Lid seam hairline
      ctx.strokeStyle = rgba('#000000', 0.08);
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-cw / 2 + 6, -ch * 0.16);
      ctx.lineTo(cw / 2 - 6, -ch * 0.16);
      ctx.stroke();

      // Tiny crisp ".pkg" engraving
      ctx.font = `700 20px ${FONT_MONO}`;
      ctx.fillStyle = '#9ca3af';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('.pkg', 0, ch * 0.16);
    }
    ctx.restore();
    return;
  }

  // ── 3E: 35.40s – 37.45s · LIVE Real-BGM FFT Spectrum Wave (Siri Homage!) ───
  if (t < 37.45) {
    const enter = easeOutCubic(seg(t, 35.4, 35.75));
    const coil = easeInOutQuint(seg(t, 36.9, 37.45));
    const ampScale = enter * (1 - coil * 0.85);
    // Live audio-reactive amplitude directly from bgm-envelope.json!
    const energy = 0.45 + audio.bass * 0.75 + audio.mid * 0.55;

    ctx.save();
    // Hairline studio horizon across entire 1920px stage
    ctx.strokeStyle = rgba('#ffffff', 0.9 * (1 - coil));
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, CY);
    ctx.lineTo(W, CY);
    ctx.stroke();

    // 4 overlapping luminous translucent Gaussian spectral ribbons
    const waves = [
      { col: '#06b6d4', freq: 2.3, phase: t * 6.2, gain: 68 * energy, shift: -55 },
      { col: '#2563eb', freq: 3.1, phase: -t * 5.4, gain: 58 * energy, shift: 35 },
      {
        col: '#10b981',
        freq: 1.9,
        phase: t * 4.8 + 1.2,
        gain: 50 * energy,
        shift: -15,
      },
      {
        col: '#8b5cf6',
        freq: 3.6,
        phase: -t * 7.1 + 2.4,
        gain: 42 * energy,
        shift: 15,
      },
    ];

    ctx.globalCompositeOperation = 'multiply';
    for (const wv of waves) {
      ctx.beginPath();
      const span = lerp(420, 90, coil);
      ctx.moveTo(CX - span, CY);
      for (let x = -span; x <= span; x += 6) {
        const nx = x / span;
        const env = Math.exp(-nx * nx * 4.8);
        const y =
          Math.sin(nx * Math.PI * wv.freq + wv.phase) * wv.gain * env * ampScale;
        ctx.lineTo(CX + x + wv.shift * (1 - coil), CY - Math.abs(y));
      }
      for (let x = span; x >= -span; x -= 6) {
        const nx = x / span;
        const env = Math.exp(-nx * nx * 4.8);
        const y =
          Math.sin(nx * Math.PI * wv.freq + wv.phase) * wv.gain * env * ampScale;
        ctx.lineTo(CX + x + wv.shift * (1 - coil), CY + Math.abs(y));
      }
      ctx.closePath();
      ctx.fillStyle = rgba(wv.col, 0.58 * (1 - coil * 0.7));
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // ── 3F: 37.45s – 40.06s · WebGL2 Radial Mesh Halo + Live 60fps WE Portal ───
  const bloom = appleSpring(seg(t, 37.45, 38.25), 6.2, 8.2);
  const snapStop = easeInCubic(seg(t, 39.68, 40.06));
  const outerR = lerp(40, 292, bloom) * lerp(1, 0.58, snapStop) + audio.bass * 12;
  const portalR = lerp(18, 128, bloom) * lerp(1, 0.72, snapStop);

  ctx.save();
  ctx.translate(CX, CY);

  // Delicate HomePod-homage concentric spirograph mesh (48 sculptural rings)
  const meshAlpha = (1 - snapStop) * bloom;
  if (meshAlpha > 0.01) {
    ctx.save();
    ctx.rotate(t * 0.22);
    const rings = 48;
    for (let i = 0; i < rings; i += 1) {
      const a = (i / rings) * Math.PI;
      ctx.save();
      ctx.rotate(a);
      ctx.beginPath();
      ctx.ellipse(0, 0, outerR, outerR * 0.44, 0, 0, Math.PI * 2);
      ctx.strokeStyle =
        i % 2 === 0
          ? rgba('#ffffff', 0.85 * meshAlpha)
          : rgba('#9ca3af', 0.34 * meshAlpha);
      ctx.lineWidth = 1.9;
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  // Soft silver bezel ring framing the real 60fps Wallpaper Engine portal
  ctx.beginPath();
  ctx.arc(0, 0, portalR + 12, 0, Math.PI * 2);
  ctx.fillStyle = lerpHex('#ffffff', PALETTE.ink, snapStop);
  ctx.fill();

  // Live 60fps Wallpaper Engine .pkg scene frame inside the optical center!
  const weFrames = assets.weFrames || [];
  if (weFrames.length > 0 && snapStop < 0.85) {
    const frameIdx = Math.floor(((t - 37.45) * 60) % weFrames.length);
    const img = weFrames[Math.max(0, frameIdx)];
    drawImageCircle(ctx, img, 0, 0, portalR, 1 - snapStop);
  } else {
    // Fallback luminous shader core if WE frames unavailable
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, portalR);
    g.addColorStop(0, '#38bdf8');
    g.addColorStop(0.5, '#818cf8');
    g.addColorStop(1, '#1e1b4b');
    ctx.beginPath();
    ctx.arc(0, 0, portalR, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
  }

  // Crisp inner ring tightening on the 40.0s dramatic musical stop
  if (snapStop > 0.1) {
    ctx.beginPath();
    ctx.arc(0, 0, lerp(portalR + 12, 168, snapStop), 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = lerp(8, 66, snapStop);
    ctx.stroke();
  }
  ctx.restore();
}
