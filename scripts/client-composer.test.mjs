import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeFound, startsGroup, toolSections } from "../src/lib/client/composer.ts";

const row = (key) => ({ key });
const keys = (rows) => rows.map((entry) => entry.key);

test("matches list the open screen first and keep a place for every other part", () => {
  const here = ["a1", "a2", "a3", "a4", "a5", "a6"].map(row);
  assert.deepEqual(keys(mergeFound(here, [["b1", "b2"].map(row), ["c1"].map(row), []])), ["a1", "a2", "a3", "a4", "b1", "c1"]);
  assert.deepEqual(keys(mergeFound([], [["b1", "b2"].map(row), ["c1"].map(row)])), ["b1", "c1", "b2"]);
  assert.deepEqual(keys(mergeFound(["a1"].map(row), [["a1", "b1"].map(row)])), ["a1", "b1"]);
});

const part = (key, label) => ({ key, label, icon: "file" });
const groups = [
  { label: "Vender", items: [part("customers", "Clientes"), part("quotes", "Cotizaciones")] },
  { label: "Mi servicio", items: [part("payments", "Pagos")] },
];

test("tools put the screen search and the open part first, then the other parts by group", () => {
  const sections = toolSections({ current: "quotes", search: "Buscar cotización", groups, credits: true });
  assert.deepEqual(sections.map((section) => section.title), ["Cotizaciones", "Vender", "Mi servicio"]);
  assert.deepEqual(sections[0].tools.map((tool) => tool.label), ["Buscar en esta pantalla", "Ver borradores", "Ver las que no tienen respuesta"]);
  assert.deepEqual(sections[1].tools.map((tool) => tool.label), ["Ver clientes sin atender"]);
  assert.ok(sections[2].tools.some((tool) => tool.view === "credits"));
});

test("tools never offer credits without permission nor anything the plus already creates", () => {
  const all = toolSections({ current: "home", search: "", groups, credits: false }).flatMap((section) => section.tools);
  assert.ok(!all.some((tool) => tool.view === "credits"));
  assert.ok(!all.some((tool) => /^(Nuev|Crear|Agregar|Adjuntar)/.test(tool.label)));
  assert.ok(!all.some((tool) => tool.kind === "search"));
});

test("a name is shown only where a side starts talking", () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((at) => startsGroup([true, false, false, true, true], at)), [true, true, false, true, false]);
});
