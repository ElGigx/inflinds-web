import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const content = join(root, "src", "content", "design-system");
const read = (name) => JSON.parse(readFileSync(join(content, name), "utf8"));

test("every published pattern says its status and only uses known rules", () => {
  const rules = new Set(read("rules.json").rules.map((rule) => rule.id));
  for (const pattern of read("patterns.json").patterns) {
    assert.ok(["live", "building"].includes(pattern.status), pattern.id);
    for (const rule of pattern.rules) assert.ok(rules.has(rule), `${pattern.id} ${rule}`);
  }
});

test("the published content carries no private words or paths", () => {
  for (const name of readdirSync(content)) {
    const text = readFileSync(join(content, name), "utf8");
    assert.doesNotMatch(text, /\bmiguel\b|gigx|inflinds3|c[oó]ndor|\bADR\b|wompi|deepseek|openai/i, name);
  }
});

test("llms.txt links the full text before anything else", () => {
  const route = readFileSync(join(root, "src", "app", "design-system", "llms.txt", "route.ts"), "utf8");
  assert.ok(route.indexOf("llms-full.txt") < route.indexOf("tokens.json"));
});
