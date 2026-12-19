import { describe, expect, it } from 'vitest';
import { decompressLz4Block } from '@/wallpapers/pkg/lz4-decompress';
import {
  decodeDxtToRgba,
  decodeTexBinary,
  decodeTexToRgba,
} from '@/wallpapers/pkg/tex-decoder';

function concatBytes(parts: Uint8Array[]): Uint8Array {
  const total = parts.reduce((acc, p) => acc + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) {
    out.set(p, off);
    off += p.length;
  }
  return out;
}

function u32(val: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setUint32(0, val, true);
  return b;
}

function i32(val: number): Uint8Array {
  const b = new Uint8Array(4);
  new DataView(b.buffer).setInt32(0, val, true);
  return b;
}

function cstr(s: string): Uint8Array {
  return concatBytes([new TextEncoder().encode(s), new Uint8Array([0])]);
}

describe('LZ4 Block Decompressor & TEX Binary Decoder', () => {
  it('decompresses literal-only and overlapping RLE LZ4 blocks accurately', () => {
    // Literal "ABCD" (token 0x40), then match offset 1, matchLen = 4 + 2 = 6 -> "ABCDDDDDDD"
    // token: litLen=4 (0x40), matchLenField=2 (0x02) -> 0x42
    const compressed = new Uint8Array([
      0x42,
      65,
      66,
      67,
      68, // "ABCD"
      0x01,
      0x00, // offset = 1 (repeats 'D')
    ]);
    const out = decompressLz4Block(compressed, 10);
    expect(new TextDecoder().decode(out)).toBe('ABCDDDDDDD');
  });

  it('throws on truncated or invalid LZ4 blocks', () => {
    expect(() => decompressLz4Block(new Uint8Array([0x50, 1, 2]), 5)).toThrow();
    expect(() => decompressLz4Block(new Uint8Array([0x10, 65, 0, 0]), 5)).toThrow(
      /offset/i,
    );
  });

  it('decodes raw RGBA8888 TEXB0002 with LZ4 compression', () => {
    // 2x1 RGBA8888 (8 bytes): [255, 0, 128, 255, 255, 0, 128, 255]
    // LZ4: 4 literals + match offset 4, matchLen 4 (token = 0x40)
    const lz4Payload = new Uint8Array([0x40, 255, 0, 128, 255, 4, 0]);
    const tex = concatBytes([
      cstr('TEXV0005'),
      cstr('TEXI0001'),
      u32(0), // format RGBA8888
      u32(0), // flags
      u32(2),
      u32(1), // tex W/H
      u32(2),
      u32(1), // img W/H
      u32(0), // unk
      cstr('TEXB0002'),
      u32(1), // imageCount
      u32(1), // mipCount
      u32(2),
      u32(1), // mip W/H
      u32(1), // isLz4
      u32(8), // decompressedSize
      u32(lz4Payload.length),
      lz4Payload,
    ]);

    const decoded = decodeTexBinary(tex);
    expect(decoded.kind).toBe('rgba');
    if (decoded.kind === 'rgba') {
      expect(Array.from(decoded.rgba)).toEqual([255, 0, 128, 255, 255, 0, 128, 255]);
    }
  });

  it('decodes TEXB0004 embedded MP4 passthrough', () => {
    const fakeMp4 = new Uint8Array([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x6d, 0x70, 0x34, 0x32,
    ]);
    const tex = concatBytes([
      cstr('TEXV0005'),
      cstr('TEXI0001'),
      u32(0),
      u32(0),
      u32(1920),
      u32(1080),
      u32(1920),
      u32(1080),
      u32(0),
      cstr('TEXB0004'),
      u32(1), // imageCount
      i32(-1), // freeImageFormat
      u32(1), // isVideoMp4
      u32(1), // mipCount
      u32(1920),
      u32(1080),
      u32(0),
      u32(0), // not lz4
      u32(fakeMp4.length),
      fakeMp4,
    ]);

    const decoded = decodeTexBinary(tex);
    expect(decoded.kind).toBe('embedded');
    if (decoded.kind === 'embedded') {
      expect(decoded.isVideo).toBe(true);
      expect(decoded.mimeType).toBe('video/mp4');
      expect(decoded.data.length).toBe(fakeMp4.length);
    }
  });

  it('decodes S3TC DXT1 block via GPU path and software RGBA fallback', () => {
    // 4x4 DXT1 single solid red block: c0 = 0xF800 (red), c1 = 0x0000, bits = 0x00000000
    const dxt1Block = new Uint8Array([0x00, 0xf8, 0x00, 0x00, 0, 0, 0, 0]);
    const rgba = decodeDxtToRgba(dxt1Block, 4, 4, 'dxt1');
    expect(rgba.length).toBe(4 * 4 * 4);
    expect(rgba[0]).toBe(255);
    expect(rgba[1]).toBe(0);
    expect(rgba[2]).toBe(0);
    expect(rgba[3]).toBe(255);

    const tex = concatBytes([
      cstr('TEXV0005'),
      cstr('TEXI0001'),
      u32(7),
      u32(0),
      u32(4),
      u32(4),
      u32(4),
      u32(4),
      u32(0),
      cstr('TEXB0001'),
      u32(1),
      u32(1),
      u32(4),
      u32(4),
      u32(dxt1Block.length),
      dxt1Block,
    ]);
    const decoded = decodeTexBinary(tex);
    expect(decoded.kind).toBe('compressed');
    const converted = decodeTexToRgba(decoded);
    expect(converted?.rgba[0]).toBe(255);
  });

  it('detects FreeImageFormat mappings (JPEG/WebP/BMP) and non-embedded TEXB0004 DXT5', () => {
    // WebP magic: RIFF....WEBP
    const fakeWebp = new Uint8Array([
      0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
    ]);
    const webpTex = concatBytes([
      cstr('TEXV0005'),
      cstr('TEXI0001'),
      u32(0),
      u32(0),
      u32(64),
      u32(64),
      u32(64),
      u32(64),
      u32(0),
      cstr('TEXB0003'),
      u32(1),
      i32(35), // FIF_WEBP
      u32(1),
      u32(64),
      u32(64),
      u32(0),
      u32(0),
      u32(fakeWebp.length),
      fakeWebp,
    ]);
    const decodedWebp = decodeTexBinary(webpTex);
    expect(decodedWebp.kind).toBe('embedded');
    if (decodedWebp.kind === 'embedded') {
      expect(decodedWebp.mimeType).toBe('image/webp');
      expect(decodedWebp.isVideo).toBe(false);
    }

    // FreeImageFormat JPEG without magic bytes still maps via enum
    const opaqueJpeg = new Uint8Array([0x01, 0x02, 0x03, 0x04]);
    const jpegTex = concatBytes([
      cstr('TEXV0005'),
      cstr('TEXI0001'),
      u32(0),
      u32(0),
      u32(8),
      u32(8),
      u32(8),
      u32(8),
      u32(0),
      cstr('TEXB0003'),
      u32(1),
      i32(2), // FIF_JPEG
      u32(1),
      u32(8),
      u32(8),
      u32(0),
      u32(0),
      u32(opaqueJpeg.length),
      opaqueJpeg,
    ]);
    const decodedJpeg = decodeTexBinary(jpegTex);
    expect(decodedJpeg.kind).toBe('embedded');
    if (decodedJpeg.kind === 'embedded') {
      expect(decodedJpeg.mimeType).toBe('image/jpeg');
    }

    // TEXB0004 non-embedded DXT5 compressed mipmap (freeImageFormat = -1, isVideoMp4 = 0)
    const dxt5Block = new Uint8Array(16);
    const texb4Dxt5 = concatBytes([
      cstr('TEXV0005'),
      cstr('TEXI0001'),
      u32(4), // DXT5
      u32(0),
      u32(4),
      u32(4),
      u32(4),
      u32(4),
      u32(0),
      cstr('TEXB0004'),
      u32(1),
      i32(-1),
      u32(0),
      u32(1),
      u32(4),
      u32(4),
      u32(0),
      u32(0),
      u32(dxt5Block.length),
      dxt5Block,
    ]);
    const decodedDxt5 = decodeTexBinary(texb4Dxt5);
    expect(decodedDxt5.kind).toBe('compressed');
    if (decodedDxt5.kind === 'compressed') {
      expect(decodedDxt5.compression).toBe('dxt5');
    }
  });

  it('decodes multi-image TEX (imageCount > 1) and TEXS0003 sprite trailer', () => {
    const f32 = (val: number): Uint8Array => {
      const b = new Uint8Array(4);
      new DataView(b.buffer).setFloat32(0, val, true);
      return b;
    };
    const img0 = new Uint8Array([255, 0, 0, 255]);
    const img1 = new Uint8Array([0, 255, 0, 255]);
    const tex = concatBytes([
      cstr('TEXV0005'),
      cstr('TEXI0001'),
      u32(0), // RGBA8888
      u32(0),
      u32(1),
      u32(1),
      u32(1),
      u32(1),
      u32(0),
      cstr('TEXB0002'),
      u32(2), // imageCount = 2
      // image 0
      u32(1),
      u32(1),
      u32(1),
      u32(0),
      u32(0),
      u32(img0.length),
      img0,
      // image 1
      u32(1),
      u32(1),
      u32(1),
      u32(0),
      u32(0),
      u32(img1.length),
      img1,
      // TEXS0003 trailer
      cstr('TEXS0003'),
      u32(1), // frameCount
      u32(256), // gifWidth
      u32(128), // gifHeight
      u32(1), // imageId
      f32(0.05), // frametime
      f32(10), // x
      f32(20), // y
      f32(64), // widthX
      f32(0), // widthY
      f32(0), // heightX
      f32(32), // heightY
    ]);

    const decoded = decodeTexBinary(tex);
    expect(decoded.images).toHaveLength(2);
    expect(decoded.gifWidth).toBe(256);
    expect(decoded.gifHeight).toBe(128);
    expect(decoded.sprites).toHaveLength(1);
    expect(decoded.sprites[0]).toEqual({
      imageId: 1,
      frametime: expect.closeTo(0.05, 5),
      x: 10,
      y: 20,
      width: 64,
      height: 32,
    });
  });
});
