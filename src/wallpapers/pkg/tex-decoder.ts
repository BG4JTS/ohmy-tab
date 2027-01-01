import { decompressLz4Block, LZ4_MAX_UNCOMPRESSED_BYTES } from './lz4-decompress';

export const TEX_MAX_DIMENSION = 8192;
export const TEX_MAX_PIXELS = 4096 * 4096;
export const TEX_MAX_IMAGES = 128;
export const TEX_MAX_MIPMAPS = 16;

function assertValidTexDimensions(width: number, height: number): void {
  if (
    !Number.isInteger(width) ||
    !Number.isInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    width > TEX_MAX_DIMENSION ||
    height > TEX_MAX_DIMENSION ||
    width * height > TEX_MAX_PIXELS
  ) {
    throw new Error(
      `Invalid or oversized TEX dimensions: ${width}x${height} (max ${TEX_MAX_DIMENSION}px edge, ${TEX_MAX_PIXELS} pixels).`,
    );
  }
}

export type TexPixelFormat =
  | 'rgba8888'
  | 'dxt5'
  | 'dxt3'
  | 'dxt1'
  | 'bc7'
  | 'rg88'
  | 'r8'
  | 'rgba16f'
  | 'rg16f'
  | 'r16f'
  | 'rgba32f';

export type TexCompressionFormat = 'dxt1' | 'dxt3' | 'dxt5' | 'bc7';

export interface TexMipImage {
  width: number;
  height: number;
  data: Uint8Array;
}

