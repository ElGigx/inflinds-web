import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const built = existsSync(join(root, ".next", "server", "app", "design-system", "llms.txt.body"));

test("every design system page has a complete Markdown version", { skip: built ? false : "build the site first" }, () => {
  const run = spawnSync(process.execPath, [join(root, "scripts", "check-ds-markdown.mjs")], { encoding: "utf8" });
  assert.equal(run.status, 0, run.stderr);
});
