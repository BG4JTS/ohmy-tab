import { describe, expect, it } from 'vitest';
import {
  decompressLz4Block,
  LZ4_MAX_UNCOMPRESSED_BYTES,
} from '@/wallpapers/pkg/lz4-decompress';
import {
  decodeDxtToRgba,
  decodeTexBinary,
  decodeTexToRgba,
  TEX_MAX_DIMENSION,
  TEX_MAX_IMAGES,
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

describe('LZ4 & TEX boundary and pixel-format coverage (SLOP-P1-09)', () => {
  it('handles extended literal/match lengths, zero size, partial output, and all error paths in LZ4', () => {
    expect(decompressLz4Block(new Uint8Array(), 0)).toEqual(new Uint8Array(0));
    expect(() => decompressLz4Block(new Uint8Array(), -1)).toThrow(/uncompressedSize/i);
    expect(() => decompressLz4Block(new Uint8Array(), 1.5)).toThrow(
      /uncompressedSize/i,
    );

    // Extended literal length: token 0xF0, extra 255 + 5 => 275 literals
    const litPayload = new Uint8Array(275).fill(65);
    const extLitBlock = concatBytes([new Uint8Array([0xf0, 255, 5]), litPayload]);
    const litOut = decompressLz4Block(extLitBlock, 300); // partial output path
    expect(litOut.length).toBe(275);
    expect(litOut[274]).toBe(65);

    // Extended match length: 1 literal 'A', offset 1, matchLen = 15 + 255 + 1 + 4 = 275
    const extMatchBlock = new Uint8Array([0x1f, 65, 1, 0, 255, 1]);
    const matchOut = decompressLz4Block(extMatchBlock, 276);
    expect(matchOut.length).toBe(276);
    expect(matchOut[275]).toBe(65);

    // Error paths
    expect(() => decompressLz4Block(new Uint8Array([0xf0]), 10)).toThrow(
      /Truncated LZ4 literal length/i,
    );
    expect(() => decompressLz4Block(new Uint8Array([0x30, 1, 2, 3]), 2)).toThrow(
      /literal overflow/i,
    );
    expect(() => decompressLz4Block(new Uint8Array([0x10, 65, 1]), 10)).toThrow(
      /Truncated LZ4 match offset/i,
    );
    expect(() => decompressLz4Block(new Uint8Array([0x10, 65, 5, 0]), 10)).toThrow(
      /Invalid LZ4 match offset/i,
    );
    expect(() => decompressLz4Block(new Uint8Array([0x1f, 65, 1, 0]), 100)).toThrow(
      /Truncated LZ4 match length/i,
    );
    expect(() => decompressLz4Block(new Uint8Array([0x15, 65, 1, 0]), 5)).toThrow(
      /match overflow/i,
    );
  });

  it('rejects malformed TEX headers and truncated mipmaps', () => {
    expect(() => decodeTexBinary(cstr('BADM0001'))).toThrow(/TEXV/i);
    expect(() =>
      decodeTexBinary(concatBytes([cstr('TEXV0005'), cstr('BADI0001')])),
    ).toThrow(/TEXI/i);
    expect(() =>
      decodeTexBinary(concatBytes([cstr('TEXV0005'), cstr('TEXI0001'), u32(0)])),
    ).toThrow(/Truncated TEXI/i);
    expect(() =>
      decodeTexBinary(
        concatBytes([
          cstr('TEXV0005'),
          cstr('TEXI0001'),
          u32(0),
          u32(0),
          u32(1),
          u32(1),
          u32(1),
          u32(1),
          u32(0),
          cstr('BADB0001'),
        ]),
      ),
    ).toThrow(/TEXB/i);

    const header = concatBytes([
      cstr('TEXV0005'),
      cstr('TEXI0001'),
      u32(0),
      u32(0),
      u32(1),
      u32(1),
      u32(1),
      u32(1),
      u32(0),
    ]);
    expect(() =>
      decodeTexBinary(concatBytes([header, cstr('TEXB0001'), u32(1), u32(1), u32(1)])),
    ).toThrow(/Truncated TEXB mipmap header/i);
    expect(() =>
      decodeTexBinary(
        concatBytes([header, cstr('TEXB0002'), u32(1), u32(1), u32(1), u32(1), u32(0)]),
      ),
    ).toThrow(/Truncated TEXB LZ4/i);
    expect(() =>
      decodeTexBinary(
        concatBytes([
          header,
          cstr('TEXB0002'),
          u32(1),
          u32(1),
          u32(1),
          u32(1),
          u32(0),
          u32(0),
        ]),
      ),
    ).toThrow(/Truncated TEXB mipmap length/i);
    expect(() =>
      decodeTexBinary(
        concatBytes([
          header,
          cstr('TEXB0001'),
          u32(1),
          u32(1),
          u32(1),
          u32(1),
          u32(99),
          new Uint8Array([1, 2]),
        ]),
      ),
    ).toThrow(/Truncated TEXB mipmap payload/i);
    expect(() =>
      decodeTexBinary(concatBytes([header, cstr('TEXB0001'), u32(0)])),
    ).toThrow(/no readable mipmap/i);
  });

  it('decodes DXT1 transparent mode, DXT3, DXT5 alpha branches, and all raw/float formats', () => {
    // DXT1 transparent (c0 <= c1): c0 = 0x0000, c1 = 0xFFFF, all pixels code=3 (transparent)
    const dxt1Trans = new Uint8Array([0x00, 0x00, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]);
    const tOut = decodeDxtToRgba(dxt1Trans, 4, 4, 'dxt1');
    expect(tOut[3]).toBe(0);

    // DXT3 alpha nibbles: first byte 0xF0 => px0 alpha=0, px1 alpha=255
    const dxt3 = new Uint8Array(16);
    dxt3[0] = 0xf0;
    const dxt3Out = decodeDxtToRgba(dxt3, 4, 4, 'dxt3');
    expect(dxt3Out[3]).toBe(0);
    expect(dxt3Out[7]).toBe(255);

    // DXT5 a0 > a1 and a0 <= a1
    const dxt5Hi = new Uint8Array(16);
    dxt5Hi[0] = 200;
    dxt5Hi[1] = 20;
    expect(decodeDxtToRgba(dxt5Hi, 4, 4, 'dxt5')[3]).toBe(200);
    const dxt5Lo = new Uint8Array(16);
    dxt5Lo[0] = 20;
    dxt5Lo[1] = 200;
    // code 6 => 0, code 7 => 255
    dxt5Lo[2] = 0b00111110;
    const dxt5LoOut = decodeDxtToRgba(dxt5Lo, 4, 4, 'dxt5');
    expect(dxt5LoOut[3]).toBe(0);
    expect(dxt5LoOut[7]).toBe(255);

    // Truncated DXT block skipped cleanly
    expect(decodeDxtToRgba(new Uint8Array(4), 4, 4, 'dxt1')).toEqual(
      new Uint8ClampedArray(64),
    );

    const makeRawTex = (fmt: number, payload: Uint8Array) =>
      concatBytes([
        cstr('TEXV0005'),
        cstr('TEXI0001'),
        u32(fmt),
        u32(0),
        u32(1),
        u32(1),
        u32(1),
        u32(1),
        u32(0),
        cstr('TEXB0001'),
        u32(1),
        u32(1),
        u32(1),
        u32(1),
        u32(payload.length),
        payload,
      ]);

    const rg88 = decodeTexBinary(makeRawTex(8, new Uint8Array([100, 180])));
    expect(decodeTexToRgba(rg88)?.rgba).toEqual(
      new Uint8ClampedArray([100, 100, 100, 180]),
    );

    const r8 = decodeTexBinary(makeRawTex(9, new Uint8Array([77])));
    expect(decodeTexToRgba(r8)?.rgba).toEqual(new Uint8ClampedArray([77, 77, 77, 255]));

    // Float16 1.0 = 0x3C00, 0.0 = 0x0000
    const rgba16f = decodeTexBinary(
      makeRawTex(10, new Uint8Array([0x00, 0x3c, 0x00, 0x00, 0x00, 0x3c, 0x00, 0x3c])),
    );
    expect(decodeTexToRgba(rgba16f)?.rgba).toEqual(
      new Uint8ClampedArray([255, 0, 255, 255]),
    );

    const r16f = decodeTexBinary(makeRawTex(11, new Uint8Array([0x00, 0x3c])));
    expect(decodeTexToRgba(r16f)?.rgba).toEqual(
      new Uint8ClampedArray([255, 255, 255, 255]),
    );

    const rg16f = decodeTexBinary(
      makeRawTex(12, new Uint8Array([0x00, 0x3c, 0x00, 0x00])),
    );
    expect(decodeTexToRgba(rg16f)?.rgba).toEqual(
      new Uint8ClampedArray([255, 0, 0, 255]),
    );

    const f32Buf = new Uint8Array(16);
    const dv = new DataView(f32Buf.buffer);
    dv.setFloat32(0, 1, true);
    dv.setFloat32(4, 0, true);
    dv.setFloat32(8, 0.5, true);
    dv.setFloat32(12, 1, true);
    const rgba32f = decodeTexBinary(makeRawTex(15, f32Buf));
    expect(decodeTexToRgba(rgba32f)?.rgba).toEqual(
      new Uint8ClampedArray([255, 0, 128, 255]),
    );

    // BC7 returns null on software decode
    const bc7 = decodeTexBinary(makeRawTex(16, new Uint8Array(16)));
    expect(decodeTexToRgba(bc7)).toBeNull();

    // Embedded PNG / GIF / BMP magic detection + TEXS0001 non-affine trailer
    const pngMagic = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const gifMagic = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0, 0]);
    const bmpMagic = new Uint8Array(14);
    bmpMagic[0] = 0x42;
    bmpMagic[1] = 0x4d;
    expect(decodeTexBinary(makeRawTex(0, pngMagic))).toMatchObject({
      kind: 'embedded',
      mimeType: 'image/png',
    });
    expect(decodeTexBinary(makeRawTex(0, gifMagic))).toMatchObject({
      kind: 'embedded',
      mimeType: 'image/gif',
    });
    expect(decodeTexBinary(makeRawTex(0, bmpMagic))).toMatchObject({
      kind: 'embedded',
      mimeType: 'image/bmp',
    });
    expect(decodeTexToRgba(decodeTexBinary(makeRawTex(0, pngMagic)))).toBeNull();

    const f32 = (val: number): Uint8Array => {
      const b = new Uint8Array(4);
      new DataView(b.buffer).setFloat32(0, val, true);
      return b;
    };
    const texs1 = concatBytes([
      makeRawTex(9, new Uint8Array([128])),
      cstr('TEXS0001'),
      u32(1),
      u32(0),
      f32(0.1),
      f32(1),
      f32(2),
      f32(16),
      f32(32),
    ]);
    const decodedTexs1 = decodeTexBinary(texs1);
    expect(decodedTexs1.sprites).toHaveLength(1);
    expect(decodedTexs1.sprites[0]?.width).toBe(16);
    expect(decodedTexs1.sprites[0]?.height).toBe(32);
  });

  it('rejects oversized LZ4 output and crafted TEX dimensions/image counts (RT-SEC-06)', () => {
    expect(() =>
      decompressLz4Block(new Uint8Array([0]), LZ4_MAX_UNCOMPRESSED_BYTES + 1),
    ).toThrow(/exceeds safety limit/i);

    expect(() =>
      decodeDxtToRgba(new Uint8Array(8), TEX_MAX_DIMENSION + 4, 4, 'dxt1'),
    ).toThrow(/oversized TEX dimensions/i);

    // Crafted TEXI claiming 16384x16384
    const oversizedHeaderTex = concatBytes([
      cstr('TEXV0005'),
      cstr('TEXI0001'),
      u32(0),
      u32(0),
      u32(16384),
      u32(16384),
      u32(16384),
      u32(16384),
      u32(0),
      cstr('TEXB0001'),
      u32(1),
    ]);
    expect(() => decodeTexBinary(oversizedHeaderTex)).toThrow(
      /Oversized TEX header dimensions/i,
    );

    // Crafted TEXB claiming excessive imageCount
    const excessiveImagesTex = concatBytes([
      cstr('TEXV0005'),
      cstr('TEXI0001'),
      u32(0),
      u32(0),
      u32(4),
      u32(4),
      u32(4),
      u32(4),
      u32(0),
      cstr('TEXB0001'),
      u32(TEX_MAX_IMAGES + 10),
    ]);
    expect(() => decodeTexBinary(excessiveImagesTex)).toThrow(
      /imageCount.*exceeds safety limit/i,
    );
  });
});
