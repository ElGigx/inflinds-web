import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { includedText, nextAction, readIncluded, respondText, takesTransfer } from "../src/lib/client/rules.ts";
import { answerBy, approvalLines, canReview, changesProblem, currentStage, dueText, fingerprint, nowText, pauseOf, progressText, readProject, roundText, secureLink, sendingText, settled, stageText, takesMaterials, waitOf, inProgress } from "../src/lib/client/projects.ts";
import { createClient } from "../src/lib/client/session.ts";

const review = (over = {}) => ({ status: "pending", report: "Listo", proofs: [], photo_ids: [], billing_cents: 5000000, next_services: [], requires_code: false, expires_at: "2027-01-20T00:00:00Z", ...over });
const stage = (over = {}) => ({ id: 1, name: "Diseño", status: "in_progress", rounds: { included: 2, used: 0 }, review: null, change_quote: null, changes_in_review: false, ...over });
const submitted = (over = {}) => stage({ status: "submitted", review: review(), ...over });
const project = (over = {}) => ({ id: 7, number: "P-7", name: "Sitio", status: "active", waiting_for_you: false, due_on: "2027-01-15", stages: [stage()], delivery: null, ...over });
const start = (over = {}) => ({ id: 3, next_step: null, project: { id: 7, number: "P-7", name: "Sitio", status: "active" }, materials: [], ...over });
const pendingMaterial = { id: 1, required: true, status: "pending" };

test("what waits for the client follows the order of the server", () => {
  const start1 = start({ materials: [pendingMaterial] });
  assert.equal(waitOf(start1, project({ stages: [submitted(), stage({ change_quote: { amount_cents: 1 } })] })).kind, "review");
  assert.equal(waitOf(start1, project({ stages: [stage({ change_quote: { amount_cents: 1 } })] })).kind, "price");
  assert.equal(waitOf(start1, project()).kind, "materials");
  assert.equal(waitOf(start1, null).missing, 1);
  assert.equal(waitOf(start({ materials: [{ ...pendingMaterial, required: false }] }), project()), null);
  assert.equal(waitOf(start(), project({ stages: [submitted({ review: review({ status: "expired" }) })] })), null);
});

test("a pause by silence can be resumed and a pause of the team cannot", () => {
  const waiting = start({ materials: [pendingMaterial], project: { id: 7, status: "paused" } });
  const silent = project({ status: "paused", waiting_for_you: true });
  const held = project({ status: "paused" });
  assert.equal(pauseOf(silent), "silence");
  assert.equal(pauseOf(held), "team");
  assert.equal(takesMaterials(waiting, silent), true);
  assert.equal(takesMaterials(waiting, held), false);
  assert.equal(takesMaterials(waiting, null), false);
  assert.equal(waitOf(waiting, held), null);
  assert.equal(waitOf(start({ project: { status: "finished" }, materials: [pendingMaterial] }), project({ status: "finished" })), null);
  assert.equal(dueText(silent), "por confirmar al retomar");
  assert.equal(dueText(project({ due_on: null })), "por confirmar");
  assert.equal(dueText(project(), new Date("2027-01-02T12:00:00")), "15 de enero");
  assert.equal(dueText(project({ status: "finished" })), null);
});

test("the client reads the day the work really pauses", () => {
  const today = new Date("2027-01-02T12:00:00");
  assert.equal(answerBy(review({ pauses_on: "2027-01-13", expires_at: "2027-02-27T00:00:00Z" }), today), "Responde antes del 13 de enero");
  assert.equal(answerBy(review({ pauses_on: "2027-01-02" }), today), "En pausa hasta que respondas");
  assert.equal(answerBy(review({ pauses_on: null, expires_at: "2027-01-20T15:00:00Z" }), today), "Responde antes del 20 de enero");
  assert.equal(answerBy(review({ expires_at: null }), today), "Te toca responder");
});

