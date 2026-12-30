import assert from "node:assert/strict";
import { test } from "node:test";
import { countOpening, dailyRank, fitRow, homeGroups, homeLayout, sixFit, tileSize } from "../src/lib/client/panel-bar.ts";

const app = (key, over = {}) => ({ key, label: key, icon: "file", ...over });
const shape = (groups) => groups.map((group) => [group.key, group.label, group.items.map((item) => item.key)]);
const slots = (rows) => rows.map((slot) => (slot.entry ? slot.entry.key : `[${slot.group.items.map((item) => item.key).join(" ")}]`));
const AREAS = ["sell", "publish", "run", "service"];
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
    ["service", "Mi servicio", ["payments", "requests", "chat"]],
  ]);
  for (const total of [2, 5, 6, 7, 12]) assert.ok(homeLayout(many(total), false, ["k0", "k1"]).length <= 4, String(total));
});

test("the server area wins over the table and unknown parts go to my service", () => {
  assert.deepEqual(shape(homeGroups([app("work", { area: "publish" }), app("requests", { area: null })])), [
    ["publish", "Publicar", ["work"]],
    ["service", "Mi servicio", ["requests"]],
  ]);
});

test("a member with one part gets one loose access", () => {
  assert.deepEqual(slots(homeLayout([app("certificates", { area: "publish" })], false, [])), ["certificates"]);
});

test("a folder adds up what is inside and turns late only when something is overdue", () => {
  const [sell, mine] = homeGroups([app("customers", { count: 4 }), app("quotes", { count: 2 }), app("payments", { count: 1, late: true }), app("requests", { count: 3 }), app("chat")]);
  assert.deepEqual([sell.count, sell.late], [6, false]);
  assert.deepEqual([mine.count, mine.late], [4, true]);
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

test("more than six fill the six places with folders and the most used", () => {
  for (const total of [7, 12]) assert.equal(homeLayout(many(total), true, ["k5", "k2"]).length, 6, String(total));
  assert.deepEqual(slots(homeLayout(many(12), true, ["k5", "k2"])).slice(0, 2), ["k5", "k2"]);
});

test("a fifth group is a place like the others", () => {
  const rows = ["sell", "publish", "run", "assist", "service"].map((area) => app(area, { area }));
  assert.deepEqual(homeGroups(rows).map((group) => group.label), ["Vender", "Publicar", "Operar", "Asistencia", "Mi servicio"]);
  assert.equal(homeLayout(rows, false, []).length, 5);
});

test("five share the width in one line", () => {
  assert.deepEqual(fitRow(5, 359, 68, 56), { scroll: false, column: 68.6, gap: 4 });
  assert.equal(fitRow(4, 288, 62, 62).scroll, false);
  assert.deepEqual([tileSize(4, 320), tileSize(5, 320), tileSize(5, 375), tileSize(5, 430)], [62, 48, 56, 56]);
});

test("when a word does not fit the row scrolls and the next one peeks", () => {
  const fit = fitRow(5, 288, 75, 48);
  assert.equal(fit.scroll, true);
  assert.ok(fit.column >= 75);
  const shown = 288 / (fit.column + fit.gap);
  assert.ok(shown % 1 > 0.4 && shown % 1 < 0.6, String(shown));
});

test("the ranking starts in group order and changes at most once a day", () => {
  const store = memory();
  const keys = ["customers", "quotes", "certificates", "companies"];
  assert.deepEqual(dailyRank(store, "ana", 1, "2026-12-30", keys), keys);
  for (let at = 0; at < 6; at += 1) countOpening(store, "ana", 1, "companies");
  countOpening(store, "ana", 1, "certificates");
  assert.deepEqual(dailyRank(store, "ana", 1, "2026-12-30", keys), keys);
  assert.deepEqual(dailyRank(store, "ana", 1, "2026-12-31", keys), ["companies", "certificates", "customers", "quotes"]);
  assert.deepEqual(dailyRank(store, "ana", 2, "2026-12-31", keys), keys);
});

test("little use keeps the group order", () => {
  const store = memory();
  countOpening(store, "ana", 1, "companies");
  assert.deepEqual(dailyRank(store, "ana", 1, "2026-12-30", ["customers", "quotes", "companies"]), ["customers", "quotes", "companies"]);
});
