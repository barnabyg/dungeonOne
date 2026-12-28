// Disposable characters for docs/acceptance/town-market.md. Print only the
// new library path so PowerShell can pass it to the ordinary launcher.
import { mkdir, mkdtemp, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { loadFifthAdventure } from "../dist/adventure-5e.js";
import { playProfileAdventure } from "../dist/preparation-5e.js";
import { marketCaster } from "../tests/fixtures/town-market.mjs";
import { firstFighter } from "../tests/fixtures/session-layout.mjs";

async function fixture(name) {
  const path = "tests/fixtures/libraries/" + name + ".json";
  return JSON.parse(await readFile(path, "utf8"));
}

const gold = await loadFifthAdventure("adventures/5e/goblin-kings-gold.json");
const { settled } = playProfileAdventure(gold, firstFighter(0), 0, "B");
const finn = { ...settled, name: "Finn", id: "f".repeat(32) };
const data = await fixture("level-5-ada");
const gem = finn.treasure.find(({ id }) => id === gold.id + "/turquoise");
Object.assign(data.characters[0].sheet, {
  purse: 10000,
  finds: [gem.id],
  treasure: [gem],
});
data.characters.unshift({ sheet: finn, revision: 1 });

async function add(name, gp, changes = {}) {
  const [entry] = (await fixture("level-3-" + name)).characters;
  Object.assign(entry.sheet, { purse: gp * 100 }, changes);
  data.characters.push(entry);
  return entry.sheet;
}

await add("vex", 45);
await add("mira", 150, { hp: 1 });
const ivy = await add("mira", 75, {
  id: "d".repeat(32),
  name: "Ivy",
  divineOrder: "thaumaturge",
});
ivy.spells.cantrips.push("thaumaturgy");
await add("vela", 500);
await add("mira", 600, { id: "1".repeat(32), name: "Rhea", hp: 1 });
async function veteran(fixtureName, name, id, level, gp) {
  const [entry] = (await fixture("level-3-" + fixtureName)).characters;
  entry.sheet = marketCaster(
    { ...entry.sheet, id: id.repeat(32), name },
    level,
    gp,
  );
  data.characters.push(entry);
}

await veteran("mira", "Tess", "2", 4, 600);
await veteran("vela", "Ori", "3", 4, 450);
await veteran("mira", "Oren", "4", 5, 1700);
await veteran("vela", "Wren", "5", 5, 550);
data.creationsStarted = data.characters.length;

await mkdir(".scratch", { recursive: true });
const path = join(
  await mkdtemp(join(".scratch", "market-")),
  "characters.json",
);
await writeFile(path, JSON.stringify(data), { flag: "wx" });
console.log(path);
