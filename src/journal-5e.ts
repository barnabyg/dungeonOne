import type { FifthSession } from "./session-5e.js";

type Entry = { id: string; conclusion: string; evidence: string[] };

export function journalView({
  adventure,
  state,
  runtime,
}: Pick<FifthSession, "adventure" | "state" | "runtime">): Entry[] {
  // A failed search also marks a feature examined. Use the same earned
  // discoveries as handouts, in either order, before linking two clues.
  const features = adventure.rooms.flatMap((room) => room.features);
  const entries: Entry[] = [];
  for (const target of features) {
    const clue = target.check?.noRollWhen;
    if (
      clue?.type !== "discovered" ||
      !target.discovery ||
      !runtime.discoveryMade(state, target.id) ||
      !runtime.discoveryMade(state, clue.feature)
    ) {
      continue;
    }
    const source = features.find((feature) => feature.id === clue.feature);
    if (source?.discovery && source.id !== target.id) {
      entries.push({
        id: target.id,
        conclusion: `You can use ${clue.name} to examine ${target.name} without a roll.`,
        evidence: [source.discovery, target.discovery],
      });
    }
  }
  return entries;
}
