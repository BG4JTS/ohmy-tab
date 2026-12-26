import { VIDEO } from '../cues.mjs';

const $ = (id) => document.getElementById(id);

const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (t, t0, t1) => clamp((t - t0) / Math.max(0.0001, t1 - t0));

function easeInOut(u) {
  const x = clamp(u);
  return x < 0.5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
}

function springOut(u) {
  const x = clamp(u);
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  return 1 - Math.exp(-8 * x) * Math.cos(11 * x);
}

function lerpColor(hexA, hexB, u) {
  const t = clamp(u);
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
  const bl = Math.round(lerp(a & 255, b & 255, t));
  return `rgb(${r}, ${g}, ${bl})`;
}

/**
 * UNBROKEN 6-DOF S-CURVE CAMERA SPLINE (Z = +340 -> -17740px)
 * S-curve lateral offsets completely eliminate far-station overlap while creating
 * genuine banking FPV drone choreography along the entire 36s one-take corridor.
 */
const CAM_KEYS = [
  { t: 0.0, x: -35, y: 12, z: 340, rx: 3, ry: -5, rz: -2 },
  { t: 1.5, x: 10, y: -5, z: -60, rx: -2, ry: 3, rz: 3 },
  // S-Curve Right -> Station 0B (x:+460, z:-2300) Toggle -> Dive!
  { t: 2.75, x: 520, y: 0, z: -1340, rx: 0, ry: -4, rz: 0 },
  { t: 3.45, x: 540, y: 0, z: -1580, rx: 0, ry: 0, rz: 0 },
  { t: 4.45, x: 180, y: -10, z: -2850, rx: 4, ry: 16, rz: -7 },
  // S-Curve Left -> Station 1A (x:-460, z:-4300) Glass Archways & Blinking Eye!
  { t: 5.7, x: -460, y: 0, z: -3620, rx: 0, ry: -4, rz: 3 },
  { t: 6.9, x: -320, y: 10, z: -5050, rx: -3, ry: -16, rz: -5 },
  // S-Curve Right -> Station 1B (x:+480, z:-6100) 18.47 KB Sphere vs MB Monolith!
  { t: 8.1, x: 490, y: -10, z: -5200, rx: 3, ry: -8, rz: 4 },
  { t: 9.3, x: 180, y: -120, z: -6980, rx: 12, ry: 12, rz: -6 },
  // Center -> Station 2 (x:0, y:100, z:-8600) Elevated Orbit over 3D Modular Plaza!
  { t: 10.7, x: -160, y: -115, z: -7260, rx: 14, ry: -11, rz: -5 },
  { t: 12.3, x: 135, y: -55, z: -7340, rx: 9, ry: 10, rz: 4 },
  { t: 13.6, x: 0, y: 40, z: -7540, rx: 2, ry: 0, rz: 0 },
  // Crash-dive into scene.pkg -> Full-Bleed WE World (14.4–19.6s)
  { t: 14.6, x: 0, y: 60, z: -8780, rx: 0, ry: 0, rz: 0 },
  { t: 19.6, x: -240, y: 0, z: -10180, rx: 0, ry: 10, rz: -3 },
  // S-Curve Left -> Station 3A (x:-460, z:-11600) Giant 02 Security + manifest.json!
  { t: 20.6, x: -460, y: 0, z: -10680, rx: 2, ry: 3, rz: -1.5 },
  { t: 21.8, x: -120, y: -10, z: -11780, rx: -3, ry: -14, rz: 5 },
  // S-Curve Right -> Station 3B (x:+460, z:-13300) 3D Glass Sandbox Vault Cube!
  { t: 22.8, x: 440, y: -20, z: -12480, rx: 3, ry: -7, rz: -3 },
  { t: 24.0, x: 120, y: 0, z: -13720, rx: -2, ry: 14, rz: 4 },
  // S-Curve Left -> Station 4A (x:-460, z:-15000) Living Widgets Corridor!
  { t: 25.3, x: -460, y: -6, z: -14160, rx: 3, ry: 5, rz: -2 },
  { t: 26.7, x: -120, y: 5, z: -15240, rx: -2, ry: -14, rz: 5 },
  // S-Curve Right -> Station 4B (x:+460, z:-16700) Liquid Pro CSS Card + Dev Mode!
  { t: 28.0, x: 460, y: 0, z: -15860, rx: 2.5, ry: -4, rz: -1.5 },
  { t: 29.6, x: 450, y: -6, z: -15960, rx: 1.5, ry: 3, rz: 1.5 },
  { t: 30.8, x: 140, y: 0, z: -17050, rx: 0, ry: 10, rz: -4 },
  // Center -> Station 5 (x:0, z:-18600) 3D Ecosystem Orbital Ring -> Porcelain Coda!
  { t: 32.3, x: 0, y: -25, z: -17320, rx: 4, ry: -5, rz: 2 },
  { t: 34.0, x: 0, y: 0, z: -17640, rx: 0, ry: 0, rz: 0 },
  { t: 36.0, x: 0, y: 0, z: -17700, rx: 0, ry: 0, rz: 0 },
];

