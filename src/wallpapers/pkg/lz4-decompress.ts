/**
 * Hard upper bound on a single LZ4 block output (64 MiB — covers up to 4096x4096 RGBA8888).
 * Prevents OOM / main-thread DoS from crafted `.tex` headers claiming gigabyte outputs.
 */
export const LZ4_MAX_UNCOMPRESSED_BYTES = 64 * 1024 * 1024;

/**
 * Pure TypeScript LZ4 Block decompressor (< 1.5 KB gzip, zero dependencies).
 * Used by the lazy-loaded Wallpaper Engine `.tex` decoder (`TEXB0002`–`TEXB0004`).
 */
export function decompressLz4Block(
  input: Uint8Array,
  uncompressedSize: number,
  maxOutputBytes: number = LZ4_MAX_UNCOMPRESSED_BYTES,
): Uint8Array {
  if (!Number.isInteger(uncompressedSize) || uncompressedSize < 0) {
    throw new Error(`Invalid LZ4 uncompressedSize: ${uncompressedSize}`);
  }
  if (uncompressedSize > maxOutputBytes) {
    throw new Error(
      `LZ4 uncompressedSize (${uncompressedSize} bytes) exceeds safety limit (${maxOutputBytes} bytes).`,
    );
  }
  if (uncompressedSize === 0) {
    return new Uint8Array(0);
  }

  const output = new Uint8Array(uncompressedSize);
  const srcLen = input.length;
  let s = 0;
  let d = 0;

  while (s < srcLen) {
    const token = input[s++] ?? 0;

    // 1. Literal length
    let litLen = token >>> 4;
    if (litLen === 15) {
      let extra = 255;
      while (extra === 255) {
        if (s >= srcLen) throw new Error('Truncated LZ4 literal length');
        extra = input[s++] ?? 0;
        litLen += extra;
      }
    }

    if (s + litLen > srcLen) {
      throw new Error('Truncated LZ4 literal payload');
    }
    if (d + litLen > uncompressedSize) {
      throw new Error('LZ4 literal overflow beyond uncompressedSize');
    }

    output.set(input.subarray(s, s + litLen), d);
    s += litLen;
    d += litLen;

    // End of block check (last sequence has no match)
    if (s >= srcLen) break;

    // 2. Match offset (16-bit little-endian)
    if (s + 2 > srcLen) {
      throw new Error('Truncated LZ4 match offset');
    }
    const offset = (input[s++] ?? 0) | ((input[s++] ?? 0) << 8);
    if (offset === 0 || offset > d) {
      throw new Error(`Invalid LZ4 match offset: ${offset} at output ${d}`);
    }

    // 3. Match length
    let matchLen = (token & 0x0f) + 4;
    if ((token & 0x0f) === 15) {
      let extra = 255;
      while (extra === 255) {
        if (s >= srcLen) throw new Error('Truncated LZ4 match length');
        extra = input[s++] ?? 0;
        matchLen += extra;
      }
    }

    if (d + matchLen > uncompressedSize) {
      throw new Error('LZ4 match overflow beyond uncompressedSize');
    }

    // Byte-by-byte copy handles overlapping RLE-style matches cleanly
    let matchPos = d - offset;
    for (let i = 0; i < matchLen; i += 1) {
      output[d++] = output[matchPos++] ?? 0;
    }
  }

  return d === uncompressedSize ? output : output.subarray(0, d);
}
