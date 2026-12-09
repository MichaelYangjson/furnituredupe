import { furnitureLensMaxImageBytes } from './furniture-search';

const maxSide = 4096;

function validDimensions(width: number, height: number) {
  return width > 0 && width <= maxSide && height > 0 && height <= maxSide;
}

function validPng(view: DataView) {
  if (
    view.byteLength < 58 ||
    view.getUint32(0) !== 0x89504e47 ||
    view.getUint32(4) !== 0x0d0a1a0a ||
    view.getUint32(8) !== 13 ||
    view.getUint32(12) !== 0x49484452 ||
    !validDimensions(view.getUint32(16), view.getUint32(20))
  )
    return false;
  let hasData = false;
  for (let offset = 8; offset + 12 <= view.byteLength;) {
    const size = view.getUint32(offset);
    const end = offset + 12 + size;
    if (end > view.byteLength) return false;
    let crc = -1;
    for (let index = offset + 4; index < end - 4; index++) {
      crc ^= view.getUint8(index);
      for (let bit = 0; bit < 8; bit++) {
        crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
      }
    }
    if (~crc >>> 0 !== view.getUint32(end - 4)) return false;
    const type = view.getUint32(offset + 4);
    if (type === 0x49444154 && size > 0) hasData = true;
    if (type === 0x49454e44)
      return hasData && size === 0 && end === view.byteLength;
    offset = end;
  }
  return false;
}

function validJpeg(view: DataView) {
  if (
    view.byteLength < 24 ||
    view.getUint16(0) !== 0xffd8 ||
    view.getUint16(view.byteLength - 2) !== 0xffd9
  )
    return false;
  let hasFrame = false;
  for (let offset = 2; offset + 4 < view.byteLength;) {
    if (view.getUint8(offset++) !== 0xff) return false;
    while (offset < view.byteLength && view.getUint8(offset) === 0xff) offset++;
    if (offset + 3 >= view.byteLength) return false;
    const marker = view.getUint8(offset++);
    const size = view.getUint16(offset);
    if (size < 2 || offset + size > view.byteLength - 2) return false;
    if (
      marker >= 0xc0 &&
      marker <= 0xcf &&
      ![0xc4, 0xc8, 0xcc].includes(marker)
    ) {
      if (
        size < 8 ||
        !validDimensions(view.getUint16(offset + 5), view.getUint16(offset + 3))
      )
        return false;
      hasFrame = true;
    }
    if (marker === 0xda)
      return hasFrame && size >= 6 && offset + size < view.byteLength - 2;
    offset += size;
  }
  return false;
}

function validWebp(view: DataView) {
  if (
    view.byteLength < 26 ||
    view.getUint32(0) !== 0x52494646 ||
    view.getUint32(4, true) + 8 !== view.byteLength ||
    view.getUint32(8) !== 0x57454250
  )
    return false;
  let hasImage = false;
  let offset = 12;
  while (offset + 8 <= view.byteLength) {
    const type = view.getUint32(offset);
    const size = view.getUint32(offset + 4, true);
    const start = offset + 8;
    const end = start + size + (size % 2);
    if (end > view.byteLength) return false;
    if (type === 0x56503820 && size > 10) {
      if (
        view.getUint8(start + 3) !== 0x9d ||
        view.getUint16(start + 4) !== 0x012a ||
        !validDimensions(
          view.getUint16(start + 6, true) & 0x3fff,
          view.getUint16(start + 8, true) & 0x3fff
        )
      )
        return false;
      hasImage = true;
    }
    if (type === 0x5650384c && size > 5) {
      const bits = view.getUint32(start + 1, true);
      if (
        view.getUint8(start) !== 0x2f ||
        !validDimensions((bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1)
      )
        return false;
      hasImage = true;
    }
    offset = end;
  }
  return hasImage && offset === view.byteLength;
}

export function isFurniturePhoto(image: string) {
  const input =
    /^data:image\/(jpeg|png|webp);base64,([a-zA-Z0-9+/]+={0,2})$/.exec(image);
  if (!input || input[2].length > Math.ceil(furnitureLensMaxImageBytes / 3) * 4)
    return false;
  try {
    const bytes = Uint8Array.from(atob(input[2]), (char) => char.charCodeAt(0));
    if (bytes.length > furnitureLensMaxImageBytes) return false;
    const view = new DataView(bytes.buffer);
    return { jpeg: validJpeg, png: validPng, webp: validWebp }[
      input[1] as 'jpeg' | 'png' | 'webp'
    ](view);
  } catch {
    return false;
  }
}