function sampleCamera(t) {
  let i = 0;
  while (i < CAM_KEYS.length - 2 && t > CAM_KEYS[i + 1].t) i += 1;
  const k0 = CAM_KEYS[Math.max(0, i - 1)];
  const k1 = CAM_KEYS[i];
  const k2 = CAM_KEYS[Math.min(CAM_KEYS.length - 1, i + 1)];
  const k3 = CAM_KEYS[Math.min(CAM_KEYS.length - 1, i + 2)];
  const s = easeInOut(seg(t, k1.t, k2.t));

  const cr = (p0, p1, p2, p3, f) => {
    const f2 = f * f;
    const f3 = f2 * f;
    return (
      0.5 *
      (2 * p1 +
        (-p0 + p2) * f +
        (2 * p0 - 5 * p1 + 4 * p2 - p3) * f2 +
        (-p0 + 3 * p1 - 3 * p2 + p3) * f3)
    );
  };

  return {
    x: cr(k0.x, k1.x, k2.x, k3.x, s),
    y: cr(k0.y, k1.y, k2.y, k3.y, s),
    z: cr(k0.z, k1.z, k2.z, k3.z, s),
    rx: cr(k0.rx, k1.rx, k2.rx, k3.rx, s),
    ry: cr(k0.ry, k1.ry, k2.ry, k3.ry, s),
    rz: cr(k0.rz, k1.rz, k2.rz, k3.rz, s),
  };
}

const STATIONS = [
  { id: 'st-0-counter', x: 0, y: 0, z: -600 },
  { id: 'st-0-toggle', x: 460, y: 0, z: -2300 },
  { id: 'st-1-tunnel', x: -460, y: 0, z: -4300 },
  { id: 'st-1-weight', x: 480, y: 0, z: -6100 },
  { id: 'st-2-plaza', x: 0, y: 100, z: -8600 },
  { id: 'st-3-security', x: -460, y: 0, z: -11600 },
  { id: 'st-3-sandbox', x: 460, y: 0, z: -13300 },
  { id: 'st-4-widgets', x: -460, y: 0, z: -15000 },
  { id: 'st-4-liquid', x: 460, y: 0, z: -16700 },
  { id: 'st-5-orbit', x: 0, y: 0, z: -18600 },
];

const PARTICLES = (() => {
  let seed = 202606;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  const arr = [];
  for (let i = 0; i < 440; i += 1) {
    arr.push({
      x: (rnd() - 0.5) * 4400,
      y: (rnd() - 0.5) * 2200,
      z: -rnd() * 20500,
      size: 1.6 + rnd() * 4.4,
      hue: rnd() > 0.72 ? 'orange' : rnd() > 0.35 ? 'blue' : 'neutral',
    });
  }
  return arr;
})();

const fxCanvas = $('space-fx');
const fxCtx = fxCanvas.getContext('2d');

