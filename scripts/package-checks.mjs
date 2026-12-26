import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

function run(args, capture = false) {
  const command = process.env.npm_execpath ? process.execPath : "npm";
  const commandArgs = process.env.npm_execpath
    ? [process.env.npm_execpath, ...args]
    : args;
  const result = spawnSync(command, commandArgs, {
    cwd: process.cwd(),
    encoding: "utf8",
    env: {
      ...process.env,
      npm_config_cache: path.join(
        process.cwd(),
        ".verify-artifacts",
        "npm-cache",
      ),
    },
    stdio: capture ? "pipe" : "inherit",
  });
  if (result.error) {
    throw result.error;
  }
  if (result.status !== 0) {
    if (capture) {
      process.stdout.write(result.stdout);
      process.stderr.write(result.stderr);
    }
    process.exit(result.status ?? 1);
  }
  return result.stdout;
}

rmSync("dist", { force: true, recursive: true });
run(["run", "build"]);

const packageManifest = JSON.parse(readFileSync("package.json", "utf8"));
const lockfile = JSON.parse(readFileSync("package-lock.json", "utf8"));
const openAiRange = packageManifest.dependencies?.openai;
const lockedOpenAiVersion = lockfile.packages?.["node_modules/openai"]?.version;
if (
  typeof openAiRange !== "string" ||
  !/^\d+\.\d+\.\d+$/u.test(openAiRange) ||
  openAiRange !== lockedOpenAiVersion
) {
  throw new Error(
    "Package validation failed: openai must be an exact dependency matching the lockfile.",
  );
}

const packOutput = run(["pack", "--dry-run", "--json"], true);
const [manifest] = JSON.parse(packOutput);
const packagedFiles = new Set(manifest.files.map((entry) => entry.path));

// 5e adventure modules, the bestiary they name and the gate's recorded
// verdicts on them: the browser loads them at startup.
const gold = "goblin-kings-gold";
const handouts = {
  [gold]: [
    "carved-procession",
    "drawbridge-winch",
    "hollow-plinth",
    "knights-effigy",
    "royal-seal",
    "stained-bowls",
  ],
  "iron-maw": ["filed-shackle", "jaw-casting", "slit-sketch", "tooth-mounting"],
  "drowned-cathedral": [
    "chandelier",
    "dedication",
    "section",
    "slate",
    "sluice-plate",
  ],
  "giants-banquet": ["collar", "frieze", "scales", "setting", "weights"],
  "last-furnace": [
    "crucible",
    "dedication",
    "parapet",
    "plate",
    "section",
    "stamp",
  ],
  "smugglers-lantern": ["ruby", "sample", "study", "tracks"],
  "golden-eel": ["bank", "case", "stamp"],
  "starless-menagerie": ["cast", "coat", "plan", "plate", "setting"],
};
const expected = Object.keys(handouts);
const pictures = expected.flatMap((id) =>
  handouts[id].map((name) => "adventures/5e/" + id + "/" + name + ".png"),
);
const content = new Set([
  "adventures/5e/bestiary.json",
  "adventures/5e/gate-verdicts.json",
  ...expected.map((id) => "adventures/5e/" + id + ".json"),
  ...pictures,
]);
assert.deepEqual(
  new Set([...packagedFiles].filter((file) => file.startsWith("adventures/"))),
  content,
  "Expected the release roster, its handouts, bestiary and gate verdicts.",
);
const { loadBuiltInFifthAdventures } = await import("../dist/adventure-5e.js");
const adventures = await loadBuiltInFifthAdventures();
assert.deepEqual(
  adventures.map(({ id }) => id),
  expected,
);
const references = adventures.flatMap(({ id, rooms }) =>
  rooms.flatMap(({ features }) =>
    features.flatMap(({ handout }) =>
      handout ? ["adventures/5e/" + id + "/" + handout.file] : [],
    ),
  ),
);
assert.deepEqual(references.sort(), pictures.sort());
const { SOUNDS, soundUrl } = await import("../dist/sounds-5e.js");
const { MARKET_ART, treasureArt } = await import("../dist/market-art-5e.js");
for (const adventure of adventures) {
  for (const item of adventure.rooms.flatMap((room) => room.items)) {
    if (item.kind === "treasure") {
      const find = adventure.id + "/" + item.id;
      assert.deepEqual(
        treasureArt(find),
        ["/market/" + item.id + ".webp"],
        find,
      );
    }
  }
}

