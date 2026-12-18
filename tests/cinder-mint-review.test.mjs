import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import test from "node:test";

test("Cinder Mint review distinguishes witness access from what breaking the seal buys", () => {
  const review = JSON.parse(
    execFileSync(process.execPath, ["scripts/cinder-mint-review.mjs"], {
      encoding: "utf8",
      timeout: 60000,
    }),
  );
  const fact = (id) =>
    review.evidence.find(({ source }) => source.endsWith("#" + id));
  assert.match(fact("sample-lock-to-records-landing").detail, /witness-ready/u);
  assert.match(fact("store-guards").detail, /bond-broken/u);
  assert.match(fact("wax-press").detail, /certified-order/u);
  assert.deepEqual(
    review.evidence
      .filter(({ kind }) => kind === "reward")
      .map(({ amount, unit }) => [amount, unit]),
    [
      [250, "gp"],
      [65, "gp"],
    ],
  );
});
test("Cinder Mint review preserves testimony before settlement and both escapes", () => {
  const review = JSON.parse(
    execFileSync(process.execPath, ["scripts/cinder-mint-review.mjs"], {
      encoding: "utf8",
      timeout: 60000,
    }),
  );
  const fact = (id) =>
    review.evidence.find(({ source }) => source.endsWith("#" + id));
  assert.match(fact("six-voices").detail, /Five hands.*case-settled/u);
  assert.match(fact("enter-proof").detail, /failure.*six-cleared/u);
  assert.match(fact("empty-return").detail, /wanted notices/u);
  assert.match(fact("names-restored").detail, /reads all six names/u);
});
