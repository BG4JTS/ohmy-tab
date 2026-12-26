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
 * ═══ SINGLE UNBROKEN 6-DOF CAMERA SPLINE (t = 0.0s .. 36.0s) ═══
 * Inspired by Apple's «了不起的设计»: ONE continuous physical camera flying
 * smoothly through an 18,000px deep 3D architectural world with ZERO hard cuts.
 *
 * Each keyframe: { t, x, y, z, rx (pitch), ry (yaw), rz (bank/roll) }
 */
const CAM_KEYS = [
  // Station 0: Approach 50x sculpture, bank around debris, fly right through!
  { t: 0.0, x: 0, y: 12, z: 320, rx: 3, ry: -6, rz: -2 },
  { t: 1.6, x: 18, y: -8, z: -120, rx: -2, ry: 4, rz: 4 },
  // Station 0B: Align with giant Fluent Toggle -> flip ON -> dive right through pill!
  { t: 2.8, x: 180, y: 0, z: -1180, rx: 0, ry: -3, rz: 0 },
  { t: 3.5, x: 205, y: 0, z: -1420, rx: 0, ry: 0, rz: 0 },
  { t: 4.5, x: 160, y: -10, z: -2650, rx: 4, ry: 12, rz: -6 },
  // Station 1A: Thread straight through 6 Glass Archways & Blinking Eye (Z = -4100)
  { t: 5.8, x: 0, y: 0, z: -3480, rx: 0, ry: -5, rz: 3 },
  { t: 7.0, x: -40, y: 15, z: -4850, rx: -3, ry: 14, rz: -5 },
  // Station 1B: Bank past 18.47 KB Sphere knocking away MB Monolith (Z = -5800)
  { t: 8.1, x: 110, y: -15, z: -5120, rx: 4, ry: -12, rz: 5 },
  { t: 9.4, x: 0, y: -260, z: -6900, rx: 22, ry: -16, rz: -8 },
  // Station 2: 35° Elevated Architectural Orbit over Living 3D Modular Plaza (Z = -8400)
  { t: 10.8, x: -160, y: -240, z: -7460, rx: 22, ry: -14, rz: -7 },
  { t: 12.4, x: 130, y: -140, z: -7540, rx: 14, ry: 12, rz: 5 },
  { t: 13.7, x: 0, y: -20, z: -7640, rx: 3, ry: 0, rz: 0 },
  // Crash-dive right into scene.pkg portal (Z = -8400 -> WE World 14.5–19.6s)
  { t: 14.6, x: 0, y: 0, z: -8620, rx: 0, ry: 0, rz: 0 },
  { t: 19.6, x: 0, y: 0, z: -10100, rx: 0, ry: -8, rz: 2 },
  // Station 3A: Emerge into Security Monolith 02 + manifest.json (Z = -11400)
  { t: 20.6, x: -45, y: 0, z: -10360, rx: 2, ry: 8, rz: -2 },
  { t: 21.8, x: 60, y: -10, z: -11580, rx: -3, ry: -10, rz: 4 },
  // Station 3B: Orbit Glass Sandbox Vault Cube (Z = -13000)
  { t: 22.8, x: -80, y: -30, z: -12220, rx: 4, ry: 12, rz: -4 },
  { t: 24.1, x: 40, y: 0, z: -13550, rx: -2, ry: -10, rz: 3 },
  // Station 4A: Fly along living OmniBar / Fortune Flip / Meal Slot (Z = -14600)
  { t: 25.4, x: -60, y: -15, z: -13740, rx: 5, ry: 9, rz: -3 },
  { t: 26.8, x: 75, y: 10, z: -14950, rx: -2, ry: -12, rz: 4 },
  // Station 4B: Bank cleanly onto Liquid Morphing Pro CSS Card + Dev Rail (Z = -16100)
  { t: 28.0, x: -30, y: 0, z: -15220, rx: 3, ry: 6, rz: -2 },
  { t: 29.6, x: 40, y: -20, z: -15360, rx: 2, ry: -6, rz: 2 },
  { t: 30.8, x: 0, y: 0, z: -16500, rx: 0, ry: 4, rz: -5 },
  // Station 5: Soar into 3D Ecosystem Orbital Ring -> Settle calmly on Porcelain Logo (Z = -17800)
  { t: 32.3, x: 0, y: -40, z: -16680, rx: 6, ry: -8, rz: 4 },
  { t: 34.0, x: 0, y: 0, z: -16920, rx: 0, ry: 0, rz: 0 },
  { t: 36.0, x: 0, y: 0, z: -16990, rx: 0, ry: 0, rz: 0 },
];

