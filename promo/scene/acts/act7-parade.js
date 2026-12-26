import {
  appleSpring,
  CX,
  CY,
  drawGalleryBg,
  drawImageCover,
  easeInOutCubic,
  easeInOutQuint,
  easeOutQuint,
  FONT_MONO,
  FONT_SANS,
  lerp,
  PALETTE,
  RAINBOW_8,
  rgba,
  roundRectPath,
  seg,
} from '../motion.js';

const WIDGET_CARDS = [
  { name: '时钟', sub: '09:30', col: PALETTE.cobalt },
  { name: '每日运势', sub: '上上签', col: PALETTE.coral },
  { name: '今天吃什么', sub: '兰州拉面', col: PALETTE.amber },
  { name: '天气', sub: '22° 晴', col: '#0284c7' },
  { name: '番茄钟', sub: '25:00', col: PALETTE.crimson },
  { name: 'GitHub', sub: 'PR +4', col: PALETTE.ink },
  { name: 'B站动态', sub: '新稿件', col: '#fb7299' },
  { name: '全网热榜', sub: 'TOP 10', col: PALETTE.iris },
  { name: '待办清单', sub: '3 / 4', col: PALETTE.sage },
  { name: '摸鱼倒计', sub: '3 天', col: PALETTE.teal },
  { name: '一言诗词', sub: '清风来', col: '#6366f1' },
  { name: '每日饮水', sub: '6 / 8', col: '#06b6d4' },
  { name: '习惯热力', sub: '21 天', col: '#16a34a' },
  { name: 'RSS 订阅', sub: '12 新', col: '#ea580c' },
  { name: '世界时钟', sub: 'UTC+8', col: '#475569' },
];

function drawMiniWidgetBadge(ctx, x, y, w, h, item) {
  ctx.save();
  ctx.translate(x, y);
  // Crisp outer colored bezel band (homage to 3x5 colorful Apple Watch bands!)
  ctx.shadowColor = rgba('#000000', 0.08);
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 6;
  roundRectPath(ctx, -w / 2, -h / 2, w, h, 30);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = item.col;
  ctx.lineWidth = 7;
  ctx.stroke();

  // Accent pill header + subtle tonal corner dot
  roundRectPath(ctx, -w / 2 + 22, -h / 2 + 20, 48, 12, 6);
  ctx.fillStyle = item.col;
  ctx.fill();

  // Crisp micro title & metric
  ctx.font = `700 26px ${FONT_SANS}`;
  ctx.fillStyle = PALETTE.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(item.name, -w / 2 + 22, 4);

  ctx.font = `600 20px ${FONT_MONO}`;
  ctx.fillStyle = PALETTE.muted;
  ctx.fillText(item.sub, -w / 2 + 22, 40);
  ctx.restore();
}

/**
 * Act VII · 旗舰实机万花筒巡游 (73.38s – 86.71s · Bars 44..51)
 * Homage: Side Watch Crown -> 3x5 Rolling Parade Wall (15 OhMyTab Widgets) ->
 *         Twin-to-Single Hero Real Retina 3-Paradigm Sweep ->
 *         Coral Portrait Card -> 6-Theme Real Retina Fan -> 8-Blade Color Pinwheel
 */
