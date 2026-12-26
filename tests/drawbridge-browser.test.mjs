import assert from "node:assert/strict";
import test from "node:test";
import { launch } from "./fixtures/session-layout.mjs";
import { playMechanism } from "./fixtures/mechanism-journey.mjs";
import { clickAction, settled } from "./fixtures/browser-journey.mjs";

for (const typed of [false, true]) {
  test(
    "call the watch once, recover and cross using " +
      (typed ? "typed requests" : "keyboard and buttons"),
    { timeout: 120000 },
    async (t) => {
      const { page, requests, button, press, restart, room, log } =
        await playMechanism(t, await launch(), "drawbridge", { typed });
      await clickAction(page, "move", "chasm");
      assert.match(
        await room(),
        /loose clapper.*calls the footbridge watch.*Left lever up.*Middle lever up.*Right lever up/s,
      );
      await clickAction(page, "examine", "winch");
      assert.match(await log(), /level leaves and a bound bell/);
      await settled(page, () => button("Try the winch").click());
      assert.match(await log(), /raised leaf strains/);
      await press("Lower middle lever");
      assert.match(await log(), /Middle lever down.*hangs loose/);
      if (typed) {
        assert.doesNotMatch(
          JSON.stringify(requests[0]),
          /"solution"|bridge-down|watch-called|Both leaves seat/iu,
        );
      }
      await clickAction(page, "move", "rope");
      await clickAction(page, "move", "chasm");
      await restart();
      assert.match(
        await room(),
        /calls the footbridge watch.*Middle lever down/s,
      );
      await press("Try the winch");
      assert.match(await log(), /strikes the drum.*Footsteps answer/s);
      await restart();
      assert.match(await room(), /watch has answered.*Middle lever down/s);
      await press("Try the winch");
      assert.match(await log(), /strikes the drum/);
      assert.doesNotMatch(await log(), /Footsteps answer/);
      await press("Lower left lever");
      assert.match(
        await log(),
        /Left lever down.*left leaf dips.*Middle lever down.*Right lever up/,
      );
      await press("Raise middle lever");
      assert.match(await log(), /Middle lever up.*binds the clapper/);
      await press("Lower right lever");
      assert.match(await log(), /Right lever down.*right leaf dips/);
      await press("Try the winch");
      await clickAction(page, "move", "gate");
      await clickAction(page, "move", "chasm");
      await restart();
      assert.match(await room(), /drawbridge locks level/);
      assert.equal(await button("Try the winch").count(), 0);
      await clickAction(page, "move", "gate");
    },
  );
}
