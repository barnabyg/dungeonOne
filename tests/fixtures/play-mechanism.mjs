// The manual fixture walkthrough and the browser tests share the same server.
import { startFifthBrowserServer } from "../../dist/browser-5e-server.js";
import { loadFifthAdventure } from "../../dist/adventure-5e.js";

export async function startMechanism(file, libraryPath, seed, dmModel) {
  return startFifthBrowserServer({
    adventures: [await loadFifthAdventure(file)],
    libraryPath,
    seed,
    dmModel,
    qualifies: () => true,
  });
}

if (import.meta.main) {
  const [file, libraryPath, seed] = process.argv.slice(2);
  const server = await startMechanism(file, libraryPath, Number(seed));
  process.stdout.write(`Open ${server.url}\nLibrary: ${libraryPath}\n`);
  process.once("SIGINT", () => server.close());
}