test("telling a payment is only for a direct transfer", () => {
  const overview = { services: [], pending: [], payment: null };
  assert.equal(takesTransfer({ ...overview, can_pay_online: true, payments: [{ rail: "wompi", kind: "gateway" }] }), false);
  assert.equal(takesTransfer({ ...overview, can_pay_online: true, payments: [{ rail: "wompi", kind: "gateway" }, { rail: "bre-b", kind: "transfer", key: "@estudio" }] }), true);
  assert.equal(takesTransfer({ ...overview, can_pay_online: false, payments: [] }), true);
});

test("a decision goes before materials on the home", () => {
  const overview = { services: [], pending: [], payment: null };
  assert.equal(nextAction(overview, [], [], [{ kind: "materials" }, { kind: "review" }]).kind, "review");
  assert.equal(nextAction(overview, [], [], []).kind, "clear");
});

test("the approval says every charge it can cause", () => {
  assert.match(approvalLines(submitted()).join(" "), /se genera un cobro de \$\s?50\.000/);
  assert.match(approvalLines(submitted({ review: review({ billing_cents: null }) })).join(" "), /puede generar un cobro/);
  const extra = approvalLines(submitted({ rounds: { included: 2, used: 3 }, review: review({ billing_cents: 0 }) })).join(" ");
  assert.match(extra, /cambios adicionales/);
  assert.doesNotMatch(extra, /no tiene un valor/);
  assert.match(approvalLines(submitted({ review: review({ billing_cents: 0 }) })).join(" "), /no tiene un valor/);
  const last = approvalLines(submitted({ review: review({ next_services: [{ name: "Cuidado del sitio", amount_cents: 6480000, interval: "monthly", first_charge_days: 30 }] }) })).join(" ");
  assert.match(last, /Cuidado del sitio, \$\s?64\.800 al mes\. Primer cobro 30 días/);
});

test("the rounds are told before sending", () => {
  assert.match(roundText(stage()), /quedan 2 rondas/);
  assert.match(sendingText(stage()), /queda 1\./);
  assert.match(sendingText(stage({ rounds: { included: 2, used: 1 } })), /última ronda/);
  assert.match(sendingText(stage({ rounds: { included: 2, used: 2 } })), /cotizan aparte/);
  assert.match(roundText(stage({ rounds: { included: 2, used: 4 } })), /cotizan aparte/);
  assert.equal(roundText(stage({ rounds: { included: null, used: 4 } })), "");
  assert.equal(changesProblem(" a "), "Escribe qué quieres cambiar.");
  assert.match(changesProblem("a".repeat(501)), /500/);
  assert.equal(changesProblem("- Cambiar el botón"), null);
});

test("a changed report is not the one on screen", () => {
  const shown = submitted();
  assert.equal(fingerprint(shown), fingerprint(submitted()));
  for (const over of [{ report: "Otro" }, { proofs: [{ url: "https://b.test" }] }, { photo_ids: [4] }, { billing_cents: 1 }, { next_services: [{ name: "x" }] }, { requires_code: true }, { expires_at: null }]) {
    assert.notEqual(fingerprint(shown), fingerprint(submitted({ review: review(over) })));
  }
  assert.notEqual(fingerprint(stage({ change_quote: { amount_cents: 1 } })), fingerprint(stage({ change_quote: { amount_cents: 2 } })));
});

test("an answer without reply is checked against the server", () => {
  assert.equal(settled("approve", submitted(), stage({ status: "billed" })), true);
  assert.equal(settled("approve", submitted(), submitted()), false);
  assert.equal(settled("changes", submitted(), stage({ rounds: { included: 2, used: 1 } })), true);
  assert.equal(settled("price", stage({ change_quote: { amount_cents: 1 } }), stage()), true);
  assert.equal(settled("price", stage({ change_quote: { amount_cents: 1 } }), stage({ change_quote: { amount_cents: 2 } })), false);
});

