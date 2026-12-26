import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const folder = new URL("../src/composer/", import.meta.url);
const origin = JSON.parse(readFileSync(new URL("origin.json", folder), "utf8"));

test("the composer copy records where it comes from", () => {
  assert.match(origin.commit, /^[0-9a-f]{40}$/);
  assert.equal(origin.path, "packages/sdk/src/composer");
});

test("the composer copy was not edited by hand", () => {
  const names = readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name !== "origin.json")
    .map((entry) => relative(fileURLToPath(folder), join(entry.parentPath, entry.name)).replaceAll("\\", "/"))
    .sort();
  assert.deepEqual(names, Object.keys(origin.files).sort(), "files were added or removed; run scripts/sync-composer.mjs");
  for (const name of names) {
    const body = readFileSync(new URL(name, folder), "utf8").replace(/\r\n/g, "\n");
    assert.equal(createHash("sha256").update(body).digest("hex"), origin.files[name], name);
  }
});