export interface TexSpriteFrame {
  imageId: number;
  frametime: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface DecodedTexEmbedded {
  kind: 'embedded';
  mimeType: string;
  data: Uint8Array;
  width: number;
  height: number;
  imageWidth: number;
  imageHeight: number;
  isVideo: boolean;
  sprites: TexSpriteFrame[];
  gifWidth?: number;
  gifHeight?: number;
  images?: TexMipImage[];
}

export interface DecodedTexCompressed {
  kind: 'compressed';
  compression: TexCompressionFormat;
  data: Uint8Array;
  width: number;
  height: number;
  imageWidth: number;
  imageHeight: number;
  sprites: TexSpriteFrame[];
  gifWidth?: number;
  gifHeight?: number;
  images?: TexMipImage[];
}

export interface DecodedTexRgba {
  kind: 'rgba';
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
  imageWidth: number;
  imageHeight: number;
  sprites: TexSpriteFrame[];
  gifWidth?: number;
  gifHeight?: number;
  images?: TexMipImage[];
}

export type DecodedTex = DecodedTexEmbedded | DecodedTexCompressed | DecodedTexRgba;

const FORMAT_MAP: Record<number, TexPixelFormat> = {
  0: 'rgba8888',
  4: 'dxt5',
  6: 'dxt3',
  7: 'dxt1',
  8: 'rg88',
  9: 'r8',
  10: 'rgba16f',
  11: 'r16f',
  12: 'rg16f',
  15: 'rgba32f',
  16: 'bc7',
};

const FREE_IMAGE_MIME_MAP: Record<number, string> = {
  0: 'image/bmp',
  2: 'image/jpeg',
  13: 'image/png',
  18: 'image/tiff',
  25: 'image/gif',
  35: 'image/webp',
  1000: 'video/mp4',
};

function readNullTermMagic(
  bytes: Uint8Array,
  offset: number,
): {
  magic: string;
  next: number;
} {
  let end = offset;
  while (end < bytes.length && end < offset + 16 && bytes[end] !== 0) {
    end += 1;
  }
  const magic = new TextDecoder('ascii').decode(bytes.subarray(offset, end));
  return { magic, next: end < bytes.length && bytes[end] === 0 ? end + 1 : end };
}

function detectEmbeddedMime(data: Uint8Array): string | null {
  if (data.length >= 2) {
    // BMP (`BM`)
    if (data[0] === 0x42 && data[1] === 0x4d && data.length >= 14) {
      return 'image/bmp';
    }
  }
  if (data.length >= 12) {
    // WebP (`RIFF....WEBP`)
    if (
      data[0] === 0x52 &&
      data[1] === 0x49 &&
      data[2] === 0x46 &&
      data[3] === 0x46 &&
      data[8] === 0x57 &&
      data[9] === 0x45 &&
      data[10] === 0x42 &&
      data[11] === 0x50
    ) {
      return 'image/webp';
    }
  }
  if (data.length >= 8) {
    // PNG
    if (data[0] === 0x89 && data[1] === 0x50 && data[2] === 0x4e && data[3] === 0x47) {
      return 'image/png';
    }
    // JPEG
    if (data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) {
      return 'image/jpeg';
    }
    // GIF
    if (data[0] === 0x47 && data[1] === 0x49 && data[2] === 0x46) {
      return 'image/gif';
    }
    // MP4 (`ftyp` at offset 4)
    if (data[4] === 0x66 && data[5] === 0x74 && data[6] === 0x79 && data[7] === 0x70) {
      return 'video/mp4';
    }
  }
  return null;
}

function unpackRgb565(c: number): [number, number, number] {
  const r = (((c >> 11) & 0x1f) * 255) / 31;
  const g = (((c >> 5) & 0x3f) * 255) / 63;
  const b = ((c & 0x1f) * 255) / 31;
  return [Math.round(r), Math.round(g), Math.round(b)];
}

/**
 * Software S3TC (DXT1 / DXT3 / DXT5) to RGBA8888 decoder.
 * Used as fallback when `WEBGL_compressed_texture_s3tc` is unavailable
 * and for high-res M3 `QuantizerCelebi` color extraction.
 */
export function decodeDxtToRgba(
  src: Uint8Array,
  width: number,
  height: number,
  format: 'dxt1' | 'dxt3' | 'dxt5',
): Uint8ClampedArray {
  assertValidTexDimensions(width, height);
  const out = new Uint8ClampedArray(width * height * 4);
  const blocksX = Math.max(1, Math.ceil(width / 4));
  const blocksY = Math.max(1, Math.ceil(height / 4));
  const blockSize = format === 'dxt1' ? 8 : 16;
  const view = new DataView(src.buffer, src.byteOffset, src.byteLength);

  for (let by = 0; by < blocksY; by += 1) {
    for (let bx = 0; bx < blocksX; bx += 1) {
      const blockOffset = (by * blocksX + bx) * blockSize;
      if (blockOffset + blockSize > src.byteLength) continue;

      const colorOffset = format === 'dxt1' ? blockOffset : blockOffset + 8;
      const c0 = view.getUint16(colorOffset, true);
      const c1 = view.getUint16(colorOffset + 2, true);
      const colorBits = view.getUint32(colorOffset + 4, true);

      const rgb0 = unpackRgb565(c0);
      const rgb1 = unpackRgb565(c1);
      const palette: Array<[number, number, number, number]> = [
        [rgb0[0], rgb0[1], rgb0[2], 255],
        [rgb1[0], rgb1[1], rgb1[2], 255],
        [0, 0, 0, 255],
        [0, 0, 0, 255],
      ];

      if (c0 > c1 || format !== 'dxt1') {
        palette[2] = [
          Math.round((2 * rgb0[0] + rgb1[0]) / 3),
          Math.round((2 * rgb0[1] + rgb1[1]) / 3),
          Math.round((2 * rgb0[2] + rgb1[2]) / 3),
          255,
        ];
        palette[3] = [
          Math.round((rgb0[0] + 2 * rgb1[0]) / 3),
          Math.round((rgb0[1] + 2 * rgb1[1]) / 3),
          Math.round((rgb0[2] + 2 * rgb1[2]) / 3),
          255,
        ];
      } else {
        palette[2] = [
          Math.round((rgb0[0] + rgb1[0]) / 2),
          Math.round((rgb0[1] + rgb1[1]) / 2),
          Math.round((rgb0[2] + rgb1[2]) / 2),
          255,
        ];
        palette[3] = [0, 0, 0, 0];
      }

      // Precompute DXT5 alpha palette if needed
      let dxt5Alphas: number[] | null = null;
      let dxt5AlphaLo = 0;
      let dxt5AlphaHi = 0;
      if (format === 'dxt5') {
        const a0 = src[blockOffset] ?? 0;
        const a1 = src[blockOffset + 1] ?? 0;
        dxt5Alphas = [a0, a1, 0, 0, 0, 0, 0, 0];
        if (a0 > a1) {
          for (let i = 1; i <= 6; i += 1) {
            dxt5Alphas[i + 1] = Math.round(((7 - i) * a0 + i * a1) / 7);
          }
        } else {
          for (let i = 1; i <= 4; i += 1) {
            dxt5Alphas[i + 1] = Math.round(((5 - i) * a0 + i * a1) / 5);
          }
          dxt5Alphas[6] = 0;
          dxt5Alphas[7] = 255;
        }
        dxt5AlphaLo =
          (src[blockOffset + 2] ?? 0) |
          ((src[blockOffset + 3] ?? 0) << 8) |
          ((src[blockOffset + 4] ?? 0) << 16);
        dxt5AlphaHi =
          (src[blockOffset + 5] ?? 0) |
          ((src[blockOffset + 6] ?? 0) << 8) |
          ((src[blockOffset + 7] ?? 0) << 16);
      }

      for (let py = 0; py < 4; py += 1) {
        const y = by * 4 + py;
        if (y >= height) continue;
        for (let px = 0; px < 4; px += 1) {
          const x = bx * 4 + px;
          if (x >= width) continue;
          const bitIdx = py * 4 + px;
          const code = (colorBits >>> (bitIdx * 2)) & 0x03;
          const col = palette[code] ?? [0, 0, 0, 255];
          let alpha = col[3];

          if (format === 'dxt3') {
            const byteIdx = blockOffset + (bitIdx >> 1);
            const nibble =
              (bitIdx & 1) === 0
                ? (src[byteIdx] ?? 0) & 0x0f
                : ((src[byteIdx] ?? 0) >>> 4) & 0x0f;
            alpha = nibble * 17;
          } else if (format === 'dxt5' && dxt5Alphas) {
            const aIdx =
              bitIdx < 8
                ? (dxt5AlphaLo >>> (bitIdx * 3)) & 0x07
                : (dxt5AlphaHi >>> ((bitIdx - 8) * 3)) & 0x07;
            alpha = dxt5Alphas[aIdx] ?? 255;
          }

          const dst = (y * width + x) * 4;
          out[dst] = col[0];
          out[dst + 1] = col[1];
          out[dst + 2] = col[2];
          out[dst + 3] = alpha;
        }
      }
    }
  }

  return out;
}

function halfToFloat(h: number): number {
  const s = (h & 0x8000) >> 15;
  const e = (h & 0x7c00) >> 10;
  const f = h & 0x03ff;
  if (e === 0) return (s ? -1 : 1) * 2 ** -14 * (f / 1024);
  if (e === 0x1f) return f ? 0 : (s ? -1 : 1) * 65504;
  return (s ? -1 : 1) * 2 ** (e - 15) * (1 + f / 1024);
}

function floatToByte(v: number): number {
  return Math.max(0, Math.min(255, Math.round(v * 255)));
}

function expandRawToRgba(
  src: Uint8Array,
  width: number,
  height: number,
  format: 'rgba8888' | 'rg88' | 'r8' | 'rgba16f' | 'rg16f' | 'r16f' | 'rgba32f',
): Uint8ClampedArray {
  assertValidTexDimensions(width, height);
  const count = width * height;
  const out = new Uint8ClampedArray(count * 4);
  if (format === 'rgba8888') {
    out.set(src.subarray(0, out.length));
    return out;
  }
  if (format === 'rg88') {
    for (let i = 0; i < count; i += 1) {
      const r = src[i * 2] ?? 0;
      const g = src[i * 2 + 1] ?? 255;
      out[i * 4] = r;
      out[i * 4 + 1] = r;
      out[i * 4 + 2] = r;
      out[i * 4 + 3] = g;
    }
    return out;
  }
  if (format === 'r8') {
    for (let i = 0; i < count; i += 1) {
      const v = src[i] ?? 0;
      out[i * 4] = v;
      out[i * 4 + 1] = v;
      out[i * 4 + 2] = v;
      out[i * 4 + 3] = 255;
    }
    return out;
  }
  const view = new DataView(src.buffer, src.byteOffset, src.byteLength);
  if (format === 'rgba16f') {
    for (let i = 0; i < count && i * 8 + 8 <= src.byteLength; i += 1) {
      out[i * 4] = floatToByte(halfToFloat(view.getUint16(i * 8, true)));
      out[i * 4 + 1] = floatToByte(halfToFloat(view.getUint16(i * 8 + 2, true)));
      out[i * 4 + 2] = floatToByte(halfToFloat(view.getUint16(i * 8 + 4, true)));
      out[i * 4 + 3] = floatToByte(halfToFloat(view.getUint16(i * 8 + 6, true)));
    }
    return out;
  }
  if (format === 'rg16f') {
    for (let i = 0; i < count && i * 4 + 4 <= src.byteLength; i += 1) {
      const r = floatToByte(halfToFloat(view.getUint16(i * 4, true)));
      const g = floatToByte(halfToFloat(view.getUint16(i * 4 + 2, true)));
      out[i * 4] = r;
      out[i * 4 + 1] = g;
      out[i * 4 + 2] = 0;
      out[i * 4 + 3] = 255;
    }
    return out;
  }
  if (format === 'r16f') {
    for (let i = 0; i < count && i * 2 + 2 <= src.byteLength; i += 1) {
      const v = floatToByte(halfToFloat(view.getUint16(i * 2, true)));
      out[i * 4] = v;
      out[i * 4 + 1] = v;
      out[i * 4 + 2] = v;
      out[i * 4 + 3] = 255;
    }
    return out;
  }
  // rgba32f
  for (let i = 0; i < count && i * 16 + 16 <= src.byteLength; i += 1) {
    out[i * 4] = floatToByte(view.getFloat32(i * 16, true));
    out[i * 4 + 1] = floatToByte(view.getFloat32(i * 16 + 4, true));
    out[i * 4 + 2] = floatToByte(view.getFloat32(i * 16 + 8, true));
    out[i * 4 + 3] = floatToByte(view.getFloat32(i * 16 + 12, true));
  }
  return out;
}

/**
 * Decodes a Wallpaper Engine `.tex` binary (`TEXV`/`TEXI`/`TEXB0001–0004`/`TEXS`)
 * across 3 paths: embedded MP4/PNG/JPEG/GIF passthrough, S3TC DXT1/3/5 GPU upload,
 * or raw RGBA8888/RG88/R8.
 */
export function decodeTexBinary(input: ArrayBuffer | Uint8Array): DecodedTex {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  // 1. TEXV magic
  const texv = readNullTermMagic(bytes, 0);
  if (!texv.magic.startsWith('TEXV')) {
    throw new Error(`Invalid TEXV magic: "${texv.magic}"`);
  }
  let cursor = texv.next;

  // 2. TEXI header
  const texi = readNullTermMagic(bytes, cursor);
  if (!texi.magic.startsWith('TEXI')) {
    throw new Error(`Invalid TEXI header: "${texi.magic}"`);
  }
  cursor = texi.next;
  if (cursor + 28 > bytes.byteLength) {
    throw new Error('Truncated TEXI header.');
  }
  const rawFormat = view.getUint32(cursor, true);
  const pixelFormat: TexPixelFormat = FORMAT_MAP[rawFormat] ?? 'rgba8888';
  // flags at cursor + 4
  const texWidth = view.getUint32(cursor + 8, true);
  const texHeight = view.getUint32(cursor + 12, true);
  const imageWidth = view.getUint32(cursor + 16, true) || texWidth;
  const imageHeight = view.getUint32(cursor + 20, true) || texHeight;
  if (
    texWidth > TEX_MAX_DIMENSION ||
    texHeight > TEX_MAX_DIMENSION ||
    imageWidth > TEX_MAX_DIMENSION ||
    imageHeight > TEX_MAX_DIMENSION ||
    texWidth * texHeight > TEX_MAX_PIXELS
  ) {
    throw new Error(
      `Oversized TEX header dimensions: ${texWidth}x${texHeight} (image ${imageWidth}x${imageHeight}).`,
    );
  }
  cursor += 28; // includes 4-byte unk

  // 3. TEXB container
  const texb = readNullTermMagic(bytes, cursor);
  if (!texb.magic.startsWith('TEXB')) {
    throw new Error(`Invalid TEXB container: "${texb.magic}"`);
  }
  const texbVer = Number.parseInt(texb.magic.slice(4), 10) || 1;
  cursor = texb.next;

  if (cursor + 4 > bytes.byteLength) {
    throw new Error('Truncated TEXB image count.');
  }
  const imageCount = view.getUint32(cursor, true);
  if (imageCount > TEX_MAX_IMAGES) {
    throw new Error(
      `TEXB imageCount (${imageCount}) exceeds safety limit (${TEX_MAX_IMAGES}).`,
    );
  }
  cursor += 4;

  let freeImageFormat = -1;
  let isVideoMp4 = false;
  if (texbVer >= 3) {
    if (cursor + 4 > bytes.byteLength) {
      throw new Error('Truncated TEXB freeImageFormat.');
    }
    freeImageFormat = view.getInt32(cursor, true);
    cursor += 4;
  }
  if (texbVer >= 4) {
    if (cursor + 4 > bytes.byteLength) {
      throw new Error('Truncated TEXB video flag.');
    }
    isVideoMp4 = view.getUint32(cursor, true) === 1;
    cursor += 4;
  }

  const images: TexMipImage[] = [];

  for (let imgIdx = 0; imgIdx < Math.max(1, imageCount); imgIdx += 1) {
    if (cursor + 4 > bytes.byteLength) break;
    const mipCount = view.getUint32(cursor, true);
    if (mipCount > TEX_MAX_MIPMAPS) {
      throw new Error(
        `TEXB mipCount (${mipCount}) exceeds safety limit (${TEX_MAX_MIPMAPS}).`,
      );
    }
    cursor += 4;

    for (let m = 0; m < mipCount; m += 1) {
      if (cursor + 12 > bytes.byteLength) {
        throw new Error('Truncated TEXB mipmap header.');
      }
      const w = view.getUint32(cursor, true);
      const h = view.getUint32(cursor + 4, true);
      if (w > TEX_MAX_DIMENSION || h > TEX_MAX_DIMENSION || w * h > TEX_MAX_PIXELS) {
        throw new Error(`Oversized TEXB mipmap dimensions: ${w}x${h}.`);
      }
      cursor += 8;

      let isLz4 = false;
      let decompressedSize = 0;
      if (texbVer >= 2) {
        if (cursor + 8 > bytes.byteLength) {
          throw new Error('Truncated TEXB LZ4 mipmap header.');
        }
        isLz4 = view.getUint32(cursor, true) === 1;
        decompressedSize = view.getUint32(cursor + 4, true);
        cursor += 8;
      }
      if (cursor + 4 > bytes.byteLength) {
        throw new Error('Truncated TEXB mipmap length.');
      }
      const byteLength = view.getUint32(cursor, true);
      if (byteLength > LZ4_MAX_UNCOMPRESSED_BYTES) {
        throw new Error(
          `TEXB mipmap byteLength (${byteLength}) exceeds safety limit (${LZ4_MAX_UNCOMPRESSED_BYTES}).`,
        );
      }
      cursor += 4;

      if (cursor + byteLength > bytes.byteLength) {
        throw new Error('Truncated TEXB mipmap payload.');
      }
      const rawSlice = bytes.subarray(cursor, cursor + byteLength);
      cursor += byteLength;

      if (m === 0) {
        const mipData = isLz4
          ? decompressLz4Block(rawSlice, decompressedSize, LZ4_MAX_UNCOMPRESSED_BYTES)
          : rawSlice.slice();
        images.push({
          width: w || texWidth,
          height: h || texHeight,
          data: mipData,
        });
      }
    }
  }

  // 4. Optional TEXS sprite sheet trailer (TEXS0001 / TEXS0002 / TEXS0003)
  const sprites: TexSpriteFrame[] = [];
  let gifWidth: number | undefined;
  let gifHeight: number | undefined;
  if (cursor + 12 <= bytes.byteLength) {
    const maybeTexs = readNullTermMagic(bytes, cursor);
    if (maybeTexs.magic.startsWith('TEXS')) {
      const texsVer = Number.parseInt(maybeTexs.magic.slice(4), 10) || 1;
      let sc = maybeTexs.next;
      if (sc + 4 <= bytes.byteLength) {
        const frameCount = Math.min(512, view.getUint32(sc, true));
        sc += 4;
        if (texsVer >= 3 && sc + 8 <= bytes.byteLength) {
          gifWidth = view.getUint32(sc, true);
          gifHeight = view.getUint32(sc + 4, true);
          sc += 8;
        }
        const remaining = bytes.byteLength - sc;
        const useAffineFrame =
          texsVer >= 3 && frameCount > 0 && remaining >= frameCount * 32;
        const stride = useAffineFrame ? 32 : 24;
        for (let i = 0; i < frameCount; i += 1) {
          if (sc + stride > bytes.byteLength) break;
          const imageId = view.getUint32(sc, true);
          const frametime = view.getFloat32(sc + 4, true);
          const x = view.getFloat32(sc + 8, true);
          const y = view.getFloat32(sc + 12, true);
          let width: number;
          let height: number;
          if (useAffineFrame) {
            const widthX = view.getFloat32(sc + 16, true);
            const widthY = view.getFloat32(sc + 20, true);
            const heightX = view.getFloat32(sc + 24, true);
            const heightY = view.getFloat32(sc + 28, true);
            width = Math.hypot(widthX, widthY) || Math.abs(widthX);
            height = Math.hypot(heightX, heightY) || Math.abs(heightY);
          } else {
            width = view.getFloat32(sc + 16, true);
            height = view.getFloat32(sc + 20, true);
          }
          sprites.push({ imageId, frametime, x, y, width, height });
          sc += stride;
        }
      }
    }
  }

  const primary = images[0];
  if (!primary) {
    throw new Error('TEX binary contained no readable mipmap data.');
  }
  const topMipData = primary.data;
  const topWidth = primary.width;
  const topHeight = primary.height;

  // Path 1: Embedded MP4 / PNG / JPEG / GIF / WebP / BMP passthrough
  const detectedMime = detectEmbeddedMime(topMipData);
  const freeImageMime =
    freeImageFormat >= 0 ? FREE_IMAGE_MIME_MAP[freeImageFormat] : undefined;
  if (isVideoMp4 || detectedMime || freeImageMime) {
    const mimeType =
      detectedMime ?? freeImageMime ?? (isVideoMp4 ? 'video/mp4' : 'image/png');
    return {
      kind: 'embedded',
      mimeType,
      data: topMipData,
      width: topWidth,
      height: topHeight,
      imageWidth,
      imageHeight,
      isVideo: isVideoMp4 || mimeType === 'video/mp4',
      sprites,
      gifWidth,
      gifHeight,
      images,
    };
  }

  // Path 2: S3TC DXT1 / DXT3 / DXT5 / BC7 direct GPU upload
  if (
    pixelFormat === 'dxt1' ||
    pixelFormat === 'dxt3' ||
    pixelFormat === 'dxt5' ||
    pixelFormat === 'bc7'
  ) {
    return {
      kind: 'compressed',
      compression: pixelFormat,
      data: topMipData,
      width: topWidth,
      height: topHeight,
      imageWidth,
      imageHeight,
      sprites,
      gifWidth,
      gifHeight,
      images,
    };
  }

  // Path 3: Raw RGBA8888 / RG88 / R8 / Float formats
  return {
    kind: 'rgba',
    rgba: expandRawToRgba(topMipData, topWidth, topHeight, pixelFormat),
    width: topWidth,
    height: topHeight,
    imageWidth,
    imageHeight,
    sprites,
    gifWidth,
    gifHeight,
    images,
  };
}

/**
 * Converts a decoded `.tex` texture to RGBA8888 pixels for software fallback
 * or high-res M3 `QuantizerCelebi` seed-color extraction.
 */
export function decodeTexToRgba(
  decoded: DecodedTex,
): { rgba: Uint8ClampedArray; width: number; height: number } | null {
  if (decoded.kind === 'rgba') {
    return { rgba: decoded.rgba, width: decoded.width, height: decoded.height };
  }
  if (decoded.kind === 'compressed' && decoded.compression !== 'bc7') {
    return {
      rgba: decodeDxtToRgba(
        decoded.data,
        decoded.width,
        decoded.height,
        decoded.compression,
      ),
      width: decoded.width,
      height: decoded.height,
    };
  }
  return null;
}