test("each stage and the whole work say where they are", () => {
  assert.equal(stageText(stage({ status: "paid" })), "Aprobada");
  assert.equal(stageText(submitted()), "Espera tu revisión");
  assert.equal(stageText(submitted({ review: review({ status: "expired" }) })), "Venció el plazo");
  assert.equal(stageText(stage({ changes_in_review: true })), "Revisamos tus cambios");
  assert.equal(stageText(stage({ rounds: { included: 2, used: 1 } })), "Aplicamos tus cambios");
  assert.equal(canReview(submitted({ review: review({ status: "revoked" }) })), false);
  const two = project({ stages: [stage({ status: "paid" }), stage({ id: 2, name: "Publicación" })] });
  assert.equal(progressText(two), "Etapa 2 de 2");
  assert.equal(currentStage(two).id, 2);
  assert.match(nowText(project({ stages: [stage({ changes_in_review: true })] })), /revisando los cambios/);
  assert.doesNotMatch(nowText(project({ stages: [stage({ changes_in_review: true })] })), /valor/);
  assert.equal(readProject({}), null);
});

test("proof links are only secure ones", () => {
  assert.equal(secureLink("https://prueba.test/v1"), "https://prueba.test/v1");
  for (const bad of ["http://prueba.test", "javascript:alert(1)", "https://u:p@prueba.test", "data:text/html,x", "", null]) assert.equal(secureLink(bad), null);
});

test("what the plan includes and when we answer read in plain words", () => {
  const included = readIncluded({ included: { name: "Base", state: "active", limit: 2, used: 1, remaining: 1 } });
  assert.equal(includedText(included), "Tu plan incluye ajustes y todavía te quedan.");
  assert.match(includedText({ ...included, remaining: 0 }), /se cotiza/);
  assert.match(includedText({ ...included, state: "overdue" }), /vencido/);
  assert.match(includedText({ ...included, limit: null, remaining: null }), /incluidos/);
  assert.equal(readIncluded({ types: [] }), null);
  assert.equal(readIncluded({ included: null }), null);
  const now = new Date("2026-12-28T15:00:00Z");
  assert.match(respondText("2026-12-28T23:00:00Z", now), /^Te respondemos hoy antes de las 6:00 p\. ?m\.$/);
  assert.match(respondText("2026-12-29T18:00:00Z", now), /mañana antes de la 1:00/);
  assert.match(respondText("2026-12-31T23:00:00Z", now), /el jueves 31 de diciembre/);
  assert.match(respondText("2026-12-28T14:00:00Z", now), /Ya debíamos/);
  assert.equal(respondText(null, now), "");
});

test("the panel notices that another person took the session", () => {
  const map = new Map([["merez.account.session", JSON.stringify({ token: "one" })], ["merez.portal.inflinds", "p1"]]);
  const session = { getItem: (key) => map.get(key) ?? null, setItem: (key, value) => map.set(key, value), removeItem: (key) => map.delete(key) };
  const instance = createClient({ api: "", partner: "inflinds", origin: "https://inflinds.com", fetch: async () => new Response(), session, local: { getItem: () => null, removeItem: () => {} } });
  const before = instance.holder();
  map.set("merez.portal.inflinds", "p2");
  assert.equal(instance.holder(), before);
  map.set("merez.account.session", JSON.stringify({ token: "two" }));
  assert.notEqual(instance.holder(), before);
  map.clear();
  assert.notEqual(instance.holder(), before);
});

test("the files of a work never become an address to share", () => {
  const work = readFileSync(new URL("../src/components/account/Work.tsx", import.meta.url), "utf8");
  assert.match(work, /portalFile\(/);
  assert.doesNotMatch(work, /MEREZ_API|portalToken/);
  assert.deepEqual(work.match(/webLink\([^)]*\)/g), ["webLink(transfer?.qr_image)"]);
  assert.doesNotMatch(work, /href=\{(?!link\}|secureLink\()/);
});

test("a delivered project is not shown as still in progress", () => {
  assert.equal(inProgress(project()), true);
  assert.equal(inProgress(project({ status: "paused" })), true);
  assert.equal(inProgress(project({ delivery: { delivered_at: "2026-12-29T14:00:00Z", stages: [], next_services: [] } })), false);
  assert.equal(inProgress(project({ status: "finished" })), false);
  assert.equal(inProgress(null), false);
});
