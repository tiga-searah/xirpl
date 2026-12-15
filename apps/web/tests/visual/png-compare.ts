import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

export interface DecodedPng {
  width: number;
  height: number;
  rgba: Uint8Array;
}

export interface PngDiffResult {
  baselineWidth: number;
  baselineHeight: number;
  actualWidth: number;
  actualHeight: number;
  widthDelta: number;
  heightDelta: number;
  sameDimensions: boolean;
  rmse: number;
  diffPercent: number;
}

function paethPredictor(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

export function decodePng(buffer: Uint8Array): DecodedPng {
  const view = new DataView(
    buffer.buffer,
    buffer.byteOffset,
    buffer.byteLength,
  );

  // Verify 8-byte PNG signature
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  for (let i = 0; i < 8; i++) {
    if (buffer[i] !== sig[i]) {
      throw new Error('Invalid PNG signature');
    }
  }

  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  let interlace = 0;
  const idatChunks: Uint8Array[] = [];

  let offset = 8;
  while (offset < buffer.length) {
    const length = view.getUint32(offset, false);
    const type = String.fromCharCode(
      buffer[offset + 4]!,
      buffer[offset + 5]!,
      buffer[offset + 6]!,
      buffer[offset + 7]!,
    );
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;

    if (type === 'IHDR') {
      width = view.getUint32(dataStart, false);
      height = view.getUint32(dataStart + 4, false);
      bitDepth = buffer[dataStart + 8]!;
      colorType = buffer[dataStart + 9]!;
      interlace = buffer[dataStart + 12]!;
    } else if (type === 'IDAT') {
      idatChunks.push(buffer.subarray(dataStart, dataEnd));
    } else if (type === 'IEND') {
      break;
    }

    offset = dataEnd + 4; // skip CRC
  }

  if (
    bitDepth !== 8 ||
    interlace !== 0 ||
    (colorType !== 6 && colorType !== 2)
  ) {
    throw new Error(
      `Unsupported PNG format (bitDepth=${bitDepth}, colorType=${colorType}, interlace=${interlace})`,
    );
  }

  const channels = colorType === 6 ? 4 : 3;
  const totalLen = idatChunks.reduce((acc, c) => acc + c.length, 0);
  const compressed = new Uint8Array(totalLen);
  let pos = 0;
  for (const chunk of idatChunks) {
    compressed.set(chunk, pos);
    pos += chunk.length;
  }

  const raw = inflateSync(compressed);
  const stride = width * channels;
  const unfiltered = new Uint8Array(height * stride);

  for (let y = 0; y < height; y++) {
    const scanStart = y * (stride + 1);
    const filterType = raw[scanStart]!;
    const outStart = y * stride;

    for (let x = 0; x < stride; x++) {
      const rawByte = raw[scanStart + 1 + x]!;
      const left = x >= channels ? unfiltered[outStart + x - channels]! : 0;
      const up = y > 0 ? unfiltered[outStart - stride + x]! : 0;
      const upLeft =
        x >= channels && y > 0
          ? unfiltered[outStart - stride + x - channels]!
          : 0;

      let recon = rawByte;
      if (filterType === 1) recon = (rawByte + left) & 0xff;
      else if (filterType === 2) recon = (rawByte + up) & 0xff;
      else if (filterType === 3) recon = (rawByte + ((left + up) >> 1)) & 0xff;
      else if (filterType === 4)
        recon = (rawByte + paethPredictor(left, up, upLeft)) & 0xff;

      unfiltered[outStart + x] = recon;
    }
  }

  if (channels === 4) {
    return { width, height, rgba: unfiltered };
  }

  const rgba = new Uint8Array(width * height * 4);
  for (let i = 0, j = 0; i < unfiltered.length; i += 3, j += 4) {
    rgba[j] = unfiltered[i]!;
    rgba[j + 1] = unfiltered[i + 1]!;
    rgba[j + 2] = unfiltered[i + 2]!;
    rgba[j + 3] = 255;
  }
  return { width, height, rgba };
}

export function comparePngFiles(
  baselinePath: string,
  actualPath: string,
  channelThreshold = 16,
): PngDiffResult {
  const baseline = decodePng(readFileSync(baselinePath));
  const actual = decodePng(readFileSync(actualPath));

  const minW = Math.min(baseline.width, actual.width);
  const minH = Math.min(baseline.height, actual.height);
  const maxW = Math.max(baseline.width, actual.width);
  const maxH = Math.max(baseline.height, actual.height);
  const unionPixels = maxW * maxH;
  const overlapPixels = minW * minH;
  const extraPixels = unionPixels - overlapPixels;

  let squaredErrorSum = extraPixels * (255 * 255 * 3);
  let diffPixels = extraPixels;

  for (let y = 0; y < minH; y++) {
    for (let x = 0; x < minW; x++) {
      const bi = (y * baseline.width + x) * 4;
      const ai = (y * actual.width + x) * 4;

      const dr = baseline.rgba[bi]! - actual.rgba[ai]!;
      const dg = baseline.rgba[bi + 1]! - actual.rgba[ai + 1]!;
      const db = baseline.rgba[bi + 2]! - actual.rgba[ai + 2]!;

      squaredErrorSum += dr * dr + dg * dg + db * db;
      if (
        Math.abs(dr) > channelThreshold ||
        Math.abs(dg) > channelThreshold ||
        Math.abs(db) > channelThreshold
      ) {
        diffPixels += 1;
      }
    }
  }

  const rmse =
    unionPixels > 0 ? Math.sqrt(squaredErrorSum / (unionPixels * 3)) : 0;
  const diffPercent = unionPixels > 0 ? (diffPixels / unionPixels) * 100 : 0;

  return {
    baselineWidth: baseline.width,
    baselineHeight: baseline.height,
    actualWidth: actual.width,
    actualHeight: actual.height,
    widthDelta: Math.abs(actual.width - baseline.width),
    heightDelta: Math.abs(actual.height - baseline.height),
    sameDimensions:
      baseline.width === actual.width && baseline.height === actual.height,
    rmse: Number(rmse.toFixed(2)),
    diffPercent: Number(diffPercent.toFixed(2)),
  };
}
