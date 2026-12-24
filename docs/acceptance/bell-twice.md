# The Bell That Rang Twice

[Approved design](https://github.com/barnabyg/dungeonOne/issues/701) · [Build](https://github.com/barnabyg/dungeonOne/issues/703) · [Ferry](https://github.com/barnabyg/dungeonOne/issues/698).

## Play first

Use the [single launch command for the ferry](ferry-charter.md) from the repository root in PowerShell 7 with Node 24 and dependencies installed. It builds the browser and prepares a fresh format 30 library with seed 0, a funded Ada and penniless Bea. Earlier libraries and exports cannot load in this build. Keep them separate. Buttons work offline. Set `OPENAI_API_KEY` for narration or typed commands.

Choose Bea, **Guild ferry** and **Help splice the cable**. Follow the landing diagram. A wrong match should let you try again. **Cross free** should start the expedition with no change in purse or XP. Play from there without the notes below. Before committing, predict who gets home and how. On returning to the landing, check whether you can tell if the job is done. A second crossing should be free.

## Spoilers · repeatable branches

Start each route with a fresh fixture or the same surviving character.

1. Either approach reaches Bell Winch. Even without talking to Nell, expect the journal to explain the drift and warning before commitment. The tracker still says **Objectives in progress**. Examine the locker.
2. **Cut.** Take the knife and use it on the release cleat. The public route closes and the passengers are stranded. Answering first cannot save them if you then cut.
3. **Tow.** Take the mallet instead. At Signal Pier use it on the signal plate, examine the striped reel and take the handle. Try reloading. The journal and Kit's answer should remain. Use the handle at the towing post. Kit and six passengers reach safety. The public route closes.
4. **Restore.** After answering and taking the handle, skip the post. At Broken Causeway try the exposed crossing. Even a bad slip opens the way, with a risk of 1–4 damage. At Old Anchorage use the handle on the blue ring. The true signal guides the passengers home and the public route stays open. The return gangway needs no roll.
5. After any of the three decisions expect **Objectives 1 of 1 (False signal stopped)**. The other choices are gone. Report to Bram at Ferry Landing if desired, then choose **Leave**. No ending XP, fare refund or additional fee. The charter survives every outcome, though a fallen character cannot travel.
6. Wreck Hold is optional. The ghoul guards 55 gp and the silver gull, worth 25 gp at town. Settlement credits each find and encounter award only once. Withdrawing before stopping the signal does not complete the job.

## Blind observations and revisions

Fresh agents saw only player-facing text from the runtime, using level 2 Fighter Ada, seed 0, default settings and the journey helper with browser seed conversion. They chose numbered actions one at a time, without narration or the solution. The text adapter showed journal conclusions automatically, repeated the job and omitted the browser's HP panel. These observations cannot establish human recall, difficulty or journal use.

| Trial | Prediction before commitment | Outcome and revision |
| --- | --- | --- |
| Ordinary, 22 actions | Expected to guide the boat home and reopen the channel. Recognised both alternatives. | Restored. Remembered the thank-you stroke. Saw conflicting gangway and post descriptions and appeared to carry the installed cable. Made descriptions consistent on return and made the portable tool a removable winch handle. |
| Job first, 8 actions | Expected permanent silence, seven stranded and a safe cable return. | Cut. Like the ordinary player, wondered how to report back. Replaced the unexplained seal on the cleat with a locking ratchet and added a report topic for each outcome. |
| Cautious, 18 actions | Expected a safe tow at the cost of closing the channel. | Towed, reported seven safe and left. Did not anticipate Nell silencing the buoy. Added this consequence to the post. |
| Two matched readers | Same Tide Steps route at winch and pier with or without earned journal text. The journal reader understood the warning. The other interpreted Kit as following the buoy. | Both recognised the injury risk. Uncertainty remained over restoring the signal and saving Kit. Clarified the plate, Kit's acknowledgement, the cost of cutting after signalling and the anchor description. |
| Fresh reader continuing from the revised pair of screens | Predicted the cut, tow and riskier restoration before acting. | Towed, found Bram and left. A journal sentence could sound current after rescue. Changed the entry to describe the original danger in the past tense. |

These were successive drafts. The final journal tense change has automated coverage of the route, no subsequent blind reading. The owner playthrough remains open.

## Engine checks

The [journey tests](../../tests/bell-twice.test.mjs) cover both approaches and all commitments, early exit, a damaging crossing, defeat, depleted salvage and the clicker. Four weakest-percentile builds, two styles and seeds 0–49 produced 200 cautious cuts, 136 direct cuts and 64 direct defeats. No indiscriminate rescue. The Easy job does not require the hold. The [browser route](../../tests/bell-twice-browser.test.mjs) repairs the ferry, crosses penniless, reloads, restores and checks the saved record. [Charter tests](../../tests/ferry-charter-browser.test.mjs) cover the paid path, cancellation, stale confirmation, retry, abandonment and separate characters.