function renderSpaceFx(cam, isDark, speedBoost) {
  fxCtx.clearRect(0, 0, 1920, 1080);
  const focal = 1150;
  const yawRad = (-cam.ry * Math.PI) / 180;
  const pitchRad = (-cam.rx * Math.PI) / 180;
  const cosY = Math.cos(yawRad);
  const sinY = Math.sin(yawRad);
  const cosP = Math.cos(pitchRad);
  const sinP = Math.sin(pitchRad);

  for (const p of PARTICLES) {
    const dx = p.x - cam.x;
    const dy = p.y - cam.y;
    const dz = p.z - cam.z;
    if (dz > -80 || dz < -3600) continue;

    const rx1 = dx * cosY - dz * sinY;
    const rz1 = dx * sinY + dz * cosY;
    const ry2 = dy * cosP - rz1 * sinP;
    const rz2 = dy * sinP + rz1 * cosP;
    if (rz2 >= -60) continue;

    const depth = -rz2;
    const sx = 960 + (rx1 * focal) / depth;
    const sy = 540 + (ry2 * focal) / depth;
    if (sx < -60 || sx > 1980 || sy < -60 || sy > 1140) continue;

    const alpha = clamp(1 - depth / 3400) * clamp(depth / 320) * (isDark ? 0.55 : 0.32);
    const r = (p.size * focal) / depth;

    if (p.hue === 'blue') fxCtx.fillStyle = `rgba(59, 130, 246, ${alpha.toFixed(3)})`;
    else if (p.hue === 'orange')
      fxCtx.fillStyle = `rgba(234, 88, 12, ${alpha.toFixed(3)})`;
    else {
      fxCtx.fillStyle = isDark
        ? `rgba(226, 232, 240, ${alpha.toFixed(3)})`
        : `rgba(15, 23, 42, ${(alpha * 0.55).toFixed(3)})`;
    }

    if (speedBoost > 0.15) {
      const vx = (sx - 960) * 0.04 * speedBoost;
      const vy = (sy - 540) * 0.04 * speedBoost;
      fxCtx.strokeStyle = fxCtx.fillStyle;
      fxCtx.lineWidth = Math.max(1, r * 0.7);
      fxCtx.beginPath();
      fxCtx.moveTo(sx, sy);
      fxCtx.lineTo(sx + vx, sy + vy);
      fxCtx.stroke();
    } else {
      fxCtx.beginPath();
      fxCtx.arc(sx, sy, Math.max(1, r), 0, Math.PI * 2);
      fxCtx.fill();
    }
  }
}

let weFrameCount = 0;

function weFrameUrl(idx) {
  return `/we-frames/frame-${String(idx + 1).padStart(4, '0')}.jpg`;
}

function setImg(el, url) {
  if (!el || el.dataset.curSrc === url) return null;
  el.dataset.curSrc = url;
  el.src = url;
  return el.decode().catch(() => {});
}

async function initAssets() {
  for (const st of STATIONS) {
    $(st.id).style.transform = `translate3d(${st.x}px, ${st.y}px, ${st.z}px)`;
  }

  try {
    const res = await fetch('/we-frames/manifest.json');
    if (res.ok) {
      const m = await res.json();
      weFrameCount = m.count || 0;
    }
  } catch {
    weFrameCount = 0;
  }

  for (const url of [
    '/clips/09-wallpaper-ui.png',
    '/site-frames/wp-alpine-aurora.jpg',
  ]) {
    await new Promise((resolve) => {
      const img = new Image();
      img.src = url;
      img.decode().then(resolve).catch(resolve);
    });
  }
  $('we-glass-ui').src = '/clips/09-wallpaper-ui.png';
}

