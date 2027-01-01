import assert from "node:assert/strict";
import { test } from "node:test";
import { certificateBody, certificateProblem, certificateViews, dueRows, expiryLine, matchCertificates, roomLeft, sameCertificate, shortDay, statusOf, uploadProblem } from "../src/lib/client/certificates.ts";
import { barEntries, createOptions, destinations } from "../src/lib/client/panel-bar.ts";
import { navEntries } from "../src/lib/client/panel.ts";
import { readPlace, writePlace } from "../src/lib/client/place.ts";
import { createClient, failureText } from "../src/lib/client/session.ts";
import { readParts } from "../src/lib/client/work-parts.ts";

const row = (id, over = {}) => ({ id, source: "uploaded", document_number: `00${id}`, recipient_name: `Persona de prueba ${id}`, achievement_name: "Trabajo en alturas", issuer: { id: 1, name: "Empresa de ejemplo", nit: null }, issued_at: "2025-01-05", expires_at: "2027-01-05", ...over });
const DUES = { expiring_soon: [row(2)], expired: [row(3, { expires_at: "2026-12-02" })] };
const keys = (rows) => rows.map((entry) => entry.key);
const PANEL = { parts: [
  { key: "certificates", label: "Certificados", area: "publish", position: 1 },
  { key: "companies", label: "Empresas", area: "publish", position: 2 },
] };

test("the certificate parts of the server reach the menu with their area", () => {
  const entries = navEntries({ ready: true, ended: false, closed: false, parts: readParts(PANEL) });
  assert.deepEqual(entries.map((entry) => [entry.key, entry.area]), [["certificates", "publish"], ["companies", "publish"]]);
});

test("a member with the certificates profile gets today, home and certificates", () => {
  const allowed = navEntries({ ready: true, ended: false, closed: false, parts: readParts(PANEL) });
  assert.deepEqual(keys(barEntries(allowed, { ended: false, member: true, third: null })), ["today", "home", "certificates"]);
  assert.deepEqual(keys(destinations(allowed, true)), ["certificates", "companies"]);
});

test("my service leaves the menu and home once its content has its own place", () => {
  const allowed = [{ key: "home" }, { key: "certificates" }, { key: "service" }];
  assert.deepEqual(keys(destinations(allowed, false)), ["certificates", "requests", "payments", "chat"]);
  assert.deepEqual(keys(barEntries(allowed, { ended: false, member: false, third: "service" })), ["today", "home", "chat"]);
});

test("certificate and company are offered in the plus menu", () => {
  assert.deepEqual(keys(createOptions({ ask: true, started: false, quotes: false, customers: false, certificates: true, companies: true })), ["request", "certificate", "company"]);
});

test("certificate records keep their address", () => {
  for (const tab of ["certificates", "companies"]) {
    const search = writePlace("", { tab, section: null, request: null, work: null, site: null, item: 4 });
    assert.equal(readPlace(search).item, 4);
    assert.equal(readPlace(search).tab, tab);
  }
});

test("the state of a certificate comes from the server lists", () => {
  assert.equal(statusOf(1, DUES), "valid");
  assert.equal(statusOf(2, DUES), "expiring");
  assert.equal(statusOf(3, DUES), "expired");
});

test("views show the server counts", () => {
  assert.deepEqual(certificateViews({ valid: 104, expiring: 9, expired: 15 }).map((view) => [view.label, view.count]), [["Todos", 128], ["Vigentes", 104], ["Por vencer", 9], ["Vencidos", 15]]);
});

test("the single field narrows by person, document, course and company", () => {
  const rows = [row(1), row(2, { recipient_name: "José Muestra", achievement_name: "Espacios confinados" })];
  for (const text of ["jose", "002", "confinados"]) assert.deepEqual(matchCertificates(rows, text).map((entry) => entry.id), [2]);
  assert.equal(matchCertificates(rows, "ejemplo").length, 2);
  assert.equal(matchCertificates(rows, " ").length, 2);
});

test("today puts the expired ones first and then the nearest", () => {
  assert.deepEqual(dueRows(DUES).map((entry) => [entry.row.id, entry.late]), [[3, true], [2, false]]);
});

test("dates are short and say what happened", () => {
  assert.equal(shortDay("2027-01-05"), "5 ene 2027");
  assert.deepEqual(expiryLine("2027-01-05", "expiring"), { text: "Vence 5 ene 2027", late: false, strong: true });
  assert.deepEqual(expiryLine("2026-12-02", "expired"), { text: "Venció 2 dic 2026", late: true, strong: true });
  assert.equal(expiryLine(null, "valid").text, "Sin vencimiento");
});

