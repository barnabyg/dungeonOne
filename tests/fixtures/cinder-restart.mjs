import { copyFile, mkdir, mkdtemp, readdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";

function locationOf(value) {
  const url = new URL(value);
  const route = /^#(adventure|character)-[a-f0-9]{32}$/u.test(url.hash)
    ? url.hash
    : "";
  return url.origin === "null"
    ? url.protocol
    : url.origin + url.pathname + route;
}

function redact(text) {
  return text
    .replace(/https?:\/\/[^\s]+/gu, (url) =>
      URL.canParse(url) ? locationOf(url) : "[URL]",
    )
    .replace(/(?:bearer\s+|sk-)[\w.-]+/giu, "[redacted]");
}

// Only the test library and its session JSON are game state. Copy raw bytes
// so a truncated save is still available, even if the page has crashed.
async function copyGameState(directory, artifact) {
  const missing = [];
  const copy = async (file) => {
    try {
      await copyFile(join(directory, file), join(artifact, file));
    } catch (error) {
      missing.push([file, error.code]);
    }
  };
  await copy("characters.json");
  const sessions = "characters-adventures";
  try {
    await mkdir(join(artifact, sessions));
    for (const file of await readdir(join(directory, sessions), {
      withFileTypes: true,
    })) {
      if (file.isFile() && file.name.endsWith(".json")) {
        await copy(join(sessions, file.name));
      }
    }
  } catch (error) {
    missing.push([sessions, error.code]);
  }
  return missing;
}

async function capture(page, directory, artifact, errors) {
  const missing = await copyGameState(directory, artifact);
  const rendered = await page
    .locator(":is(#library, [role=alert], #room-title):visible")
    .evaluateAll((nodes) => nodes.map((node) => [node.id, node.innerText]))
    .catch(() => [["error", "Page unavailable"]]);
  const report = {
    url: locationOf(page.url()),
    rendered: Object.fromEntries(
      rendered.map(([id, text]) => [id, redact(text)]),
    ),
    errors,
    missing,
  };
  await writeFile(
    join(artifact, "restart.json"),
    JSON.stringify(report, null, 2),
  );
}

export async function withRestartDiagnostics(
  { page, directory, root = resolve(".verify-artifacts"), report },
  restart,
) {
  const errors = [];
  const listeners = {
    pageerror: (error) => errors.push(redact(error.message)),
    console: (message) => {
      if (message.type() === "error") {
        errors.push(redact(message.text()));
      }
    },
    requestfailed: (request) =>
      errors.push(
        `${locationOf(request.url())} ${request.failure()?.errorText}`,
      ),
    response: (response) => {
      if (response.status() >= 400) {
        errors.push(`${locationOf(response.url())} ${response.status()}`);
      }
    },
  };
  for (const [event, listener] of Object.entries(listeners)) {
    page.on(event, listener);
  }
  try {
    await restart();
  } catch (failure) {
    try {
      await mkdir(root, { recursive: true });
      const artifact = await mkdtemp(join(root, "cinder-mint-"));
      report(artifact);
      await capture(page, directory, artifact, errors);
    } catch (error) {
      process.stderr.write(
        `Could not finish restart diagnostics: ${error.code ?? error.name}\n`,
      );
    }
    throw failure;
  } finally {
    for (const [event, listener] of Object.entries(listeners)) {
      page.off(event, listener);
    }
  }
}