async function seekFrame(t) {
  const pending = [];
  const cam = sampleCamera(t);
  const camPrev = sampleCamera(Math.max(0, t - 0.05));
  const dzSpeed = Math.abs(cam.z - camPrev.z) / 50;

  $('camera-3d').style.transform =
    `translateZ(1150px) rotateZ(${(-cam.rz).toFixed(3)}deg) rotateX(${(-cam.rx).toFixed(3)}deg) rotateY(${(-cam.ry).toFixed(3)}deg)`;
  $('world-3d').style.transform =
    `translate3d(${(-cam.x).toFixed(2)}px, ${(-cam.y).toFixed(2)}px, ${(-cam.z).toFixed(2)}px)`;

  let skyColor = '#f5f4ee';
  let isDark = false;
  if (t < 11.4) {
    skyColor = lerpColor('#f5f4ee', '#eef3fb', seg(t, 3.4, 5.0));
  } else if (t < 12.6) {
    skyColor = lerpColor('#eef3fb', '#f6e7de', seg(t, 11.4, 12.2));
  } else if (t < 13.6) {
    skyColor = lerpColor('#f6e7de', '#090d16', seg(t, 12.6, 13.3));
    isDark = t >= 12.95;
  } else if (t < 33.4) {
    skyColor = t < 14.5 ? '#050907' : '#080b12';
    isDark = true;
  } else {
    skyColor = lerpColor('#080b12', '#f5f4ee', easeInOut(seg(t, 33.4, 34.4)));
    isDark = t < 33.9;
  }
  $('sky-bg').style.background = skyColor;
  $('corridor-floor').classList.toggle('dark-floor', isDark);

  renderSpaceFx(cam, isDark, clamp((dzSpeed - 0.4) * 0.9));

  // Cinema Depth-of-Field Fog Culling (zero bleed-through, zero hard cuts!)
  for (const st of STATIONS) {
    const el = $(st.id);
    const dist = cam.z - st.z;
    const farFade = clamp(1 - (dist - 1320) / 680);
    const nearFade = clamp((dist - 170) / 280);
    el.style.opacity = String((farFade * nearFade).toFixed(3));
    const dofBlur = dist > 1480 ? Math.min(10, ((dist - 1480) / 650) * 10) : 0;
    el.style.filter = dofBlur > 0.4 ? `blur(${dofBlur.toFixed(1)}px)` : 'none';
  }

  // Station 0: 50x rolling counter + orbiting 3D debris
  const count50 = Math.max(1, Math.round(lerp(1, 50, easeInOut(seg(t, 0.05, 1.35)))));
  $('s0-num').textContent = String(count50).padStart(2, '0');
  const debrisList = $('st-0-counter').querySelectorAll('.debris');
  debrisList.forEach((d, idx) => {
    const spin = d.classList.contains('d-spin') ? t * 420 : Math.sin(t * 3 + idx) * 14;
    const zBase = idx % 2 === 0 ? 150 : -150;
    d.style.transform = `translate3d(0, ${(Math.sin(t * 2.5 + idx) * 16).toFixed(1)}px, ${zBase}px) rotate(${spin.toFixed(1)}deg)`;
  });

  // Station 0B: Giant Fluent Toggle flips ON at 3.1s
  $('s0-toggle-pill').classList.toggle('on', t >= 3.1);
  $('s0-toggle-thumb').style.transform =
    `translateX(${(springOut(seg(t, 3.1, 3.5)) * 128).toFixed(1)}px)`;

  // Station 1A: Blinking Eye inside 6 Glass Archways
  const blink = Math.sin(Math.PI * clamp(seg(t, 5.1, 6.4)));
  $('eye-top').setAttribute(
    'd',
    `M 24 110 Q 240 ${lerp(6, 110, blink).toFixed(1)} 456 110`,
  );
  $('eye-bot').setAttribute(
    'd',
    `M 24 110 Q 240 ${lerp(214, 110, blink).toFixed(1)} 456 110`,
  );
  const irSc = Math.max(0.05, 1 - blink * 0.95);
  $('eye-iris').setAttribute(
    'transform',
    `translate(240 110) scale(1 ${irSc.toFixed(3)}) translate(-240 -110)`,
  );
  $('eye-pupil').setAttribute(
    'transform',
    `translate(240 110) scale(1 ${irSc.toFixed(3)}) translate(-240 -110)`,
  );

  // Station 1B: 18.47 KB Sphere strikes and tumbles 3D MB Monolith
  const hitU = easeInOut(seg(t, 7.6, 8.6));
  $('s1-monolith').style.transform =
    `translate3d(${(-hitU * 380).toFixed(1)}px, ${(-hitU * 90).toFixed(1)}px, 0) rotateY(${(-22 - hitU * 48).toFixed(1)}deg) rotateX(${(12 + hitU * 26).toFixed(1)}deg)`;
  $('s1-sphere').style.transform =
    `translate3d(${lerp(180, -40, springOut(seg(t, 7.4, 8.2))).toFixed(1)}px, ${(Math.sin(t * 4) * 12).toFixed(1)}px, 60px)`;

  // Station 2: Living 3D Modular Plaza morphing paradigms continuously
  const pBoard = $('plaza-board');
  if (t >= 13.55) {
    pBoard.className = 'terminal';
    $('plaza-caption').textContent = 'Terminal Mono';
  } else if (t >= 12.75) {
    pBoard.className = 'm3-dark';
    $('plaza-caption').textContent = 'Material Design 3 · 深色';
  } else if (t >= 11.6) {
    pBoard.className = 'm3-clay';
    $('plaza-caption').textContent = 'Material Design 3 · HCT';
  } else {
    pBoard.className = '';
    $('plaza-caption').textContent = 'Zen Bento';
  }
  const pkgAlpha = clamp(seg(t, 13.7, 14.05)) * (1 - seg(t, 14.55, 14.85));
  $('plaza-pkg-gate').style.opacity = String(pkgAlpha.toFixed(3));

  // Seamless Full-Bleed Wallpaper Engine Portal World (14.35–19.9s)
  const weLayer = $('we-portal-layer');
  const weAlpha =
    easeInOut(seg(t, 14.35, 14.85)) * (1 - easeInOut(seg(t, 19.35, 19.9)));
  weLayer.style.opacity = String(weAlpha.toFixed(3));
  if (weAlpha > 0.01) {
    const weImg = $('we-frame-img');
    const weUi = $('we-glass-ui');
    const weTitle = $('we-hud-title');
    const spBar = $('we-space-bar');
    const gpuP = $('we-gpu-pill');
    weUi.style.opacity = '0';
    spBar.style.opacity = '0';
    gpuP.style.opacity = '0';

    if (t < 17.2) {
      if (weFrameCount > 1) {
        const span = weFrameCount - 1;
        const rawF = Math.floor((t - 14.4) * VIDEO.fps);
        const cyc = rawF % (span * 2);
        const idx = cyc <= span ? cyc : span * 2 - cyc;
        pending.push(setImg(weImg, weFrameUrl(idx)));
      }
      weImg.style.transform = `scale(${lerp(1.1, 1.01, easeInOut(seg(t, 14.4, 17.2))).toFixed(3)})`;
      weTitle.style.opacity = String(
        clamp(seg(t, 14.7, 15.1)) * (1 - seg(t, 16.8, 17.2)),
      );
    } else {
      weTitle.style.opacity = '0';
      pending.push(setImg(weImg, '/site-frames/wp-alpine-aurora.jpg'));
      weImg.style.transform = `scale(${lerp(1.07, 1.0, seg(t, 17.2, 19.8)).toFixed(3)})`;
      const hideU = easeInOut(seg(t, 17.55, 17.95));
      const backU = easeInOut(seg(t, 18.95, 19.35));
      weUi.style.opacity = String(clamp(1 - hideU + backU));
      spBar.style.opacity = String(
        clamp(seg(t, 17.25, 17.5)) * (1 - seg(t, 19.1, 19.4)),
      );
      gpuP.style.opacity = String(clamp(seg(t, 18.85, 19.2)));
    }
  }

  // Station 3B: Spinning 3D Glass Sandbox Cube
  $('vault-cube').style.transform =
    `rotateX(${(-18 + Math.sin(t) * 8).toFixed(1)}deg) rotateY(${((t - 21) * 42).toFixed(1)}deg)`;

  // Station 4A: Living OmniBar calc, 3D Fortune Flip & Slot Meal Reel
  const expr = '= 299 * 0.85';
  const typed = Math.floor(clamp((t - 24.4) / 0.055, 0, expr.length));
  $('s4-expr').textContent = expr.slice(0, typed);
  $('s4-ans').style.opacity = String(springOut(seg(t, 25.05, 25.4)));
  $('s4-fortune').style.transform =
    `rotateY(${(easeInOut(seg(t, 25.05, 25.65)) * 180).toFixed(1)}deg)`;
  $('s4-reel').style.transform =
    `translateY(${(-easeInOut(seg(t, 25.4, 26.25)) * 228).toFixed(1)}px)`;

  // Station 4B: Liquid Hero Card Morphing under Live CSS + 3-Step Dev Mode Lit
  const liqU = seg(t, 27.3, 30.1);
  const rad = Math.round(lerp(4, 34, easeInOut(liqU)));
  const lc = $('liq-card');
  lc.style.borderRadius = `${rad}px`;
  if (liqU < 0.36) {
    lc.style.background = 'rgba(15, 18, 26, 0.96)';
    lc.style.borderColor = 'rgba(148, 163, 184, 0.45)';
    $('liq-name').textContent = '瑞士极简';
    $('liq-css').textContent = `--omt-radius-card: ${rad}px;\n--omt-surface-blur: 0px;`;
  } else if (liqU < 0.68) {
    lc.style.background = 'rgba(59, 130, 246, 0.2)';
    lc.style.borderColor = 'rgba(147, 197, 253, 0.78)';
    $('liq-name').textContent = '通透玻璃';
    $('liq-css').textContent =
      `--omt-radius-card: ${rad}px;\n--omt-surface-blur: 22px;`;
  } else {
    lc.style.background =
      'linear-gradient(145deg, rgba(194, 94, 62, 0.44), rgba(44, 24, 16, 0.92))';
    lc.style.borderColor = 'rgba(251, 146, 60, 0.78)';
    $('liq-name').textContent = '柔润陶土 M3';
    $('liq-css').textContent =
      `--omt-radius-card: ${rad}px;\n--omt-seed-color: #c25e3e;`;
  }
  for (let k = 0; k < 3; k += 1) {
    $(`ld-${k}`).classList.toggle('lit', t >= 29.0 + k * 0.26);
  }

  // Station 5: True 3D Elliptical Orbital Ecosystem Ring (strictly perimeter — zero overlap with center core)
  const orbs = $('st-5-orbit').querySelectorAll('.eco-orb');
  const pullIn = easeInOut(seg(t, 33.1, 34.15));
  orbs.forEach((orb, idx) => {
    const ang = (idx / orbs.length) * Math.PI * 2 + (t - 30.5) * 0.58;
    const radX = lerp(690, 48, pullIn);
    const radY = lerp(335, 24, pullIn);
    const radZ = lerp(240, 0, pullIn);
    orb.style.opacity = String((1 - pullIn).toFixed(3));
    orb.style.transform = `translate3d(${(Math.cos(ang) * radX).toFixed(1)}px, ${(Math.sin(ang) * radY).toFixed(1)}px, ${(Math.sin(ang) * radZ).toFixed(1)}px)`;
  });
  for (const r of $('st-5-orbit').querySelectorAll('.orbit-ring')) {
    r.style.opacity = String(((1 - pullIn) * 0.85).toFixed(3));
  }

  const coreLight = easeInOut(seg(t, 33.4, 34.4));
  $('st-5-core').querySelector('.coda-h1').style.color = lerpColor(
    '#ffffff',
    '#111318',
    coreLight,
  );
  $('st-5-core').querySelector('.coda-p').style.color = lerpColor(
    '#cbd5e1',
    '#64748b',
    coreLight,
  );

  const realPending = pending.filter(Boolean);
  if (realPending.length > 0) {
    await Promise.all(realPending);
  }
}

window.__seek = seekFrame;
window.__readyPromise = initAssets().then(() => seekFrame(0));

if (new URLSearchParams(window.location.search).has('preview')) {
  document.body.classList.add('preview-mode');
  const range = $('preview-range');
  const timeLabel = $('preview-time');
  const playBtn = $('preview-play');
  let playing = false;
  let lastTs = 0;

  window.__readyPromise.then(() => {
    range.addEventListener('input', () => {
      const t = Number(range.value);
      timeLabel.textContent = `${t.toFixed(2)}s`;
      seekFrame(t);
    });
    playBtn.addEventListener('click', () => {
      playing = !playing;
      playBtn.textContent = playing ? 'Pause' : 'Play';
      lastTs = performance.now();
    });
    function tick(now) {
      if (playing) {
        const dt = (now - lastTs) / 1000;
        lastTs = now;
        let next = Number(range.value) + dt;
        if (next >= VIDEO.duration) next = 0;
        range.value = String(next);
        timeLabel.textContent = `${next.toFixed(2)}s`;
        seekFrame(next);
      }
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  });
}