/** Smooth Catmull-Rom interpolation across the 6-DOF camera spline */
function sampleCamera(t) {
  let i = 0;
  while (i < CAM_KEYS.length - 2 && t > CAM_KEYS[i + 1].t) i += 1;
  const k0 = CAM_KEYS[Math.max(0, i - 1)];
  const k1 = CAM_KEYS[i];
  const k2 = CAM_KEYS[Math.min(CAM_KEYS.length - 1, i + 1)];
  const k3 = CAM_KEYS[Math.min(CAM_KEYS.length - 1, i + 2)];
  const u = seg(t, k1.t, k2.t);
  const s = easeInOut(u);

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

/** Static 3D world placement of every architectural station along Z */
const STATIONS = [
  { id: 'st-0-counter', x: 0, y: 0, z: -600 },
  { id: 'st-0-toggle', x: 140, y: 0, z: -2100 },
  { id: 'st-1-tunnel', x: 0, y: 0, z: -4100 },
  { id: 'st-1-weight', x: 80, y: 0, z: -5800 },
  { id: 'st-2-plaza', x: 0, y: 30, z: -8400 },
  { id: 'st-3-security', x: 0, y: 0, z: -11400 },
  { id: 'st-3-sandbox', x: 0, y: 0, z: -13000 },
  { id: 'st-4-widgets', x: 0, y: 0, z: -14600 },
  { id: 'st-4-liquid', x: 0, y: 0, z: -16100 },
  { id: 'st-5-orbit', x: 0, y: 0, z: -17800 },
];

/** Synchronized 3D Spatial Dust & Architectural Light Beams (projected through exact same camera!) */
const PARTICLES = (() => {
  let seed = 202606;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0xffffffff;
  };
  const arr = [];
  for (let i = 0; i < 420; i += 1) {
    arr.push({
      x: (rnd() - 0.5) * 3800,
      y: (rnd() - 0.5) * 2200,
      z: -rnd() * 19500,
      size: 1.5 + rnd() * 4.5,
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

    // Rotate into camera space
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
    else if (p.hue === 'orange') fxCtx.fillStyle = `rgba(234, 88, 12, ${alpha.toFixed(3)})`;
    else fxCtx.fillStyle = isDark ? `rgba(226, 232, 240, ${alpha.toFixed(3)})` : `rgba(15, 23, 42, ${(alpha * 0.55).toFixed(3)})`;

    if (speedBoost > 0.15) {
      // Subtle radial speed streak when camera accelerates through portals!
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
  // Position all 10 stations in true 3D space ONCE!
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

  for (const url of ['/clips/09-wallpaper-ui.png', '/site-frames/wp-alpine-aurora.jpg']) {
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
  const dzSpeed = Math.abs(cam.z - camPrev.z) / 50; // normalized camera velocity for speed lines

  // Apply TRUE 6-DOF inverse camera matrix to #camera-3d & #world-3d!
  // Perspective origin is at Z=0; #camera-3d applies rotations, #world-3d translates -cam!
  $('camera-3d').style.transform = `translateZ(1150px) rotateZ(${(-cam.rz).toFixed(3)}deg) rotateX(${(-cam.rx).toFixed(3)}deg) rotateY(${(-cam.ry).toFixed(3)}deg)`;
  $('world-3d').style.transform = `translate3d(${(-cam.x).toFixed(2)}px, ${(-cam.y).toFixed(2)}px, ${(-cam.z).toFixed(2)}px)`;

  // Smooth continuous Sky & Studio Atmosphere color evolution along the corridor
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

  // Project synchronized 3D space particles through exact same camera
  renderSpaceFx(cam, isDark, clamp((dzSpeed - 0.4) * 0.9));

  // Natural distance-based fog / behind-camera culling for every 3D station (ZERO hard cuts!)
  for (const st of STATIONS) {
    const el = $(st.id);
    const dist = cam.z - st.z; // positive when station is IN FRONT of camera
    const farFade = clamp(1 - (dist - 1900) / 1500);
    const nearFade = clamp((dist - 160) / 340);
    el.style.opacity = String((farFade * nearFade).toFixed(3));
  }

  /* ── Animate Living Objects inside their 3D Stations ──────────────────── */

  // Station 0: 50x rolling counter + spinning 3D debris
  const count50 = Math.max(1, Math.round(lerp(1, 50, easeInOut(seg(t, 0.05, 1.35)))));
  $('s0-num').textContent = String(count50).padStart(2, '0');
  const debrisList = $('st-0-counter').querySelectorAll('.debris');
  debrisList.forEach((d, idx) => {
    const spin = d.classList.contains('d-spin') ? t * 420 : Math.sin(t * 3 + idx) * 14;
    const zBase = idx % 2 === 0 ? 150 : -150;
    d.style.transform = `translate3d(0, ${(Math.sin(t * 2.5 + idx) * 16).toFixed(1)}px, ${zBase}px) rotate(${spin.toFixed(1)}deg)`;
  });

  // Station 0B: Giant Fluent Toggle flips ON at 3.1s
  const togOn = t >= 3.1;
  $('s0-toggle-pill').classList.toggle('on', togOn);
  $('s0-toggle-thumb').style.transform = `translateX(${(springOut(seg(t, 3.1, 3.5)) * 128).toFixed(1)}px)`;

  // Station 1A: Blinking Eye inside the 6 Glass Archways
  const blink = Math.sin(Math.PI * clamp(seg(t, 5.1, 6.4)));
  $('eye-top').setAttribute('d', `M 24 110 Q 240 ${lerp(6, 110, blink).toFixed(1)} 456 110`);
  $('eye-bot').setAttribute('d', `M 24 110 Q 240 ${lerp(214, 110, blink).toFixed(1)} 456 110`);
  const irSc = Math.max(0.05, 1 - blink * 0.95);
  $('eye-iris').setAttribute('transform', `translate(240 110) scale(1 ${irSc.toFixed(3)}) translate(-240 -110)`);
  $('eye-pupil').setAttribute('transform', `translate(240 110) scale(1 ${irSc.toFixed(3)}) translate(-240 -110)`);

  // Station 1B: 18.47 KB Sphere strikes and tumbles 3D MB Monolith
  const hitU = easeInOut(seg(t, 7.6, 8.6));
  $('s1-monolith').style.transform = `translate3d(${(-hitU * 380).toFixed(1)}px, ${(-hitU * 90).toFixed(1)}px, 0) rotateY(${(-22 - hitU * 48).toFixed(1)}deg) rotateX(${(12 + hitU * 26).toFixed(1)}deg)`;
  $('s1-sphere').style.transform = `translate3d(${lerp(180, -40, springOut(seg(t, 7.4, 8.2))).toFixed(1)}px, ${(Math.sin(t * 4) * 12).toFixed(1)}px, 60px)`;

  // Station 2: Living 3D Modular Plaza morphing paradigms continuously!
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

  // Seamless Full-Bleed Wallpaper Engine Portal World (14.4s – 19.8s)
  const weLayer = $('we-portal-layer');
  const weIn = easeInOut(seg(t, 14.35, 14.85));
  const weOut = easeInOut(seg(t, 19.35, 19.9));
  const weAlpha = weIn * (1 - weOut);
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
      weTitle.style.opacity = String(clamp(seg(t, 14.7, 15.1)) * (1 - seg(t, 16.8, 17.2)));
    } else {
      weTitle.style.opacity = '0';
      pending.push(setImg(weImg, '/site-frames/wp-alpine-aurora.jpg'));
      weImg.style.transform = `scale(${lerp(1.07, 1.0, seg(t, 17.2, 19.8)).toFixed(3)})`;
      const hideU = easeInOut(seg(t, 17.55, 17.95));
      const backU = easeInOut(seg(t, 18.95, 19.35));
      weUi.style.opacity = String(clamp(1 - hideU + backU));
      spBar.style.opacity = String(clamp(seg(t, 17.25, 17.5)) * (1 - seg(t, 19.1, 19.4)));
      gpuP.style.opacity = String(clamp(seg(t, 18.85, 19.2)));
    }
  }

  // Station 3B: Spinning 3D Glass Sandbox Cube
  $('vault-cube').style.transform = `rotateX(${(-18 + Math.sin(t) * 8).toFixed(1)}deg) rotateY(${((t - 21) * 42).toFixed(1)}deg)`;

  // Station 4A: Living OmniBar calc, 3D Fortune Flip & Slot Meal Reel
  const expr = '= 299 * 0.85';
  const typed = Math.floor(clamp((t - 24.4) / 0.055, 0, expr.length));
  $('s4-expr').textContent = expr.slice(0, typed);
  $('s4-ans').style.opacity = String(springOut(seg(t, 25.05, 25.4)));
  $('s4-fortune').style.transform = `rotateY(${(easeInOut(seg(t, 25.35, 25.95)) * 180).toFixed(1)}deg)`;
  $('s4-reel').style.transform = `translateY(${(-easeInOut(seg(t, 25.75, 26.55)) * 228).toFixed(1)}px)`;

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
    $('liq-css').textContent = `--omt-radius-card: ${rad}px;\n--omt-surface-blur: 22px;`;
  } else {
    lc.style.background = 'linear-gradient(145deg, rgba(194, 94, 62, 0.44), rgba(44, 24, 16, 0.92))';
    lc.style.borderColor = 'rgba(251, 146, 60, 0.78)';
    $('liq-name').textContent = '柔润陶土 M3';
    $('liq-css').textContent = `--omt-radius-card: ${rad}px;\n--omt-seed-color: #c25e3e;`;
  }
  for (let k = 0; k < 3; k += 1) {
    $(`ld-${k}`).classList.toggle('lit', t >= 29.0 + k * 0.26);
  }

  // Station 5: True 3D Orbital Ecosystem Pills swirling around Porcelain Logo Core!
  const orbs = $('st-5-orbit').querySelectorAll('.eco-orb');
  const pullIn = easeInOut(seg(t, 33.1, 34.2));
  orbs.forEach((orb, idx) => {
    const ang = (idx / orbs.length) * Math.PI * 2 + (t - 30.5) * 0.65;
    const radX = lerp(640, 60, pullIn);
    const radZ = lerp(340, 0, pullIn);
    const radY = lerp(240, 0, pullIn);
    const ox = Math.cos(ang) * radX;
    const oz = Math.sin(ang) * radZ;
    const oy = Math.sin(ang * 2) * radY;
    orb.style.opacity = String((1 - pullIn).toFixed(3));
    orb.style.transform = `translate3d(${ox.toFixed(1)}px, ${oy.toFixed(1)}px, ${oz.toFixed(1)}px)`;
  });
  const rings = $('st-5-orbit').querySelectorAll('.orbit-ring');
  rings.forEach((r) => {
    r.style.opacity = String(((1 - pullIn) * 0.85).toFixed(3));
  });

  // Final Porcelain Core text color adapts seamlessly as sky blooms to off-white!
  const coreLight = easeInOut(seg(t, 33.4, 34.4));
  $('st-5-core').querySelector('h1').style.color = lerpColor('#ffffff', '#111318', coreLight);
  $('st-5-core').querySelector('p').style.color = lerpColor('#cbd5e1', '#64748b', coreLight);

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
