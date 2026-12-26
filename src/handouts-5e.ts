import { createHash } from "node:crypto";
import { lstat, readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { crc32, inflateSync } from "node:zlib";
import type { FifthAdventure } from "./adventure-5e.js";
import { exactKeys, fail, text } from "./json-shape.js";

export type Handout = Readonly<{ file: string; label: string }>;

export function readHandout(
  value: unknown,
  discovery: unknown,
  site: string,
): Handout {
  if (discovery === undefined) {
    fail(site + " needs a discovery for its handout.");
  }
  const { file, label } = exactKeys(
    value,
    ["file", "label"],
    site + " handout",
  );
  if (
    typeof file !== "string" ||
    file.length > 52 ||
    !/^[a-z][a-z0-9]*(?:-[a-z0-9]+)*\.png$/u.test(file) ||
    /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])\./u.test(file)
  ) {
    fail(site + " handout file must be a local PNG filename.");
  }
  return { file, label: text(label, site + " handout label", 160) };
}

// Only the validated bytes are served. A later file replacement cannot
// change a running adventure, and no URL is ever translated to a path.
const pictures = new WeakMap<Handout, Buffer>();
const digests = new WeakMap<FifthAdventure, string>();
export const handoutDigest = (adventure: FifthAdventure) =>
  digests.get(adventure) ?? "";
export function handoutPicture(handout: Handout) {
  const bytes = pictures.get(handout);
  return bytes && Buffer.from(bytes);
}

export async function loadHandouts(adventure: FifthAdventure, path: string) {
  const folder = join(dirname(path), adventure.id);
  const files = new Map<string, Buffer>();
  let totalBytes = 0;
  for (const { features } of adventure.rooms) {
    for (const { id, handout } of features) {
      if (!handout) {
        continue;
      }
      const { file } = handout;
      const site = `${adventure.id} feature ${id} handout ${file}`;
      let picture = files.get(file);
      if (!picture) {
        const location = join(folder, file);
        const directory = await lstat(folder).catch(() => undefined);
        if (!directory?.isDirectory()) {
          fail(site + " has a missing or linked module folder.");
        }
        const entry = await lstat(location).catch(() => undefined);
        if (!entry?.isFile()) {
          fail(site + " is missing or is not a regular file.");
        }
        if (entry.nlink !== 1) {
          fail(site + " must not be a hard link.");
        }
        if (entry.size > 12 * 1024 * 1024) {
          fail(site + " exceeds 12 MiB.");
        }
        totalBytes += entry.size;
        if (totalBytes > 72 * 1024 * 1024) {
          fail(site + " exceeds the module total of 72 MiB.");
        }
        picture = await readFile(location).catch(() =>
          fail(site + " could not be read."),
        );
        validatePng(picture, site);
        files.set(file, picture);
      }
      pictures.set(handout, picture);
    }
  }
  if (files.size) {
    const hash = createHash("sha256");
    for (const bytes of files.values()) {
      hash.update(bytes);
    }
    digests.set(adventure, hash.digest("hex"));
  }
}

function readPngChunks(png: Buffer, site: string) {
  if (png.subarray(0, 8).toString("hex") !== "89504e470d0a1a0a") {
    fail(site + " must be a PNG.");
  }
  let offset = 8;
  function chunk(type: string) {
    if (offset + 12 > png.length) {
      fail(site + " is a truncated PNG.");
    }
    const size = png.readUInt32BE(offset);
    const start = offset + 4;
    const end = start + 4 + size;
    if (
      end + 4 > png.length ||
      png.toString("latin1", start, start + 4) !== type
    ) {
      fail(
        site +
          " needs a complete " +
          type +
          " chunk. Export a stripped static PNG.",
      );
    }
    if (crc32(png.subarray(start, end)) !== png.readUInt32BE(end)) {
      fail(site + " has a bad " + type + " checksum.");
    }
    offset = end + 4;
    return png.subarray(start + 4, end);
  }
  const header = chunk("IHDR");
  const data = [chunk("IDAT")];
  while (png.toString("latin1", offset + 4, offset + 8) === "IDAT") {
    data.push(chunk("IDAT"));
  }
  if (chunk("IEND").length !== 0 || offset !== png.length) {
    fail(site + " must end with an empty IEND.");
  }
  return { header, compressed: Buffer.concat(data) };
}

function validateScanlines(
  compressed: Buffer,
  stride: number,
  height: number,
  site: string,
) {
  const length = stride * height;
  let result: { buffer: Buffer; engine: { bytesWritten: number } };
  try {
    // @types/node 24 types only the default result without info.
    result = inflateSync(compressed, {
      maxOutputLength: length,
      info: true,
    }) as unknown as typeof result;
  } catch {
    fail(site + " could not decode the PNG.");
  }
  if (result.engine.bytesWritten !== compressed.length) {
    fail(site + " has trailing compressed data.");
  }
  const pixels = result.buffer;
  if (pixels.length !== length) {
    fail(site + " has incomplete PNG rows.");
  }
  for (let i = 0; i < length; i += stride) {
    if (pixels[i]! > 4) {
      fail(site + " has an invalid PNG filter.");
    }
  }
}

// Stripped, non-interlaced RGB(A) only. In this subset every pixel byte is
// legal. Validate the whole deflate stream and each scanline's filter without
// needing to reconstruct colours or supporting palettes, profiles or animation.
function validatePng(png: Buffer, site: string) {
  const { header, compressed } = readPngChunks(png, site);
  if (
    header.length !== 13 ||
    header[8] !== 8 ||
    (header[9] !== 2 && header[9] !== 6) ||
    header.readUIntBE(10, 3) !== 0
  ) {
    fail(site + " needs an 8-bit, non-interlaced RGB or RGBA PNG.");
  }
  const width = header.readUInt32BE(0);
  const height = header.readUInt32BE(4);
  if (
    width < 256 ||
    height < 256 ||
    width > 4096 ||
    height > 4096 ||
    width * height > 8388608
  ) {
    fail(
      site +
        " needs dimensions of 256 to 4096 pixels per side, at most 8388608 pixels.",
    );
  }
  const stride = 1 + width * (header[9] === 2 ? 3 : 4);
  validateScanlines(compressed, stride, height, site);
}
