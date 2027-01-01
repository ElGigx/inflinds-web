import assert from "node:assert/strict";
import { test } from "node:test";
import { matchCertificates } from "../src/lib/client/certificates.ts";
import { navEntries } from "../src/lib/client/panel.ts";
import { barEntries, createOptions, destinations } from "../src/lib/client/panel-bar.ts";
import { isTrade, leadPart, panelAddress, providerDue, providerLine, scopeParts, tradeMenu } from "../src/lib/client/panel-mode.ts";
import { readParts, tabAllowed } from "../src/lib/client/work-parts.ts";

const part = (key, position) => ({ key, label: key, area: null, position });
const TRADE = ["customers", "quotes", "certificates", "companies", "inventory"];
const academy = () => readParts({ parts: [part("home", 1), part("certificates", 2), part("companies", 3), part("service", 4)] });
const seller = () => readParts({ parts: [part("quotes", 1), part("customers", 2), part("inventory", 3)] });
const ready = { ready: true, ended: false, closed: false };
const owner = { member: false };
const entriesFor = (served, address, member = false) => navEntries({ ...ready, parts: scopeParts(served, { address, member }).parts });

test("the Inflinds portal keeps no trade part in menu, bar or direct link", () => {
  for (const served of [academy(), seller(), readParts({ parts: [], available: TRADE.map((key, at) => part(key, at)) })]) {
    const entries = entriesFor(served, false);
    const everywhere = [...entries, ...destinations(entries, false), ...barEntries(entries, { ended: false, member: false, third: "certificates" })];
    assert.deepEqual(everywhere.filter((entry) => isTrade(entry.key)), []);
    assert.deepEqual(entries.map((entry) => entry.key), ["home", "requests", "payments", "chat"]);
    for (const key of TRADE) assert.equal(tabAllowed(entries, key), false, key);
    assert.equal(scopeParts(served, { address: false, ...owner }).cut, true);
  }
});

test("a member who only holds trade parts gets nothing on the portal", () => {
  const scope = scopeParts(readParts({ parts: [part("certificates", 1)] }), { address: false, member: true });
  assert.deepEqual([scope.parts, scope.cut, scope.mode], [[], true, "portal"]);
});

test("the portal leaves a business without trade parts as it was", () => {
  const served = readParts({ parts: [part("home", 1), part("service", 2)] });
  assert.deepEqual(scopeParts(served, { address: false, ...owner }), { mode: "portal", parts: served, cut: false });
  assert.deepEqual(scopeParts(null, { address: false, ...owner }), { mode: "portal", parts: null, cut: false });
});

test("the client's own address opens trade parts and their direct links", () => {
  const entries = entriesFor(academy(), true);
  assert.equal(scopeParts(academy(), { address: true, ...owner }).mode, "trade");
  assert.equal(tabAllowed(entries, "certificates"), true);
  assert.equal(tabAllowed(entries, "service"), true);
});

test("an owner always reaches Mi servicio on the own panel, a member does not get one", () => {
  assert.equal(entriesFor(seller(), true).some((entry) => entry.key === "service"), true);
  assert.equal(entriesFor(seller(), true, true).some((entry) => entry.key === "service"), false);
});

test("an own address without trade parts keeps today's home", () => {
  const served = readParts({ parts: [part("home", 1), part("service", 2)] });
  assert.deepEqual(scopeParts(served, { address: true, ...owner }), { mode: "base", parts: served, cut: false });
});

test("the main part is the first trade part in the server's order", () => {
  assert.equal(leadPart(entriesFor(academy(), true)), "certificates");
  assert.equal(leadPart(entriesFor(seller(), true)), "quotes");
  assert.equal(leadPart([{ key: "companies" }, { key: "inventory" }]), "inventory");
  assert.equal(leadPart([{ key: "service" }]), null);
});

test("the menu of the own panel keeps trade parts and folds the provider into Mi servicio", () => {
  const rows = destinations(entriesFor(academy(), true), false);
  assert.deepEqual(tradeMenu(rows, true).map((entry) => entry.key), ["certificates", "companies", "service"]);
  assert.deepEqual(tradeMenu(rows, false).map((entry) => entry.key), ["certificates", "companies"]);
});

test("Today names only what is overdue or waits for approval from the provider", () => {
  const rows = [
    { key: "pay-1", late: true },
    { key: "pay-2", late: false },
    { key: "request-4", late: false },
    { key: "wait-3-review", late: false },
    { key: "wait-3-materials", late: false },
  ];
  assert.deepEqual(providerDue(rows), { overdue: 1, approve: 2 });
  assert.equal(providerLine(providerDue(rows)), "1 vencido · 2 por aprobar");
  assert.equal(providerLine(providerDue([])), "");
});

test("certificates are found by access code", () => {
  const rows = [{ id: 1, recipient_name: "Persona", document_number: "5001", achievement_name: "Curso", access_code: "ABC-123", issuer: null }];
  assert.equal(matchCertificates(rows, "abc-123").length, 1);
});

test("without trade permissions nothing of the trade can be created", () => {
  assert.deepEqual(createOptions({ ask: true, started: false, quotes: false, customers: false }).map((row) => row.key), ["request"]);
});

test("the portal only links to an https panel address", () => {
  assert.equal(panelAddress("https://panel.negocio.test/"), "https://panel.negocio.test/");
  for (const value of [null, undefined, "", "panel.negocio.test", "http://panel.negocio.test/", "javascript:alert(1)", "//panel.negocio.test/", 7]) assert.equal(panelAddress(value), null);
});
