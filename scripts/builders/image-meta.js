import * as fs from "node:fs";
import path from "node:path";

const ASSETS_SOURCE_DIR = path.join("src", "assets");

const MIME_BY_EXTENSION = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".svg": "image/svg+xml"
};

/**
 * Maps an image reference used in page JSON or config ("assets/...", "/assets/...",
 * "src/assets/...") to its source file. Returns null for remote or unknown paths.
 */
export function resolveImageSourcePath(href) {
  if (!href) return null;
  const value = String(href).trim().replace(/\\/g, "/");
  if (!value || /^[a-z]+:\/\//i.test(value) || value.includes("..")) return null;

  const withoutLeadingSlash = value.replace(/^\/+/, "");
  let relative = null;
  if (withoutLeadingSlash.startsWith("src/assets/")) {
    relative = withoutLeadingSlash.slice("src/assets/".length);
  } else if (withoutLeadingSlash.startsWith("assets/")) {
    relative = withoutLeadingSlash.slice("assets/".length);
  }
  if (!relative) return null;

  const filePath = path.join(ASSETS_SOURCE_DIR, relative);
  return fs.existsSync(filePath) ? filePath : null;
}

function readPngSize(buffer) {
  if (buffer.length < 24 || buffer.toString("ascii", 12, 16) !== "IHDR") return null;
  return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
}

function readGifSize(buffer) {
  if (buffer.length < 10) return null;
  return { width: buffer.readUInt16LE(6), height: buffer.readUInt16LE(8) };
}

function readJpegSize(buffer) {
  let offset = 2;
  while (offset + 9 < buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buffer[offset + 1];
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    const length = buffer.readUInt16BE(offset + 2);
    const isStartOfFrame = marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker);
    if (isStartOfFrame) {
      return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
    }
    offset += 2 + length;
  }
  return null;
}

function readWebpSize(buffer) {
  if (buffer.length < 30 || buffer.toString("ascii", 8, 12) !== "WEBP") return null;
  const chunk = buffer.toString("ascii", 12, 16);
  if (chunk === "VP8X") {
    return {
      width: 1 + buffer.readUIntLE(24, 3),
      height: 1 + buffer.readUIntLE(27, 3)
    };
  }
  if (chunk === "VP8L") {
    const bits = buffer.readUInt32LE(21);
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
  }
  if (chunk === "VP8 ") {
    return {
      width: buffer.readUInt16LE(26) & 0x3fff,
      height: buffer.readUInt16LE(28) & 0x3fff
    };
  }
  return null;
}

/**
 * Reads the MIME type and pixel size of a local image used for social previews.
 * Returns null when the file cannot be found; width and height are null when the
 * format is not a raster format (for example SVG).
 */
export function readImageMeta(href) {
  const filePath = resolveImageSourcePath(href);
  if (!filePath) return null;

  const extension = path.extname(filePath).toLowerCase();
  const mime = MIME_BY_EXTENSION[extension] || null;
  const meta = { filePath, mime, width: null, height: null, bytes: fs.statSync(filePath).size };

  try {
    const buffer = fs.readFileSync(filePath);
    let size = null;
    if (buffer[0] === 0x89 && buffer[1] === 0x50) size = readPngSize(buffer);
    else if (buffer[0] === 0xff && buffer[1] === 0xd8) size = readJpegSize(buffer);
    else if (buffer.toString("ascii", 0, 3) === "GIF") size = readGifSize(buffer);
    else if (buffer.toString("ascii", 0, 4) === "RIFF") size = readWebpSize(buffer);
    if (size && size.width > 0 && size.height > 0) {
      meta.width = size.width;
      meta.height = size.height;
    }
  } catch {
    // Unreadable image: keep the MIME type only.
  }
  return meta;
}
