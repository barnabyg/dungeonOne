// The full career is shared by every module selection. In CI it runs once
// alongside the other checks, independently of the gate's module shares.
import assert from "node:assert/strict";
import test from "node:test";
import {
  inDefaultCareer,
  loadBuiltInFifthAdventures,
} from "../dist/adventure-5e.js";
import { earlierModules, GATE_CLASSES } from "../dist/balance-5e.js";
import { renderCareerResult, simulateCareer } from "../dist/career-5e.js";

const shipped = await loadBuiltInFifthAdventures();

test("a new character's career through the shipped modules reaches the required level in every class (#290, #310, #348, #404, #412)", (t) => {
  const career = shipped.filter(inDefaultCareer);
  assert.deepEqual(
    career.map(({ id }) => id),
    ["goblin-kings-gold", "iron-maw", "drowned-cathedral", "giants-banquet"],
  );
  for (const module of shipped) {
    assert.ok(
      earlierModules(module, shipped).every(inDefaultCareer),
      module.id,
    );
  }
  for (const finale of ["last-furnace", "starless-menagerie"]) {
    assert.deepEqual(
      earlierModules(
        shipped.find(({ id }) => id === finale),
        shipped,
      ).map(({ id }) => id),
      career.map(({ id }) => id),
    );
  }
  assert.deepEqual(
    earlierModules(
      shipped.find(({ id }) => id === "smugglers-lantern"),
      shipped,
    ),
    [],
  );
  for (const classId of GATE_CLASSES) {
    const report = simulateCareer(career, { classId });
    assert.equal(report.classId, classId);
    assert.equal(report.requiredLevel, 5);
    let arrivals = 200;
    for (const [index, step] of report.modules.entries()) {
      assert.equal(step.played, arrivals, renderCareerResult(report));
      assert.deepEqual(
        step.levels,
        { min: index + 1, max: index + 1 },
        step.adventureId,
      );
      arrivals = step.survived;
    }
    assert.equal(report.reaching, arrivals);
    t.diagnostic(
      classId +
        ": " +
        report.modules.map((step) => step.survived).join(" / ") +
        " of 200 reached levels 2 / 3 / 4 / 5",
    );
    assert.equal(report.ok, true, renderCareerResult(report));
  }
});
