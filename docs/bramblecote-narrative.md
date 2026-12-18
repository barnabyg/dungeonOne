# The Bramblecote Cider House — The Real Thief

**Approved direction through Stage 4.** This is a design record for
[#658](https://github.com/barnabyg/dungeonOne/issues/658). The existing
adventure at `8efa215` is the baseline. The [approved Stage 5 design](https://github.com/barnabyg/dungeonOne/issues/661)
and [Stage 6 build and playtest](https://github.com/barnabyg/dungeonOne/issues/663)
record the implementation and play evidence.

## What should a player be able to tell a friend?

> I went to recover a family's possessions and found the man offering to buy
> their business had arranged the raid. He tried to buy my silence, so I
> showed the goblins how he had cheated them.

That is one possible story. Recovering the family's possessions and getting
out alive must still be a satisfying answer to the job Ressa offers.

## How much story fits?

The existing 17 rooms include alternate approaches, fights and places to
recover. A direct journey skips much of that space. Keep one mystery,
four principal characters and three consequential decisions. Reduce eight
revelations to four and five successful or partial endings to four.

- Put the family's financial trouble and Vey's offer in the opening. Someone
  who skips every optional question still needs to know what is at stake.
- Combine the organised theft and transport clues into one lead. Connect the
  merchant's identity to his purchases, then his prior instructions to his
  motive. Keep these two conclusions distinct. Buying stolen goods alone
  cannot establish who commissioned the raid.
- Keep one optional deduction about missing barrels. Drop the creditor
  subplot, business partner, militia and planned betrayal. Being cheated
  already gives the goblins a reason to turn on Vey.

## Cast and pressure

Ressa Pell wants her injured son safe and her livelihood back. She knows
Corran offered to buy the business and initially trusts him. Snagtooth wants
his followers to admire his commercial genius. He knows who commissioned
the raid and will defend the arrangement until shown the fraud. Wick keeps
the tally and fears correcting his chief. He can help if treated well.
Corran Vey needs the pressing lost and the means of production intact. He
will offer a settlement to protect his reputation. Without intervention,
Ressa faces a forced sale to the man who engineered her loss.

## Clue web

These are proposed sources. Each row needs independent ways to learn the
same truth across the yard and vaults. Check access and presentation at
Stage 5. Evidence in three papers behind one lock shares one failure.

| ID | Revelation | Sources and their use |
| --- | --- | --- |
| R1 | The raid is organised | Transport fittings and sorted shipments are visible signs. Instructions to spare machinery and Snagtooth's boast about customers explain them. |
| R2 | Corran buys the stolen cider | Ressa names him and his offer. Match his seal on the offer and shipping receipt, read the consignee on a shipment, or hear Wick or the carter identify the buyer. |
| R3 | Corran ordered the raid to force a sale | Compare the sealed advance instructions and order to preserve equipment with Ressa's rejected offer. Snagtooth can describe the commission. Corran's correspondence ties the loss to the sale. Provide a route to proof even if both goblins die. |
| R4 | Corran cheats the goblins | Wick suspects a short count. His tally and the dispatch record agree on twelve deliveries. The receipt acknowledges seven. Present the discrepancy to Snagtooth without requiring mental arithmetic. |

Keep R1 and evidence of human involvement on ordinary routes. R2 and R3
reward following the lead. R4 can be missed without losing the independent
case against Corran. Let spoken and physical evidence carry the mystery
even when optional papers go unread.

**Feature roles.** Tag the cart, protected equipment, offer and shipment
marks as clues. The advance instructions, correspondence, tally, receipt
and dispatch record are clues and levers when used as evidence. The
settlement is a reward and a risk. Submitting evidence is a lever. The
heirloom and family savings are rewards. Preserve the spare key, rope and
alternative ways in. Check every retained feature against the full inventory
at detailed design.

## Decisions and consequences

1. **Fight, avoid or negotiate.** Preserve access through the spare key.
   Give the chief a reason to cooperate that can be reached without relying
   on random surrender. A dead witness costs testimony, never the only proof.
2. **Sign or refuse.** Corran pays for a statement blaming the goblins alone.
   Make the effect on the case clear before signing. Refusal gives up a
   genuine reward. Silence must be a deliberate commitment.
3. **Leave with the goods or pursue the case.** Establish the risk of losing
   the business before the player can make an informed departure. Accept
   independent proof and preserve a distinct outcome for cooperation.

| Outcome | What the ending should recognise |
| --- | --- |
| A few things saved | Family property recovered without establishing the conspiracy. Defeating Corran alone can change the account of events within this ending. |
| A sound investment | The player accepts the settlement. Vey acquires the business. |
| The real thief | The player establishes the case independently and saves the business. |
| The honest businessman | The goblins help expose the fraud and face restitution. Preserve the joke about Snagtooth's first legitimate business venture. |

Keep defeat and empty departure separate. Loose change alone must never
produce a claim that the family's property was recovered.

## Route checks for Stage 5

| Try this with the same first-time character | Check before commitment |
| --- | --- |
| Take the spare key and leave promptly | Show the stakes and a reason to suspect organised trade before departure. Do not require the alliance or reveal the answer in the job. |
| Approach through the old well, skipping the chief | Give this approach its own early transport cue. Check the shared cask route still establishes a human buyer without dialogue. |
| Fight first and trigger the alarm | Trace what evidence survives lost witnesses and Corran's movement. Retain a way to establish R3. |
| Compare deliveries before confronting the chief | Make the evidence usable in time to avoid the fight. Trace the change in the later confrontation and ending. |
| Take every action or leave with only minor loot | Confirm indiscriminate play misses the best result. Treat an early withdrawal separately from fulfilling the job. |

Record available, encountered, presented and understood separately. These
are design predictions. Use [blind play](rules/balance-harness.md#blind-play)
only when requested, keeping this answer key out of the agent's context.
See [the portable coverage requirements](https://github.com/barnabyg/adventure-quality-review/issues/19).
At Stage 5 check that actual actions can record the bargains, that rival
endings exclude each other and that neither presentation nor button order
gives away the deduction.

## Journal playtest

From the DungeonOne checkout in PowerShell 7 with Node 24 and npm installed,
use a fresh library. The buttons work offline. Set `OPENAI_API_KEY` for AI
narration and typed requests.

```powershell
npm.cmd ci && npm.cmd run build && npm.cmd run browser -- --seed 138 --characters ./.scratch/journal-666/characters.json
```

1. Create Ada with the default Fighter choices. Start Bramblecote. Expect
   **Objectives in progress** with no list or total and no journal yet. Go through Kitchen to Press House. Look beside **What
   happened** for the first conclusion. Defeat Nib.
2. Go to Cellar Stair, examine Chalk Tally and enter Cask Gallery. The
   buyer is known. The commission remains unproven. Examine Spigot Rack.
   The journal explains the missing five payments. Take the press seal.
   Expect a single line reading **Objectives 1 of 3 (Pell press seal)**.
   The other two treasures stay unnamed in the tracker.
3. Go to Bottling Room and examine Farmhand's Cot. The reason for the
   raid appears. Reload and open Journal. Four conclusions remain, with
   evidence and no repeat announcement.
4. Return to Cask Gallery. Signing the false bond closes the case even
   without taking payment. The journal still holds the evidence. Leave
   via River Door and start a fresh adventure to check it starts empty.

### Blind reading check (#666)

Two independent agents saw the same synthetic route above, taking the
orders before returning. Each received the job, current room and feature
text, carried item names and, only at the end, ending text. One also
received journal conclusions and evidence. Each reported before seeing
the next screen. Neither received earlier turns or the author's solution.

| Checkpoint | Without journal | With journal |
| --- | --- | --- |
| Gallery after seal, before cot | Saw five blanks, unsure who lost money | Identified Snagtooth's five unpaid barrels and withheld judgement on the organiser |
| Back in gallery before signing | Knew signing closed the case, could only suspect underpayment and had no motive | Explained the commission, cheap sale and shortfall, and knew signing closed the case |
| After leaving, signed | Understood Ressa sold for half price, uncertain who bought it | Connected the sale to Vey's plan, uncertain whether the bribe was collected |

This checks recoverability with limited recall on one path. It cannot show
how often people notice the announcement or choose to open the journal.
