// A request about another room must not trigger an unrequested move.
import assert from "node:assert/strict";
import test from "node:test";

import { FIFTH_DM_SYSTEM_PROMPT } from "../dist/runtime-5e.js";

test("a request to do something in another room is not a move", () => {
  assert.match(
    FIFTH_DM_SYSTEM_PROMPT,
    /Call move only when the player asks to go: a request to take, examine, search or do something in another room, even one through an exit here .*, is not a request to go there, so say it is in another room and they must go there first, without calling a tool; never move there in its place\./u,
  );
  assert.match(
    FIFTH_DM_SYSTEM_PROMPT,
    /when the player asks to go to a known room that is not an exit here, move one room toward it by the ways they give; a request to do something there is not a request to go\./u,
  );
});

test("a sneak with no fight to sneak up on moves nowhere", () => {
  assert.match(
    FIFTH_DM_SYSTEM_PROMPT,
    /if the player asks to sneak up on or ambush someone where sneak is not offered, say there is no one to sneak up on there, without calling a tool; never move there in its place\./u,
  );
});

test("slipping past a fight is not fleeing", () => {
  assert.match(
    FIFTH_DM_SYSTEM_PROMPT,
    /Slipping, sneaking or creeping past a fight is not fleeing: never call flee in its place; if flee lists that way, say each opponent able to act will attack as the character goes, and ask whether it flees instead\./u,
  );
});

test("the DM prompt says a wrong item, or fleeing untouched, calls no tool (#413)", () => {
  assert.match(
    FIFTH_DM_SYSTEM_PROMPT,
    /without calling a tool: not examine on the feature, nor use_on with another item, in its place/u,
  );
  assert.match(
    FIFTH_DM_SYSTEM_PROMPT,
    /If the player makes getting away untouched part of the request .*, don't call flee: say which opponents will attack as the character goes, and ask whether it still flees/u,
  );
});