export function renderAct7(ctx, t, _beat, audio, assets) {
  drawGalleryBg(ctx);

  // ── 7A: 73.38s – 75.35s · Sleek Side-Profile Spine + Crimson Crown Dot ─────
  if (t < 75.35) {
    const enter = appleSpring(seg(t, 73.38, 74.05), 7.2, 9.0);
    const expand = easeInOutQuint(seg(t, 74.8, 75.35));
    const w = lerp(72, 240, expand) * lerp(0.92, 1, enter);
    const h = lerp(268, 148, expand);

    ctx.save();
    ctx.translate(CX, CY);
    ctx.shadowColor = rgba('#000000', 0.12);
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 10;
    roundRectPath(ctx, -w / 2, -h / 2, w, h, Math.min(w, h) * 0.45);
    ctx.fillStyle = '#e5e7eb';
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = PALETTE.ink;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Right dark bevel face & iconic crimson crown dot
    if (expand < 0.7) {
      ctx.globalAlpha = 1 - expand / 0.7;
      roundRectPath(ctx, 10, -h * 0.36, 16, h * 0.72, 8);
      ctx.fillStyle = PALETTE.ink;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(-4, -52, 13, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 5;
      ctx.stroke();

      roundRectPath(ctx, -11, 8, 14, 52, 7);
      ctx.strokeStyle = '#71717a';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  // ── 7B: 75.35s – 79.45s · 3×5 Rolling Bento Widget Parade (1:16 Watch Wall)
  if (t < 79.45) {
    const enter = easeOutQuint(seg(t, 75.35, 76.05));
    const exit = easeInOutQuint(seg(t, 78.8, 79.45));
    const u = seg(t, 75.35, 79.45);

    const cardW = 248;
    const cardH = 152;
    const gapX = 36;
    const gapY = 36;
    const stepX = cardW + gapX;

    ctx.save();
    ctx.globalAlpha = enter * (1 - exit * 0.85);
    const scale = lerp(0.84, 1.0, enter) * lerp(1, 0.82, exit);
    ctx.translate(CX, CY);
    ctx.scale(scale, scale);

    for (let row = 0; row < 3; row += 1) {
      const dir = row % 2 === 0 ? -1 : 1;
      const scroll = dir * u * 360;
      const y = (row - 1) * (cardH + gapY);

      for (let col = -3; col <= 3; col += 1) {
        const idx =
          (((row * 5 + col) % WIDGET_CARDS.length) + WIDGET_CARDS.length) %
          WIDGET_CARDS.length;
        const x = col * stepX + (((scroll % stepX) + stepX) % stepX) - stepX * 0.5;
        drawMiniWidgetBadge(ctx, x, y, cardW, cardH, WIDGET_CARDS[idx]);
      }
    }
    ctx.restore();
    return;
  }

  // ── 7C: 79.45s – 81.85s · Centered Real OhMyTab 3-Paradigm Sweep (1:20) ────
  if (t < 81.85) {
    const enter = appleSpring(seg(t, 79.45, 80.1), 6.5, 9.2);
    const toTall = easeInOutQuint(seg(t, 81.35, 81.85));

    const w = lerp(740, 390, toTall) * lerp(0.84, 1, enter);
    const h = lerp(476, 560, toTall) * lerp(0.84, 1, enter);
    const rad = lerp(30, 42, toTall);

    ctx.save();
    ctx.translate(CX, CY);

    // Outer sculptural bezel frame
    ctx.shadowColor = rgba('#000000', 0.16);
    ctx.shadowBlur = 42;
    ctx.shadowOffsetY = 18;
    roundRectPath(ctx, -w / 2 - 12, -h / 2 - 12, w + 24, h + 24, rad + 10);
    ctx.fillStyle = PALETTE.ink;
    ctx.fill();
    ctx.shadowColor = 'transparent';

    // Real Retina OhMyTab screenshot sweeping smoothly across Zen -> M3 -> Terminal!
    const screens = [assets.zenLight, assets.m3Terracotta, assets.terminalDark];
    const phase = seg(t, 79.65, 81.45) * 2.2;
    const idxA = Math.min(2, Math.floor(phase));
    const idxB = Math.min(2, idxA + 1);
    const blend = easeInOutCubic(phase - idxA);

    if (screens[idxA]) {
      drawImageCover(ctx, screens[idxA], -w / 2, -h / 2, w, h, rad, 1);
    }
    if (idxB !== idxA && screens[idxB] && blend > 0.01) {
      // Crisp horizontal curtain wipe between paradigms!
      ctx.save();
      roundRectPath(ctx, -w / 2, -h / 2, w, h, rad);
      ctx.clip();
      ctx.beginPath();
      ctx.rect(-w / 2, -h / 2, w * blend, h);
      ctx.clip();
      drawImageCover(ctx, screens[idxB], -w / 2, -h / 2, w, h, 0, 1);
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // ── 7D: 81.85s – 83.40s · Coral M3 Hero Card (1:22 Coral iPhone Homage) ────
  if (t < 83.4) {
    const pop = appleSpring(seg(t, 81.85, 82.35), 7.0, 9.2);
    const w = 390 * lerp(0.95, 1, pop);
    const h = 560 * lerp(0.95, 1, pop);
    const rad = 42;

    ctx.save();
    ctx.translate(CX, CY);
    ctx.shadowColor = rgba(PALETTE.coral, 0.25);
    ctx.shadowBlur = 44;
    ctx.shadowOffsetY = 18;
    roundRectPath(ctx, -w / 2, -h / 2, w, h, rad);
    ctx.fillStyle = PALETTE.coral;
    ctx.fill();
    ctx.shadowColor = 'transparent';

    if (assets.m3Terracotta) {
      drawImageCover(
        ctx,
        assets.m3Terracotta,
        -w / 2 + 12,
        -h / 2 + 12,
        w - 24,
        h - 24,
        rad - 10,
        1,
      );
    }
    ctx.restore();
    return;
  }

  // ── 7E: 83.40s – 85.45s · 6-Theme Real Retina Fan-Out (1:24 Rainbow Fan!) ─
  if (t < 85.45) {
    const fanU = appleSpring(seg(t, 83.4, 84.35), 6.2, 8.8);
    const toBlades = easeInOutQuint(seg(t, 84.95, 85.45));

    const deck = [
      { img: assets.terminalDark, bezel: '#18181b' },
      { img: assets.m3Dark, bezel: '#6750a4' },
      { img: assets.zenLight, bezel: '#94a3b8' },
      { img: assets.m3Ocean, bezel: '#0284c7' },
      { img: assets.m3Sage, bezel: '#16a34a' },
      { img: assets.m3Terracotta, bezel: PALETTE.coral },
    ];

    const pivotY = CY + 335;
    const cw = lerp(388, 12, toBlades);
    const ch = lerp(552, 220, toBlades);

    ctx.save();
    for (let i = 0; i < deck.length; i += 1) {
      const targetAngle = lerp(0.84, -0.22, i / (deck.length - 1)) * fanU;
      const angle = lerp(targetAngle, (i / deck.length) * Math.PI * 2, toBlades);
      ctx.save();
      ctx.translate(CX, lerp(pivotY, CY, toBlades));
      ctx.rotate(angle);
      ctx.translate(0, lerp(-325, -135, toBlades));

      ctx.shadowColor = rgba('#000000', 0.16 * (1 - toBlades));
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 12;
      roundRectPath(ctx, -cw / 2, -ch / 2, cw, ch, lerp(36, 6, toBlades));
      ctx.fillStyle = deck[i].bezel;
      ctx.fill();
      ctx.shadowColor = 'transparent';

      if (deck[i].img && toBlades < 0.7) {
        drawImageCover(
          ctx,
          deck[i].img,
          -cw / 2 + 11,
          -ch / 2 + 11,
          cw - 22,
          ch - 22,
          28,
          1 - toBlades / 0.7,
        );
      }
      ctx.restore();
    }
    ctx.restore();
    return;
  }

  // ── 7F: 85.45s – 86.71s · 8-Color Thin Line Pinwheel (1:26 Radiating Lines)
  const u = seg(t, 85.45, 86.71);
  const fadeOut = easeInOutCubic(seg(t, 86.25, 86.71));
  const spin = u * Math.PI * 1.1;

  ctx.save();
  ctx.translate(CX, CY);
  ctx.rotate(spin);
  ctx.globalAlpha = 1 - fadeOut;

  const innerR = lerp(125, 42, fadeOut) + audio.rms * 18;
  const len = lerp(175, 0, fadeOut);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.rotate(a);
    roundRectPath(ctx, -4, -innerR - len, 8, Math.max(2, len), 4);
    ctx.fillStyle = RAINBOW_8[i];
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}
