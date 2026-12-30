import assert from "node:assert/strict";
import { test } from "node:test";
import { countOpening, dailyPair, homeGroups, homeLayout, sixFit } from "../src/lib/client/panel-bar.ts";

const app = (key, over = {}) => ({ key, label: key, icon: "file", ...over });
const shape = (groups) => groups.map((group) => [group.key, group.label, group.items.map((item) => item.key)]);
const slots = (rows) => rows.map((slot) => (slot.entry ? slot.entry.key : `[${slot.group.items.map((item) => item.key).join(" ")}]`));
const AREAS = ["sell", "publish", "run", "none"];
const many = (total) => Array.from({ length: total }, (_, at) => app(`k${at}`, { area: AREAS[at % 4] }));
const memory = () => {
  const data = new Map();
  return { getItem: (key) => data.get(key) ?? null, setItem: (key, value) => data.set(key, value) };
};

test("a single part keeps its own place and name", () => {
  assert.deepEqual(shape(homeGroups([app("customers", { area: "sell" })])), [["sell", "Vender", ["customers"]]]);
});

test("two parts of the same colour share a folder", () => {
  const rows = [app("certificates", { area: "publish" }), app("companies", { area: "publish" })];
  assert.deepEqual(shape(homeGroups(rows)), [["publish", "Publicar", ["certificates", "companies"]]]);
  assert.deepEqual(slots(homeLayout(rows, false, [])), ["[certificates companies]"]);
});

test("there are never more than four places on a phone and they keep a fixed order", () => {
  const all = ["payments", "companies", "work", "quotes", "requests", "certificates", "customers", "chat"].map((key) => app(key));
  assert.deepEqual(shape(homeGroups(all)), [
    ["sell", "Vender", ["quotes", "customers"]],
    ["publish", "Publicar", ["companies", "certificates"]],
    ["run", "Operar", ["work"]],
    ["none", "Mi servicio", ["payments", "requests", "chat"]],
  ]);
  for (const total of [2, 5, 6, 7, 12]) assert.ok(homeLayout(many(total), false, ["k0", "k1"]).length <= 4, String(total));
});

test("the server area wins over the table and unknown parts go to my service", () => {
  assert.deepEqual(shape(homeGroups([app("work", { area: "publish" }), app("requests", { area: null })])), [
    ["publish", "Publicar", ["work"]],
    ["none", "Mi servicio", ["requests"]],
  ]);
});

test("a member with one part gets one loose access", () => {
  assert.deepEqual(slots(homeLayout([app("certificates", { area: "publish" })], false, [])), ["certificates"]);
});

test("a folder adds up what is inside and turns late only when something is overdue", () => {
  const [sell, none] = homeGroups([app("customers", { count: 4 }), app("quotes", { count: 2 }), app("payments", { count: 1, late: true }), app("requests", { count: 3 }), app("chat")]);
  assert.deepEqual([sell.count, sell.late], [6, false]);
  assert.deepEqual([none.count, none.late], [4, true]);
});

test("six fit only when each gets 88 px", () => {
  assert.equal(sixFit(567), false);
  assert.equal(sixFit(568), true);
});

test("up to six are all loose in group order on a wide block", () => {
  for (const total of [2, 5, 6]) {
    const rows = homeLayout(many(total), true, ["k1", "k0"]);
    assert.equal(rows.length, total);
    assert.ok(rows.every((slot) => slot.entry), String(total));
  }
  assert.deepEqual(slots(homeLayout(many(6), true, [])), ["k0", "k4", "k1", "k5", "k2", "k3"]);
});

test("more than six show the two most used and then the folders", () => {
  assert.deepEqual(slots(homeLayout(many(7), true, ["k5", "k2"])), ["k5", "k2", "[k0 k4]", "k1", "k6", "k3"]);
  assert.deepEqual(slots(homeLayout(many(12), true, ["k5", "k2"])), ["k5", "k2", "[k0 k4 k8]", "[k1 k9]", "[k6 k10]", "[k3 k7 k11]"]);
  assert.ok(homeLayout(many(12), true, []).length <= 6);
});

test("the pair starts with the first two and changes at most once a day", () => {
  const store = memory();
  const keys = ["customers", "quotes", "certificates", "companies"];
  assert.deepEqual(dailyPair(store, "ana", 1, "2026-12-30", keys), ["customers", "quotes"]);
  for (let at = 0; at < 6; at += 1) countOpening(store, "ana", 1, "companies");
  countOpening(store, "ana", 1, "certificates");
  assert.deepEqual(dailyPair(store, "ana", 1, "2026-12-30", keys), ["customers", "quotes"]);
  assert.deepEqual(dailyPair(store, "ana", 1, "2026-12-31", keys), ["companies", "certificates"]);
  assert.deepEqual(dailyPair(store, "ana", 2, "2026-12-31", keys), ["customers", "quotes"]);
});

test("little use keeps the first two", () => {
  const store = memory();
  countOpening(store, "ana", 1, "companies");
  assert.deepEqual(dailyPair(store, "ana", 1, "2026-12-30", ["customers", "quotes", "companies"]), ["customers", "quotes"]);
});
