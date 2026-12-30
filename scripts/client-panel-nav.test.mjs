import assert from "node:assert/strict";
import { test } from "node:test";
import { attention, BASE_ENTRIES, inScope, navEntries, partnerText, searchPanel, serviceLook } from "../src/lib/client/panel.ts";
import { brandTheme } from "../src/lib/client/brand.ts";
import { INFLINDS_THEME } from "../src/lib/client/brand-inflinds.ts";

test("the main menu comes from a list and holds two to four entries", () => {
  assert.deepEqual(navEntries({ ready: true, ended: false, closed: false }).map((entry) => entry.label), ["Inicio", "Solicitudes", "Pagos", "Chat"]);
  assert.equal(navEntries({ ready: true, ended: false, closed: false }), BASE_ENTRIES);
  assert.deepEqual(navEntries({ ready: true, ended: true, closed: false }).map((entry) => entry.key), ["payments", "requests"]);
  assert.deepEqual(navEntries({ ready: false, ended: false, closed: false }), []);
  assert.deepEqual(navEntries({ ready: true, ended: false, closed: true }), []);
});

test("the area comes from the kind or area sent, never from the name", () => {
  assert.deepEqual(serviceLook({ kind: "site" }), { area: "publish", icon: "globe" });
  assert.deepEqual(serviceLook({ kind: "domain" }), { area: "publish", icon: "globe" });
  assert.deepEqual(serviceLook({ kind: "mail" }), { area: "sell", icon: "mail" });
  assert.deepEqual(serviceLook({ kind: "maintenance" }), { area: "run", icon: "shield" });
  assert.equal(serviceLook({ area: "sell" }).area, "sell");
  for (const service of [{}, { name: "Sitio web", key: "subscription:1" }, { kind: "toString" }]) assert.deepEqual(serviceLook(service), { area: "none", icon: "service" });
});

test("a client brand does not change the area colours", () => {
  const theirs = brandTheme({ colors: { brand: "#d8b602", ink: "#1a1815", paper: "#faf7f2" } }).vars;
  for (const key of Object.keys(INFLINDS_THEME.vars).filter((name) => name.startsWith("--cp-area-"))) assert.equal(theirs[key], INFLINDS_THEME.vars[key], key);
  assert.equal(theirs["--cp-area-publish-bg"], "#dee5fa");
  assert.equal(theirs["--cp-area-sell-ink"], "#b8036f");
  assert.equal(theirs["--cp-area-run-bg"], "#e6d6f3");
});

test("the bell holds only what waits on the person", () => {
  assert.deepEqual(attention(null, [], []), []);
  const overview = { services: [], payment: null, pending: [{ key: "a", concept: "Por vencer", amount_cop: 1, due_on: null }, { key: "b", concept: "Vencido", amount_cop: 2, due_on: null, overdue: true }, { key: "c", concept: "En revisión", amount_cop: 3, due_on: null, overdue: true, review: { declared_at: null, reference: null } }] };
  const rows = [{ id: 1, title: "Cotizada", status: "quoted", quoted_price_cop: 10 }, { id: 2, title: "Recibida", status: "requested", quoted_price_cop: null }];
  const found = attention(overview, rows, []);
  assert.deepEqual(found.map((item) => [item.title, item.late]), [["Vencido", true], ["Cotizada", false], ["Por vencer", false]]);
});

test("request views keep unknown states open", () => {
  for (const status of ["requested", "quoted", "accepted", "new_state"]) assert.equal(inScope({ status }, "open"), true, status);
  for (const status of ["done", "rejected", "cancelled"]) assert.equal(inScope({ status }, "done"), true, status);
});

test("search ignores accents and the shared record names the partner", () => {
  const data = { services: [], pending: [], starts: [], requests: [{ id: 4, title: "Corregir el menú" }] };
  assert.equal(searchPanel("menu", data)[0].key, "request-4");
  assert.deepEqual(searchPanel("  ", data), []);
  assert.equal(partnerText("Tu proveedor lo ve. Entra desde la página de tu proveedor.", "Inflinds"), "Inflinds lo ve. Entra desde la página de Inflinds.");
  assert.equal(partnerText("Tu proveedor lo ve.", "tu proveedor"), "Tu proveedor lo ve.");
});
