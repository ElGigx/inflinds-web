import assert from "node:assert/strict";
import { test } from "node:test";
import { barEntries, createOptions, destinations, menuItems, isPinned, readPrefs, writePrefs, railExtras } from "../src/lib/client/panel-bar.ts";
import { BASE_ENTRIES, ENDED_ENTRIES } from "../src/lib/client/panel.ts";
import { readPlace, writePlace } from "../src/lib/client/place.ts";
import { readPrice, showPrice } from "../src/lib/client/work-parts.ts";

const PARTS = [
  { key: "home", label: "Inicio", icon: "home" },
  { key: "customers", label: "Clientes", icon: "people" },
  { key: "quotes", label: "Cotizaciones", icon: "money" },
  { key: "service", label: "Mi servicio", icon: "work" },
];
const keys = (rows) => rows.map((row) => row.key);
const state = (third, member = false) => ({ ended: false, member, third });

test("every business gets today, home and chat in the bar", () => {
  for (const allowed of [BASE_ENTRIES, PARTS]) assert.deepEqual(keys(barEntries(allowed, state(null))), ["today", "home", "chat"]);
});

test("the third access follows the saved choice only while it is allowed", () => {
  assert.deepEqual(keys(barEntries(PARTS, state("quotes"))), ["today", "home", "quotes"]);
  assert.deepEqual(keys(barEntries(BASE_ENTRIES, state("quotes"))), ["today", "home", "chat"]);
});

test("a member without provider chat gets the first work part", () => {
  const allowed = PARTS.slice(0, 3);
  assert.deepEqual(keys(barEntries(allowed, state("chat", true))), ["today", "home", "customers"]);
  assert.deepEqual(keys(destinations(allowed, true)), ["customers", "quotes"]);
});

test("an ended link keeps its two entries and no parts means no bar", () => {
  assert.equal(barEntries(ENDED_ENTRIES, { ended: true, member: false, third: null }), ENDED_ENTRIES);
  assert.deepEqual(barEntries([], state(null)), []);
});

test("nothing that leaves the bar is lost", () => {
  assert.deepEqual(keys(destinations(PARTS, false)), ["customers", "quotes", "requests", "payments", "chat"]);
  assert.deepEqual(keys(destinations(BASE_ENTRIES, false)), ["requests", "payments", "chat"]);
});

test("services stay out of the drawer until the person adds them", () => {
  const rows = destinations(PARTS, false);
  const services = [{ key: "subscription:1", name: "Sitio web" }];
  const plain = menuItems(rows, "chat", services, { hidden: [], added: [] });
  assert.deepEqual(keys(plain.parts), ["customers", "quotes", "requests", "payments"]);
  assert.deepEqual(plain.services, []);
  const own = menuItems(rows, "chat", services, { hidden: ["quotes"], added: ["subscription:1"] });
  assert.deepEqual(keys(own.parts), ["customers", "requests", "payments"]);
  assert.deepEqual(keys(own.services), ["subscription:1"]);
});

test("the plus menu offers only what the person may create", () => {
  assert.deepEqual(keys(createOptions({ ask: true, started: false, quotes: true, customers: true })), ["request", "quote", "customer"]);
  assert.deepEqual(keys(createOptions({ ask: false, started: false, quotes: false, customers: true })), ["customer"]);
  assert.equal(createOptions({ ask: true, started: true, quotes: false, customers: false })[0].label, "Seguir solicitud");
});

test("preferences are kept per person and business and survive a broken store", () => {
  const map = new Map();
  const store = { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, value) };
  writePrefs(store, "ana@example.test", 1, { third: "quotes", tip: true, hidden: [], added: [] });
  assert.equal(readPrefs(store, "ana@example.test", 1).third, "quotes");
  assert.equal(readPrefs(store, "ana@example.test", 2).third, null);
  assert.equal(readPrefs(store, "leo@example.test", 1).tip, false);
  map.set([...map.keys()][0], "{");
  assert.equal(readPrefs(store, "ana@example.test", 1).third, null);
  const broken = {
    getItem: () => {
      throw new Error("no");
    },
    setItem: () => {
      throw new Error("no");
    },
  };
  writePrefs(broken, "a", 1, readPrefs(broken, "a", 1));
});

test("today has its own address", () => {
  const search = writePlace("", { tab: "today", section: null, request: null, work: null, site: null });
  assert.equal(search, "?tab=today");
  assert.equal(readPlace(search).tab, "today");
});

test("prices show thousands and keep decimals", () => {
  assert.equal(showPrice("1200000"), "1.200.000");
  assert.equal(showPrice("1200.5"), "1.200,5");
  assert.equal(showPrice("1200."), "1.200,");
  assert.equal(showPrice(""), "");
  assert.equal(readPrice("1.200.000"), "1200000");
  assert.equal(readPrice("1.200,5"), "1200.5");
  assert.equal(readPrice("1200.5", true), "1200.5");
  assert.equal(readPrice("1.200", true), "1200");
  assert.equal(readPrice("1.20"), "120");
  assert.equal(readPrice("$ 4a5"), "45");
});

test("the narrow side menu only carries what the person added, without repeating the three accesses", () => {
  const parts = [{ key: "chat" }, { key: "payments" }, { key: "quotes" }];
  assert.deepEqual(railExtras(parts, ["today", "home", "chat"], ["chat", "payments"]).map((part) => part.key), ["payments"]);
  assert.deepEqual(railExtras(parts, ["today"], []), []);
});

test("the side menu starts narrow and remembers the choice", () => {
  const kept = new Map();
  const store = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) };
  assert.equal(readPrefs(store, "ana@example.test", 1).rail, false);
  writePrefs(store, "ana@example.test", 1, { ...readPrefs(store, "ana@example.test", 1), rail: true });
  assert.equal(readPrefs(store, "ana@example.test", 1).rail, true);
});

test("a pin is per list, and not having chosen is different from having chosen", () => {
  const kept = new Map();
  const store = { getItem: (key) => kept.get(key) ?? null, setItem: (key, value) => kept.set(key, value) };
  const fresh = readPrefs(store, "ana@example.test", 1);
  assert.deepEqual(fresh.pins, {});
  assert.equal(isPinned(fresh, "customers"), false);
  assert.equal(isPinned(fresh, "customers", { customers: true }), true);
  writePrefs(store, "ana@example.test", 1, { ...fresh, pins: { customers: false } });
  const chosen = readPrefs(store, "ana@example.test", 1);
  assert.equal(isPinned(chosen, "customers", { customers: true }), false);
  assert.equal(isPinned(chosen, "quotes", { customers: true }), false);
});
