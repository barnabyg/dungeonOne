import assert from "node:assert/strict";
import { FifthSession } from "../../dist/session-5e.js";
import { TEST_FIGHTER } from "../../dist/test-fighter-5e.js";
import { FifthTraceRun } from "../../dist/trace-5e.js";

export function expedition(
  adventure,
  seed,
  { allowDefeat = false, sheet = TEST_FIGHTER } = {},
) {
  const session = FifthSession.begin(seed, adventure, sheet);
  const run = new FifthTraceRun(session);
  const actions = () =>
    session.runtime
      .projectActions(session.state)
      .filter((view) => view.available);
  function click(action) {
    const { result } = run.click(action);
    assert.equal(result.rejection, undefined, result.rejection?.reason);
    if (!allowDefeat) {
      assert.notEqual(result.state.status, "defeat");
    }
  }
  function move(...rooms) {
    for (const destinationId of rooms) {
      click({ type: "move", destinationId });
    }
  }
  function fight(destinationId, { attackOnReaction = false } = {}) {
    move(destinationId);
    for (let turn = 0; turn < 40; turn++) {
      const available = actions();
      const next =
        available.find(
          (view) =>
            attackOnReaction &&
            view.action === "react" &&
            view.target.id === "attack",
        ) ??
        available.find((view) => view.action === "attack") ??
        available.find((view) => view.action === "end-turn");
      if (!next) {
        return;
      }
      click(session.runtime.actionOf(next));
    }
    assert.fail("Fight did not finish in " + destinationId);
  }
  function operate(name) {
    const choice = actions().find(
      (view) => view.action === "operate" && view.target.name === name,
    );
    assert.ok(choice, name);
    click(session.runtime.actionOf(choice));
  }
  function recover(targetId, itemId) {
    click({ type: "examine", targetId });
    click({ type: "take", itemId });
  }
  const blocked = (destinationId) =>
    assert.ok(run.click({ type: "move", destinationId }).result.rejection);
  return { run, click, move, fight, operate, recover, blocked, actions };
}
