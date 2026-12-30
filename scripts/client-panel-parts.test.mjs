import assert from "node:assert/strict";
import { test } from "node:test";
import { BASE_ENTRIES, navEntries } from "../src/lib/client/panel.ts";
import { readPlace, writePlace } from "../src/lib/client/place.ts";
import { activeKey, dayOf, lineItems, lineProblem, readParts, refusalText, statusView, sumOf, tabAllowed, whatsappLink } from "../src/lib/client/work-parts.ts";

const part = (key, label, position) => ({ key, label, area: null, position });
const fusion = [part("quotes", "Cotizaciones", 3), part("home", "Inicio", 1), part("customers", "Clientes", 2), part("service", "Mi servicio", 4)];
const ready = { ready: true, ended: false, closed: false };

test("the menu follows the parts sent by the server, in their order", () => {
  assert.deepEqual(navEntries({ ...ready, parts: readParts({ parts: fusion }) }).map((entry) => entry.label), ["Inicio", "Clientes", "Cotizaciones", "Mi servicio"]);
});

test("without parts, or with the base parts, the menu stays as today", () => {
  assert.equal(readParts(undefined), null);
  assert.equal(navEntries({ ...ready, parts: null }), BASE_ENTRIES);
  const base = [part("home", "Inicio", 1), part("requests", "Solicitudes", 2), part("payments", "Pagos", 3), part("chat", "Chat", 4)];
  assert.equal(navEntries({ ...ready, parts: readParts({ parts: base }) }), BASE_ENTRIES);
});

test("parts this panel does not build are left out", () => {
  const parts = readParts({ parts: [part("calendar", "Agenda", 1), part("quotes", "Cotizaciones", 2)] });
  assert.deepEqual(navEntries({ ...ready, parts }).map((entry) => entry.key), ["quotes"]);
});

test("Mi servicio holds payments, requests and chat; other parts stay closed", () => {
  const entries = navEntries({ ...ready, parts: readParts({ parts: fusion }) });
  for (const tab of ["payments", "requests", "chat", "work"]) {
    assert.equal(tabAllowed(entries, tab), true, tab);
    assert.equal(activeKey(entries, tab), "service", tab);
  }
  const member = navEntries({ ...ready, parts: readParts({ parts: [part("quotes", "Cotizaciones", 1)] }) });
  for (const tab of ["home", "payments", "requests", "chat", "service", "customers", "work"]) assert.equal(tabAllowed(member, tab), false, tab);
  assert.equal(tabAllowed(BASE_ENTRIES, "customers"), false);
  assert.equal(tabAllowed(BASE_ENTRIES, "work"), true);
});

test("sections and records of the work parts have their own address", () => {
  const home = { tab: "home", section: null, request: null, work: null, site: null };
  for (const place of [{ ...home, tab: "service" }, { ...home, tab: "customers" }, { ...home, tab: "customers", item: 7 }, { ...home, tab: "quotes", item: "new", site: 2 }]) assert.deepEqual(readPlace(writePlace("", place)), place);
  assert.deepEqual(readPlace("?tab=quotes&i=abc"), { ...home, tab: "quotes" });
});

test("a WhatsApp link needs a number that can be read without guessing", () => {
  assert.equal(whatsappLink("300 000 0000"), "https://wa.me/573000000000");
  assert.equal(whatsappLink("+57 (300) 000-0000"), "https://wa.me/573000000000");
  assert.equal(whatsappLink("57 300 000 0000"), "https://wa.me/573000000000");
  assert.equal(whatsappLink("604 000 0000"), null);
  assert.equal(whatsappLink(null), null);
});

test("the price is only sent when the person changed it", () => {
  assert.deepEqual(lineItems([{ product_id: 4, name: "A", price: 1000, quantity: "2", unit: "1000" }]), [{ product_id: 4, quantity: 2 }]);
  assert.deepEqual(lineItems([{ product_id: 4, name: "A", price: 1000, quantity: "1", unit: "900" }]), [{ product_id: 4, quantity: 1, unit_price: 900 }]);
});

test("a saved line keeps its price, description and tax", () => {
  assert.deepEqual(lineItems([{ product_id: 4, name: "A", price: 900, quantity: "1", unit: "900", saved: { description: "A medida", vat_rate: 19, lead_item_id: null } }]), [{ product_id: 4, quantity: 1, unit_price: 900, description: "A medida", vat_rate: 19 }]);
});

test("an empty price or quantity stops the save instead of sending zero", () => {
  const line = { product_id: 4, name: "A", price: 900, quantity: "1", unit: "900", saved: { description: "A", vat_rate: 19, lead_item_id: null } };
  assert.equal(lineProblem([line]), null);
  assert.equal(lineProblem([{ ...line, unit: "" }]), "Escribe el precio.");
  assert.equal(lineProblem([{ ...line, quantity: "0" }]), "Revisa las cantidades.");
  assert.equal(lineProblem([]), "Agrega al menos un producto o servicio.");
});

test("the expiry day is the one printed on the document, also at night in Colombia", () => {
  const before = process.env.TZ;
  process.env.TZ = "America/Bogota";
  const quote = { status: "sent", expires_at: "2026-12-30T00:00:00.000000Z" };
  assert.equal(dayOf(quote.expires_at), "2026-12-30");
  assert.equal(statusView(quote, new Date("2026-12-31T01:00:00Z")).late, false);
  assert.equal(statusView(quote, new Date("2026-12-31T13:00:00Z")).late, true);
  process.env.TZ = before;
});

test("a total is shown only when every record of the view is loaded", () => {
  assert.equal(sumOf([{ total: "1000.50" }, { total: 2000 }], 2), 3000.5);
  assert.equal(sumOf([{ total: 2000 }], 12), null);
});

test("only an expired quote is marked late", () => {
  const today = new Date("2026-12-30T12:00:00");
  assert.deepEqual(statusView({ status: "draft" }, today), { label: "Borrador", late: false });
  assert.deepEqual(statusView({ status: "sent", expires_at: "2026-12-01T00:00:00Z" }, today), { label: "Venció", late: true });
  assert.deepEqual(statusView({ status: "accepted", expires_at: "2026-12-01T00:00:00Z" }, today), { label: "Aceptada", late: false });
});

test("a missing record is said in plain words", () => {
  assert.equal(refusalText(404, "No query results for model [Quote] 9"), "No encontramos este registro. Puede que ya no exista.");
  assert.equal(refusalText(403, "Tu perfil en este negocio no incluye esta parte."), "Tu perfil en este negocio no incluye esta parte.");
});

test("the owner of a business reaches its trade parts although the server menu only carries the base", () => {
  const row = (key, label) => ({ key, label, area: null, group: null });
  const base = [row("home", "Inicio"), row("requests", "Solicitudes"), row("payments", "Pagos"), row("chat", "Chat")];
  const panel = { parts: base.map((part, at) => ({ ...part, position: at + 1 })), available: [...base, row("customers", "Clientes"), row("inventory", "Inventario"), row("service", "Mi servicio")] };
  assert.deepEqual(readParts(panel).map((part) => part.key), ["home", "requests", "payments", "chat", "customers", "inventory"]);
  assert.deepEqual(readParts({ parts: panel.parts, available: [...base, row("service", "Mi servicio")] }).map((part) => part.key), ["home", "requests", "payments", "chat"]);
});
