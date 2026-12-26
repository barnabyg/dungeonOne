import assert from "node:assert/strict";
import {
  link,
  mkdtemp,
  mkdir,
  readFile,
  rm,
  writeFile,
} from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { crc32, deflateSync } from "node:zlib";
import test from "node:test";
import { adventureDigest, loadFifthAdventure } from "../dist/adventure-5e.js";
import { handoutPicture } from "../dist/handouts-5e.js";

const fixture = "tests/fixtures/plaque-hall.json";
async function moduleCopy(t) {
  const directory = await mkdtemp(join(tmpdir(), "handout-validation-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  await mkdir(join(directory, "plaque-hall"));
  const path = join(directory, "plaque-hall.json");
  const image = join(directory, "plaque-hall", "watch.png");
  const module = JSON.parse(await readFile(fixture, "utf8"));
  const save = () => writeFile(path, JSON.stringify(module));
  await save();
  return { image, module, path, save };
}

function chunk(name, data) {
  const chunk = Buffer.alloc(12 + data.length);
  chunk.writeUInt32BE(data.length);
  chunk.write(name, 4);
  data.copy(chunk, 8);
  chunk.writeUInt32BE(crc32(chunk.subarray(4, -4)), chunk.length - 4);
  return chunk;
}

function png({ width = 256, filter = 0, compressed, colour = 2 } = {}) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width);
  header.writeUInt32BE(256, 4);
  header[8] = 8;
  header[9] = colour;
  const rows = Buffer.alloc(256 * (1 + 256 * 3));
  rows[0] = filter;
  return Buffer.concat([
    Buffer.from("89504e470d0a1a0a", "hex"),
    chunk("IHDR", header),
    chunk("IDAT", compressed ?? deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

test("the module loader identifies the feature and refuses missing, corrupt, unsupported and oversized handouts", async (t) => {
  const { image, path } = await moduleCopy(t);
  await assert.rejects(
    loadFifthAdventure(path),
    /plaque-hall\.json.*feature plaque.*watch\.png.*missing/iu,
  );
  const badCrc = png();
  badCrc[badCrc.length - 1] ^= 1;
  for (const [bytes, reason] of [
    [Buffer.from("<svg/>"), "PNG"],
    [png({ width: 4097 }), "dimensions"],
    [png({ width: 255 }), "dimensions"],
    [png({ colour: 3 }), "RGB"],
    [png({ filter: 5 }), "filter"],
    [png({ compressed: Buffer.from("invalid") }), "decode"],
    [
      png({
        compressed: Buffer.concat([
          deflateSync(Buffer.alloc(256 * 769)),
          Buffer.from("extra"),
        ]),
      }),
      "trailing compressed data",
    ],
    [badCrc, "checksum"],
    [Buffer.concat([png(), Buffer.from("extra")]), "IEND"],
    [Buffer.alloc(12 * 1024 * 1024 + 1), "12 MiB"],
  ]) {
    await writeFile(image, bytes);
    await assert.rejects(
      loadFifthAdventure(path),
      new RegExp(
        "plaque-hall\\.json.*feature plaque.*watch\\.png.*" + reason,
        "iu",
      ),
    );
  }
});

test("the module loader refuses a hard link to a picture outside the module folder", async (t) => {
  const { path, image } = await moduleCopy(t);
  const external = path + ".png";
  await writeFile(external, png());
  await link(external, image);
  await assert.rejects(
    loadFifthAdventure(path),
    /plaque-hall\.json.*feature plaque.*watch\.png.*link/iu,
  );
});

test("a caller cannot change the validated picture for later readers", async () => {
  const { rooms } = await loadFifthAdventure(fixture);
  const { handout } = rooms[0].features.find(({ id }) => id === "plaque");
  handoutPicture(handout)[0] = 0;
  assert.equal(handoutPicture(handout)[0], 0x89);
});

test("handout references must be module-local files and have both a short label and a discovery", async (t) => {
  const { module, path, save } = await moduleCopy(t);
  const plaque = module.rooms[0].features[1];
  for (const [change, reason] of [
    ...[
      "https://example.org/a.png",
      "../../watch.png",
      "/watch.png",
      "a\\b.png",
      "watch.svg",
      "a--b.png",
      "con.png",
    ].map((file) => [{ file }, "filename"]),
    [{ label: " " }, "label"],
    [{ label: "x".repeat(161) }, "label"],
    [{ label: undefined }, "label"],
    [{ discovery: undefined }, "discovery"],
    [{ discovery: "" }, "discovery"],
  ]) {
    module.rooms[0].features[1] =
      "discovery" in change
        ? { ...plaque, ...change }
        : { ...plaque, handout: { ...plaque.handout, ...change } };
    await save();
    await assert.rejects(
      loadFifthAdventure(path),
      new RegExp("plaque-hall\\.json.*feature plaque.*" + reason, "iu"),
    );
  }
});

test("new art at the same path changes the continuation digest, and the previous module version is refused by name", async (t) => {
  const { module, path, image, save } = await moduleCopy(t);
  await writeFile(image, png());
  const first = await loadFifthAdventure(path);
  await writeFile(image, png({ filter: 1 }));
  assert.notEqual(
    adventureDigest(first),
    adventureDigest(await loadFifthAdventure(path)),
  );
  module.formatVersion = 53;
  await save();
  await assert.rejects(
    loadFifthAdventure(path),
    /plaque-hall\.json.*version 53.*move it aside/iu,
  );
});
