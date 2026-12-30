import assert from "node:assert/strict";
import { test } from "node:test";
import { brandTheme, contrast } from "../src/lib/client/brand.ts";
import { INFLINDS_THEME } from "../src/lib/client/brand-inflinds.ts";
import { attemptKey, levelView, movementAmount, movementBody, movementProblem } from "../src/lib/client/inventory.ts";
import { readPlace, writePlace } from "../src/lib/client/place.ts";
import { readParts } from "../src/lib/client/work-parts.ts";
import { areaOf, destinations } from "../src/lib/client/panel-bar.ts";

test("stock reads as unknown, out, low or plain", () => {
  assert.deepEqual(levelView({ stock: null, low: false }), { text: "Sin contar", tone: "unknown" });
  assert.deepEqual(levelView({ stock: 0, low: true }), { text: "Agotado", tone: "out" });
  assert.deepEqual(levelView({ stock: 2, low: true }), { text: "2 · queda poco", tone: "low" });
  assert.deepEqual(levelView({ stock: 1200, low: false }), { text: "1.200", tone: "ok" });
});

test("a movement body matches what the server validates", () => {
  assert.deepEqual(movementBody("in", "5", ""), { body: { type: "in", quantity: 5 } });
  assert.deepEqual(movementBody("out", " 4 ", "x"), { body: { type: "out", quantity: 4 } });
  assert.deepEqual(movementBody("adjust", "0", " Conteo "), { body: { type: "adjust", stock: 0, reason: "Conteo" } });
  assert.ok(movementBody("out", "", "").error);
  assert.ok(movementBody("out", "0", "").error);
  assert.ok(movementBody("in", "1.5", "").error);
  assert.ok(movementBody("adjust", "3", "  ").error);
  assert.ok(movementBody("adjust", "", "Conteo").error);
});

test("the same request keeps its key until it changes or succeeds", () => {
  let made = 0;
  const next = () => `key-${(made += 1)}`;
  const first = attemptKey(null, "a", next);
  assert.equal(attemptKey(first, "a", next).key, first.key);
  assert.notEqual(attemptKey(first, "b", next).key, first.key);
  assert.notEqual(attemptKey(null, "a", next).key, first.key);
});

test("movements show their sign and server refusals are said plainly", () => {
  assert.equal(movementAmount({ type: "in", quantity: 5 }), "+5");
  assert.equal(movementAmount({ type: "out", quantity: -4 }), "−4");
  assert.equal(movementAmount({ type: "adjust", quantity: 2 }), "+2");
  assert.equal(movementProblem(422, "No hay tantas unidades.", {}), "No hay tantas unidades.");
  assert.equal(movementProblem(422, "", { errors: { reason: ["Cuenta por qué corriges la cantidad."] } }), "Cuenta por qué corriges la cantidad.");
});

test("inventory is a part of the run group that a member can reach", () => {
  const parts = readParts({ parts: [{ key: "inventory", label: "Inventario", area: "run", position: 1 }] });
  assert.equal(parts.length, 1);
  const entry = { key: "inventory", label: "Inventario", icon: "box", area: "run" };
  assert.equal(areaOf(entry), "run");
  assert.deepEqual(destinations([entry], true), [entry]);
  assert.equal(readPlace("?tab=inventory&i=9").item, 9);
  assert.equal(writePlace("", { tab: "inventory", section: null, request: null, work: null, item: 9, site: null }), "?tab=inventory&i=9");
});

test("side blocks sit on a raised surface that is never darker than a light page", () => {
  const lightness = (color) => contrast(color, "#000000");
  for (const paper of ["#f7f1e8", "#ffffff"]) {
    const theme = brandTheme({ colors: { paper } });
    const block = theme.vars["--cp-block"];
    assert.ok(lightness(block) >= lightness(theme.vars["--cp-bg"]) * 0.9, `${paper} ${block}`);
    assert.notEqual(block, theme.vars["--cp-bg"]);
    assert.notEqual(theme.vars["--cp-pick"], block);
  }
  const dark = brandTheme({ colors: { paper: "#101418", ink: "#eef0f4" } });
  assert.notEqual(dark.vars["--cp-block"], dark.vars["--cp-bg"]);
  assert.ok(INFLINDS_THEME.vars["--cp-block"]);
  assert.ok(INFLINDS_THEME.vars["--cp-pick"]);
});
