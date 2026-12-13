import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { deflateSync } from 'node:zlib';

const OUT_DIR = join(process.cwd(), 'public', 'icon');
const SIZES = [16, 32, 48, 128];

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBytes = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])), 0);
  return Buffer.concat([len, typeBytes, data, crcBuf]);
}

function encodeRgbaPng(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 1; // Sub filter for smooth gradients
    for (let x = 0; x < stride; x += 1) {
      const cur = rgba[y * stride + x];
      const left = x >= 4 ? rgba[y * stride + x - 4] : 0;
      raw[rowStart + 1 + x] = (cur - left) & 0xff;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = deflateSync(raw, { level: 9 });
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function sdRoundedBox(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - hw + r;
  const qy = Math.abs(py - cy) - hh + r;
  const out = Math.hypot(Math.max(qx, 0), Math.max(qy, 0));
  const inside = Math.min(Math.max(qx, qy), 0);
  return out + inside - r;
}

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function blendOver(dst, src) {
  const a = src[3];
  if (a <= 0) return dst;
  const outA = a + dst[3] * (1 - a);
  if (outA <= 0) return [0, 0, 0, 0];
  return [
    (src[0] * a + dst[0] * dst[3] * (1 - a)) / outA,
    (src[1] * a + dst[1] * dst[3] * (1 - a)) / outA,
    (src[2] * a + dst[2] * dst[3] * (1 - a)) / outA,
    outA,
  ];
}

function sampleIcon(u, v, pxScale) {
  const aa = 0.75 * pxScale;
  const outer = sdRoundedBox(u, v, 0.5, 0.5, 0.46, 0.46, 0.22);
  if (outer > aa) {
    return [0, 0, 0, 0];
  }
  const outerAlpha = clamp01(0.5 - outer / (2 * aa));

  // Mineral slate base gradient + subtle emerald ambient glow
  const gradT = clamp01(u * 0.35 + v * 0.75);
  let r = lerp(17, 26, gradT);
  let g = lerp(25, 38, gradT);
  let b = lerp(29, 44, gradT);

  const glowDist = Math.hypot(u - 0.78, v - 0.22);
  const glow = Math.max(0, 1 - glowDist / 0.65) ** 2 * 0.42;
  r = lerp(r, 56, glow);
  g = lerp(g, 152, glow);
  b = lerp(b, 126, glow);

  let color = [r, g, b, outerAlpha];

  // Subtle 1px inner specular border
  const rimWidth = Math.max(0.022, 1.15 * pxScale);
  const rimAlpha =
    clamp01(0.5 - Math.abs(outer + rimWidth * 0.5) / (2 * aa)) * outerAlpha * 0.22;
  if (rimAlpha > 0) {
    color = blendOver(color, [230, 244, 240, rimAlpha]);
  }

  // Tile 1: Top OmniBar pill (crisp mineral ivory)
  const topPill = sdRoundedBox(u, v, 0.5, 0.31, 0.29, 0.085, 0.085);
  if (topPill < aa) {
    const a = clamp01(0.5 - topPill / (2 * aa)) * outerAlpha;
    color = blendOver(color, [238, 245, 243, a]);
  }

  // Tile 2: Bottom-left Bento card (elevated slate surface)
  const leftTile = sdRoundedBox(u, v, 0.34, 0.625, 0.13, 0.155, 0.07);
  if (leftTile < aa) {
    const a = clamp01(0.5 - leftTile / (2 * aa)) * outerAlpha;
    color = blendOver(color, [55, 76, 84, a * 0.92]);
  }

  // Tile 3: Bottom-right Flagship Accent tile (mineral jade / Material You spark)
  const rightTile = sdRoundedBox(u, v, 0.66, 0.625, 0.13, 0.155, 0.075);
  if (rightTile < aa) {
    const a = clamp01(0.5 - rightTile / (2 * aa)) * outerAlpha;
    const jt = clamp01((v - 0.47) / 0.31);
    color = blendOver(color, [
      lerp(82, 47, jt),
      lerp(204, 150, jt),
      lerp(168, 124, jt),
      a,
    ]);
  }

  // Tiny accent dot inside OmniBar pill
  const dot = Math.hypot(u - 0.295, v - 0.31) - 0.036;
  if (dot < aa) {
    const a = clamp01(0.5 - dot / (2 * aa)) * outerAlpha;
    color = blendOver(color, [47, 138, 115, a]);
  }

  return color;
}

function renderIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const samples = 4;
  const pxScale = 1 / size;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let rAcc = 0;
      let gAcc = 0;
      let bAcc = 0;
      let aAcc = 0;

      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const u = (x + (sx + 0.5) / samples) / size;
          const v = (y + (sy + 0.5) / samples) / size;
          const [r, g, b, a] = sampleIcon(u, v, pxScale);
          rAcc += r * a;
          gAcc += g * a;
          bAcc += b * a;
          aAcc += a;
        }
      }

      const n = samples * samples;
      const outA = aAcc / n;
      const idx = (y * size + x) * 4;
      if (outA > 0) {
        rgba[idx] = Math.min(255, Math.round(rAcc / aAcc));
        rgba[idx + 1] = Math.min(255, Math.round(gAcc / aAcc));
        rgba[idx + 2] = Math.min(255, Math.round(bAcc / aAcc));
        rgba[idx + 3] = Math.min(255, Math.round(outA * 255));
      }
    }
  }

  return encodeRgbaPng(size, size, rgba);
}

mkdirSync(OUT_DIR, { recursive: true });
for (const size of SIZES) {
  const png = renderIcon(size);
  const dest = join(OUT_DIR, `${size}.png`);
  writeFileSync(dest, png);
  console.log(`Generated public/icon/${size}.png (${png.length} bytes)`);
}