for (const required of [
  "dist/cli-5e.js",
  "dist/browser-cli.js",
  "dist/browser-launch.js",
  "dist/openai-dm-model.js",
  "dist/browser-5e-server.js",
  // The browser serves its sounds from the installed package (#480).
  ...Object.values(SOUNDS).map(({ file }) => `sounds/${file}`),
  "market/README.md",
  ...MARKET_ART.map((url) => url.slice(1)),
  "package.json",
  "README.md",
]) {
  if (!packagedFiles.has(required)) {
    throw new Error(`Package validation failed: ${required} is missing`);
  }
}

const temporary = mkdtempSync(path.join(tmpdir(), "dungeon one package "));
try {
  const [packed] = JSON.parse(
    run(["pack", "--json", "--pack-destination", temporary], true),
  );
  const archive = path.join(temporary, packed.filename);
  const extracted = path.join(temporary, "extracted package");
  const caller = path.join(temporary, "caller with spaces");
  mkdirSync(extracted);
  mkdirSync(caller);
  // Windows' own tar: Git's GNU tar, often first on the PATH, reads the C: of
  // an absolute path as a remote host.
  const tar =
    process.platform === "win32"
      ? path.join(
          process.env.SystemRoot ?? "C:\\Windows",
          "System32",
          "tar.exe",
        )
      : "tar";
  const unpack = spawnSync(tar, ["-xzf", archive, "-C", extracted], {
    encoding: "utf8",
  });
  if (unpack.status !== 0) {
    throw new Error(`Package extraction failed: ${unpack.stderr}`);
  }
  const installed = path.join(extracted, "package");
  mkdirSync(path.join(installed, "node_modules"));
  cpSync(
    "node_modules/openai",
    path.join(installed, "node_modules", "openai"),
    {
      recursive: true,
    },
  );
  // Startup validates all pictures. Check them against the source files
  // and earn a picture through the same API a player uses.
  for (const file of content) {
    assert.ok(
      readFileSync(path.join(installed, file)).equals(readFileSync(file)),
      file + " differs from source",
    );
  }
  const installedModule = (name) =>
    import(pathToFileURL(path.join(installed, "dist", name + ".js")).href);
  const { startFifthBrowserServer } =
    await installedModule("browser-5e-server");
  const { libraryAt } = await installedModule("test-fighter-5e");
  const libraryPath = path.join(caller, "characters.json");
  writeFileSync(libraryPath, JSON.stringify(libraryAt(1)));
  const fifthServer = await startFifthBrowserServer({ libraryPath, seed: 42 });
  try {
    for (const url of MARKET_ART) {
      const file = url.slice(1);
      const served = await fetch(fifthServer.url + url);
      assert.equal(served.status, 200, file);
      assert.equal(served.headers.get("content-type"), "image/webp");
      assert.ok(
        Buffer.from(await served.arrayBuffer()).equals(readFileSync(file)),
        file,
      );
    }
    for (const file of [
      "unknown.webp",
      "royal-seal.png",
      "..%2Fpackage.json",
    ]) {
      assert.equal(
        (await fetch(fifthServer.url + "/market/" + file)).status,
        404,
      );
    }
    for (const sound of Object.values(SOUNDS)) {
      const served = await fetch(fifthServer.url + soundUrl(sound));
      assert.equal(served.status, 200, soundUrl(sound));
    }
    await checkGold(fifthServer.url);
  } finally {
    await fifthServer.close();
  }
  // The CLI test adapter plays and replays a built-in module from the
  // installed package, run from another directory.
  const cli = path.join(installed, "dist", "cli-5e.js");
  const runExtracted = (args, input = "") => {
    const result = spawnSync(process.execPath, [cli, ...args], {
      cwd: caller,
      encoding: "utf8",
      input,
      env: { ...process.env, OPENAI_API_KEY: "" },
    });
    if (result.status !== 0) {
      throw new Error(`Extracted package run failed: ${result.stderr}`);
    }
    return result.stdout;
  };
  const trace = path.join(caller, "gold trace.json");
  runExtracted(["--seed", "0", "--trace", trace], "1\nquit\n");
  const recorded = JSON.parse(readFileSync(trace, "utf8"));
  assert.equal(recorded.kind, "dungeon-one-5e-trace");
  assert.equal(recorded.adventure.id, gold);
  runExtracted(["--replay", trace]);
} finally {
  rmSync(temporary, { recursive: true, force: true });
}

