export const MAX_STORE_LOGO_BYTES = 2 * 1024 * 1024;
export const STORE_LOGO_ACCEPT = "image/png,image/jpeg";
const STORE_LOGO_FILENAME_PATTERN = /^[a-f0-9]{48}\.(?:jpg|png)$/;

export type StoreLogoFileType = {
  extension: "jpg" | "png";
  mimeType: "image/jpeg" | "image/png";
};

const pngSignature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
const jpegStartOfFrameMarkers = new Set([
  0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
]);

export function detectStoreLogoFileType(bytes: Uint8Array): StoreLogoFileType | null {
  if (isPng(bytes)) {
    return { extension: "png", mimeType: "image/png" };
  }

  if (isJpeg(bytes)) {
    return { extension: "jpg", mimeType: "image/jpeg" };
  }

  return null;
}

export function isValidStoreLogoFilename(fileName: string) {
  return STORE_LOGO_FILENAME_PATTERN.test(fileName);
}

function isPng(bytes: Uint8Array) {
  if (bytes.length < 33 || !pngSignature.every((byte, index) => bytes[index] === byte)) {
    return false;
  }

  const isHeaderChunk = readAscii(bytes, 12, 16) === "IHDR";
  const width = readUint32(bytes, 16);
  const height = readUint32(bytes, 20);
  if (!isHeaderChunk || width < 1 || height < 1 || width > 20_000 || height > 20_000) {
    return false;
  }

  let offset = 8;
  let hasImageData = false;

  while (offset + 12 <= bytes.length) {
    const chunkLength = readUint32(bytes, offset);
    const chunkType = readAscii(bytes, offset + 4, offset + 8);
    const nextOffset = offset + 12 + chunkLength;
    if (nextOffset > bytes.length) return false;

    if (chunkType === "IDAT") hasImageData = true;
    if (chunkType === "IEND") {
      return chunkLength === 0 && hasImageData && nextOffset === bytes.length;
    }

    offset = nextOffset;
  }

  return false;
}

function isJpeg(bytes: Uint8Array) {
  if (
    bytes.length < 12 ||
    bytes[0] !== 0xff ||
    bytes[1] !== 0xd8 ||
    bytes.at(-2) !== 0xff ||
    bytes.at(-1) !== 0xd9
  ) {
    return false;
  }

  let offset = 2;
  let hasDimensions = false;
  let hasStartOfScan = false;

  while (offset < bytes.length - 1) {
    if (bytes[offset] !== 0xff) {
      offset += 1;
      continue;
    }

    while (bytes[offset] === 0xff) offset += 1;
    const marker = bytes[offset];
    offset += 1;

    if (marker === 0xd9) break;
    if (marker === 0xda) {
      hasStartOfScan = true;
      break;
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (offset + 1 >= bytes.length) return false;

    const segmentLength = (bytes[offset] << 8) | bytes[offset + 1];
    if (segmentLength < 2 || offset + segmentLength > bytes.length) return false;

    if (jpegStartOfFrameMarkers.has(marker)) {
      if (segmentLength < 7) return false;
      const height = (bytes[offset + 3] << 8) | bytes[offset + 4];
      const width = (bytes[offset + 5] << 8) | bytes[offset + 6];
      hasDimensions = width > 0 && height > 0;
    }

    offset += segmentLength;
  }

  return hasDimensions && hasStartOfScan;
}

function readUint32(bytes: Uint8Array, offset: number) {
  return (
    bytes[offset] * 0x1000000 +
    bytes[offset + 1] * 0x10000 +
    bytes[offset + 2] * 0x100 +
    bytes[offset + 3]
  );
}

function readAscii(bytes: Uint8Array, start: number, end: number) {
  return String.fromCharCode(...bytes.slice(start, end));
}
