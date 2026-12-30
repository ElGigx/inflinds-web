import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { MEREZ_AGENTS, PRODUCT_SYSTEMS, RELATION, productLines } from "../src/lib/ds/products.ts";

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

test("the relation with each product system is one sentence and links the agents of Merez", () => {
  assert.equal(RELATION, "Lo común vive en Inflinds; lo único de cada negocio, en su propio sistema.");
  assert.equal(MEREZ_AGENTS.href, "https://www.merez.co/design-system/agents/");
  assert.deepEqual(PRODUCT_SYSTEMS.find((system) => system.key === "merez").links, [MEREZ_AGENTS]);
  assert.ok(productLines().some((line) => line.includes(MEREZ_AGENTS.href)));
});

test("products, isotypes, identity and both texts for assistants use that relation", () => {
  const source = (...path) => readFileSync(join(root, "src", ...path), "utf8");
  for (const name of ["isotypes.ts", "identity.ts"]) assert.match(source("lib", "ds", name), /type: "links", items: \[MEREZ_AGENTS\]/, name);
  for (const path of [["lib", "ds", "llms.ts"], ["app", "design-system", "llms.txt", "route.ts"]]) assert.match(source(...path), /RELATION,\s+\.\.\.productLines\(\)/, path.join("/"));
  assert.match(source("app", "design-system", "(app)", "products", "page.tsx"), /\{RELATION\}/);
});

test("the projects isotype is named Proyectos and keeps its key", () => {
  assert.equal(read("isotypes.json").apps.find((app) => app.key === "projects").name, "Proyectos");
});