test("the form asks only what the server requires and never sends the code", () => {
  const draft = { source: "issued", document_number: " 123 ", recipient_name: "Persona de prueba", achievement_name: "Alturas", issuer_id: "", issued_at: "2026-12-30", expires_at: "" };
  assert.equal(certificateProblem(draft), null);
  assert.deepEqual(certificateBody(draft), { document_number: "123", recipient_name: "Persona de prueba", achievement_name: "Alturas", issuer_id: null, issued_at: "2026-12-30", expires_at: null });
  assert.match(certificateProblem({ ...draft, recipient_name: "" }), /nombre/);
  assert.match(certificateProblem({ ...draft, expires_at: "2025-01-01" }), /antes/);
});

test("only documents and photos are accepted before sending", () => {
  assert.equal(uploadProblem({ name: "a.pdf", type: "application/pdf" }), null);
  assert.equal(uploadProblem({ name: "foto.webp", type: "image/webp" }), null);
  assert.match(uploadProblem({ name: "a.docx", type: "application/msword" }), /PDF/);
});

test("room left is shown only when the server sends a limit", () => {
  assert.equal(roomLeft({ used_bytes: 1048576, limit_bytes: null }), "");
  assert.equal(roomLeft({ used_bytes: 1048576, limit_bytes: 11 * 1048576 }), "Quedan 10 MB para archivos");
  assert.equal(roomLeft({ used_bytes: 9, limit_bytes: 5 }), "No queda espacio para archivos");
});

test("a certificate already saved is recognised before sending it again", () => {
  const draft = { document_number: "001", achievement_name: "Trabajo en alturas", issued_at: "2025-01-05" };
  assert.equal(sameCertificate([row(1)], draft)?.id, 1);
  assert.equal(sameCertificate([row(2)], draft), undefined);
});

test("an upload reports progress and fails like any other call", async () => {
  const sent = [];
  let status = 201;
  class FakeRequest {
    upload = {};
    headers = {};
    open(method, url) {
      this.method = method;
      this.url = url;
    }
    setRequestHeader(name, value) {
      this.headers[name] = value;
    }
    send(body) {
      sent.push({ method: this.method, url: this.url, headers: this.headers, body });
      this.upload.onprogress({ lengthComputable: true, loaded: 1, total: 4 });
      this.status = status;
      this.responseText = status === 201 ? '{"id":7}' : "<html>";
      this.onload();
    }
  }
  const store = () => ({ getItem: (key) => (key === "merez.portal.inflinds" ? "t" : null), setItem() {}, removeItem() {} });
  const client = createClient({ api: "https://api.test", partner: "inflinds", origin: "https://x.test", fetch: async () => null, session: store(), local: store(), request: () => new FakeRequest() });
  const seen = [];
  assert.deepEqual(await client.upload("/businesses/1/certificates", new FormData(), (share) => seen.push(share)), { id: 7 });
  assert.deepEqual(seen, [25]);
  assert.equal(sent[0].headers.Authorization, "Bearer t");
  assert.equal(sent[0].url, "https://api.test/portal-session/businesses/1/certificates");
  status = 413;
  await assert.rejects(client.upload("/businesses/1/certificates", new FormData(), () => {}), (error) => error.status === 413 && /pesa/.test(error.message));
  assert.match(failureText(413, {}), /pesa/);
});

test("used space is said with its limit and due views are ordered by expiry", async () => {
  const { roomUsed, byExpiry } = await import("../src/lib/client/certificates.ts");
  assert.deepEqual(roomUsed({ used_bytes: 1048576, limit_bytes: 4194304 }), { text: "Espacio usado: 1 MB de 4 MB", share: 25 });
  assert.equal(roomUsed({ used_bytes: 0, limit_bytes: null }).text, "Espacio usado: 0 KB");
  const rows = [{ id: 1, expires_at: "2027-03-01" }, { id: 2, expires_at: "2027-02-01" }];
  assert.deepEqual(byExpiry(rows, "expiring").map((row) => row.id), [2, 1]);
  assert.deepEqual(byExpiry(rows, "expired").map((row) => row.id), [1, 2]);
  assert.equal(byExpiry(rows, ""), rows);
});