process.stdout.write(
  `Clean build and package validation passed (${manifest.entryCount} files, ${manifest.size} bytes).\n`,
);

async function checkGold(url) {
  const library = await (await fetch(url + "/api/5e/library")).json();
  assert.deepEqual(
    library.adventures.map(({ id }) => id),
    [
      "goblin-kings-gold",
      "smugglers-lantern",
      "golden-eel",
      "iron-maw",
      "drowned-cathedral",
      "giants-banquet",
      "last-furnace",
      "starless-menagerie",
    ],
  );
  assert.deepEqual(library.ferry, {
    island: "golden-eel",
    price: 7500,
    level: 2,
  });
  const market = await fetch(url + "/api/5e/characters/market", {
    method: "POST",
    headers: { "Content-Type": "application/json", Origin: url },
    body: JSON.stringify({
      characterId: library.characters[0].sheet.id,
      revision: library.revision,
    }),
  });
  assert.equal(market.status, 200);
  const { offers } = await market.json();
  const stock = offers.filter(({ id }) => id.startsWith("buy:"));
  assert.ok(stock.length, "The packaged market has no stock.");
  for (const { id, art } of stock) {
    const contents = id.slice(4).split("+");
    assert.deepEqual(
      art,
      contents.map((key) => "/market/" + key + ".webp"),
      "Expected an illustration for each part of " + id,
    );
  }
  let cookie;
  async function play(endpoint, body) {
    const response = await fetch(url + "/api/5e/" + endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: url },
      body: JSON.stringify(body),
    });
    const { session, error } = await response.json();
    assert.equal(response.status, 200, error);
    cookie = response.headers.get("set-cookie").split(";")[0];
    return session;
  }
  let session = await play("adventures/start", {
    revision: library.revision,
    characterId: library.characters[0].sheet.id,
    adventureId: gold,
  });
  assert.equal(session.room.id, "mine-entrance");
  for (const [action, name] of [
    ["move", "sorting-shed"],
    ["examine", "sorting-table"],
    ["examine", "inspection-latch"],
    ["move", "loading-bay"],
    ["operate", "Add a basket"],
    ["operate", "Add a basket"],
    ["operate", "Try the brake"],
    ["move", "landing"],
    ["examine", "draught-cloth"],
    ["examine", "flue-catch"],
    ["move", "warrens-crossing"],
    ["move", "chasm"],
    ["examine", "winch"],
  ]) {
    const target =
      action === "operate"
        ? session.actions.find(
            (entry) => entry.action === action && entry.target.name === name,
          )?.target.id
        : name;
    assert.ok(target, name);
    session = await play("session/explore", {
      sessionId: session.id,
      sequence: session.sequence,
      action,
      target,
    });
  }
  const handout = session.handouts.find(({ id }) => id === "winch");
  assert.ok(handout, "The winch should show its illustration");
  const image = await fetch(url + handout.url, { headers: { Cookie: cookie } });
  assert.equal(image.status, 200);
  assert.equal(image.headers.get("content-type"), "image/png");
  assert.ok(
    Buffer.from(await image.arrayBuffer()).equals(
      readFileSync("adventures/5e/goblin-kings-gold/drawbridge-winch.png"),
    ),
  );
}
