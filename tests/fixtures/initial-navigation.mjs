import { mkdir, mkdtemp, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

// The test server uses fixed paths. Never retain credentials, query strings,
// fragments, inline data, arbitrary console messages or page text.
function locationOf(value) {
  const url = URL.parse(value);
  return url && ["http:", "https:"].includes(url.protocol)
    ? url.origin + url.pathname
    : (url?.protocol ?? "unknown");
}

async function pageState(page) {
  // A failed navigation may have left the renderer unresponsive.
  let timer;
  try {
    return await Promise.race([
      page.evaluate(() => ({
        readyState: document.readyState,
        creationVisible: !!document
          .querySelector("#open-creation")
          ?.getClientRects().length,
        libraryVisible: !!document.querySelector("#library")?.getClientRects()
          .length,
        alertVisible: !!document.querySelector("[role=alert]")?.getClientRects()
          .length,
      })),
      new Promise((resolveState) => {
        timer = setTimeout(() => resolveState("unresponsive"), 2000);
      }),
    ]);
  } catch {
    return "unavailable";
  } finally {
    clearTimeout(timer);
  }
}

export async function navigate(
  page,
  url,
  { root = resolve(".verify-artifacts"), report },
) {
  const outstanding = new Set();
  const failed = [];
  const consoleErrors = [];
  const pageErrors = [];
  const listeners = {
    request: (request) => outstanding.add(request),
    requestfinished: (request) => outstanding.delete(request),
    requestfailed: (request) => {
      outstanding.delete(request);
      const reason = request.failure()?.errorText;
      failed.push({
        url: locationOf(request.url()),
        reason: /^net::ERR_[A-Z_]+$/u.test(reason) ? reason : "failed",
      });
    },
    response: (response) => {
      if (response.status() >= 400) {
        failed.push({
          url: locationOf(response.url()),
          status: response.status(),
        });
      }
    },
    console: (message) => {
      if (message.type() === "error") {
        const { url, lineNumber, columnNumber } = message.location();
        consoleErrors.push({ url: locationOf(url), lineNumber, columnNumber });
      }
    },
    pageerror: (error) => {
      pageErrors.push(
        /^(Type|Syntax|Range|Reference|URI|Eval)Error$/u.test(error.name)
          ? error.name
          : "Error",
      );
    },
  };
  for (const [event, listener] of Object.entries(listeners)) {
    page.on(event, listener);
  }
  try {
    await page.goto(url);
  } catch (failure) {
    try {
      const evidence = {
        target: locationOf(url),
        url: locationOf(page.url()),
        outstanding: Array.from(outstanding, (request) =>
          locationOf(request.url()),
        ),
        failed,
        consoleErrors,
        pageErrors,
        state: await pageState(page),
      };
      await mkdir(root, { recursive: true });
      const file = join(
        await mkdtemp(join(root, "navigation-")),
        "navigation.json",
      );
      await writeFile(file, JSON.stringify(evidence, null, 2));
      report(file);
    } catch {
      process.stderr.write(
        "Could not retain initial navigation diagnostics.\n",
      );
    }
    throw failure;
  } finally {
    for (const [event, listener] of Object.entries(listeners)) {
      page.off(event, listener);
    }
  }
}
