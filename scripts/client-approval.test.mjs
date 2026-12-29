import assert from "node:assert/strict";
import { test } from "node:test";
import { approvalLines, chargeOf, codeProblem, codeStep, codeWait, decisionBody, fingerprint, nowText, pauseOf, resumable, stageText, takesMaterials, whatChanged } from "../src/lib/client/projects.ts";
import { beginTalk, EMPTY_TALK, giveAnswer, keepTalk, nextAsk, rival, sayText, swapTalk, talkBody, talkName, talkProblem } from "../src/lib/client/request-talk.ts";
import { fileLink, parseRequestTypes } from "../src/lib/client/request-types.ts";
import { includedText, readIncluded, spendText } from "../src/lib/client/rules.ts";
import { joinWorks, mergePage, readProjectPage, summaryText } from "../src/lib/client/works.ts";

const NOW = new Date("2027-01-10T15:00:00Z");
const review = (over = {}) => ({ status: "pending", report: "Listo", proofs: [], photo_ids: [], billing_cents: 5000000, next_services: [], requires_code: false, code: null, expires_at: "2027-01-20T00:00:00Z", version: "a".repeat(64), charge: { total_cents: 5000000, lines: [{ kind: "stage", name: "Diseño", amount_cents: 5000000 }] }, ...over });
const stage = (over = {}) => ({ id: 1, name: "Diseño", status: "submitted", rounds: { included: 2, used: 0 }, review: review(), change_quote: null, changes_in_review: false, change_price_rejected: false, ...over });
const project = (over = {}) => ({ id: 7, number: "P-7", name: "Sitio", status: "active", pause_reason: null, waiting_for_you: false, due_on: "2027-01-15", stages: [stage()], delivery: null, ...over });
const code = (over = {}) => ({ channels: [{ channel: "email", to: "m***@cliente.test" }], sends_left: 3, next_send_at: null, expires_at: null, attempts_left: null, ...over });
const asks = (over) => stage({ review: review({ requires_code: true, code: over === undefined ? undefined : over && code(over) }) });

test("every decision carries the version that was read", () => {
  assert.deepEqual(decisionBody({ kind: "approve", stage: stage(), signer: "Laura Gómez" }), { signer_name: "Laura Gómez", consent: true, version: "a".repeat(64) });
  assert.deepEqual(decisionBody({ kind: "approve", stage: stage(), signer: "Laura Gómez", code: "123456" }).code, "123456");
  assert.deepEqual(decisionBody({ kind: "changes", stage: stage(), text: " Otro color " }), { text: "Otro color", version: "a".repeat(64) });
  const quoted = stage({ change_quote: { amount_cents: 900, version: "q1" } });
  assert.deepEqual(decisionBody({ kind: "price", stage: quoted, accept: false }), { decision: "reject", amount_cents: 900, version: "q1" });
  const old = stage({ review: review({ version: undefined }) });
  assert.equal("version" in decisionBody({ kind: "changes", stage: old, text: "Otro" }), false);
});

test("what changed is told by name", () => {
  const shown = stage();
  assert.deepEqual(whatChanged(shown, stage({ review: review({ report: "Otra", version: "b" }) })), ["Cambió lo que te contamos de la etapa."]);
  const extra = stage({ review: review({ version: "b", charge: { total_cents: 9000000, lines: [] } }) });
  assert.match(whatChanged(shown, extra)[0], /^Al aprobar ahora se cobran \$\s?90\.000, antes \$\s?50\.000\.$/);
  assert.match(whatChanged(shown, stage({ rounds: { included: 3, used: 0 } }))[0], /rondas/);
  assert.match(whatChanged(shown, stage({ review: review({ proofs: [{ title: "Otra" }] }) }))[0], /pruebas/);
  assert.match(whatChanged(shown, stage({ status: "billed" }))[0], /ya se aprobó/);
  assert.match(whatChanged(stage({ change_quote: { amount_cents: 900000 } }), stage({ change_quote: { amount_cents: 1200000 } }))[0], /12\.000, antes \$\s?9\.000/);
  assert.deepEqual(whatChanged(shown, stage({ review: review({ version: "b" }) })), []);
  assert.notEqual(fingerprint(shown), fingerprint(stage({ review: review({ version: "b" }) })));
  assert.equal(fingerprint(asks({})), fingerprint(asks({ attempts_left: 2, expires_at: "2027-01-10T15:05:00Z" })));
});

test("the approval shows the total and where it comes from", () => {
  const both = stage({ rounds: { included: 2, used: 3 }, review: review({ charge: { total_cents: 11480000, lines: [{ kind: "stage", name: "Diseño", amount_cents: 5000000 }, { kind: "extra", name: "Cambios adicionales · Diseño", amount_cents: 6480000 }] } }) });
  assert.equal(chargeOf(both).total_cents, 11480000);
  assert.equal(chargeOf(both).lines.length, 2);
  assert.deepEqual(approvalLines(both), []);
  assert.match(approvalLines(stage({ review: review({ charge: { total_cents: 0, lines: [] } }) })).join(), /no tiene un valor/);
  const old = stage({ rounds: { included: 2, used: 3 }, review: review({ charge: undefined }) });
  assert.equal(chargeOf(old), null);
  assert.match(approvalLines(old).join(" "), /cambios adicionales/);
});

test("the code is asked in the order the server allows", () => {
  assert.equal(codeStep(stage(), NOW), "none");
  assert.equal(codeStep(asks(undefined), NOW), "elsewhere");
  assert.equal(codeStep(asks({}), NOW), "send");
  assert.equal(codeStep(asks({ channels: [{ channel: "email", to: "m" }, { channel: "whatsapp", to: "3" }] }), NOW), "choose");
  assert.equal(codeStep(asks({ channels: [] }), NOW), "nowhere");
  assert.equal(codeStep(asks({ sends_left: 0 }), NOW), "spent");
  assert.equal(codeStep(asks({ sends_left: 0, expires_at: "2027-01-10T15:05:00Z", attempts_left: 4 }), NOW), "write");
  assert.equal(codeStep(asks({ expires_at: "2027-01-10T15:05:00Z", attempts_left: 0 }), NOW), "send");
  assert.equal(codeStep(asks({ expires_at: "2027-01-10T14:59:00Z", attempts_left: 4 }), NOW), "send");
  assert.equal(codeWait(code({ next_send_at: "2027-01-10T15:00:42Z" }), NOW), 42);
  assert.equal(codeWait(code({ next_send_at: "2027-01-10T18:00:00Z" }), NOW), 60);
  assert.equal(codeWait(code({}), NOW), 0);
});

test("each refusal of the code has its own words", () => {
  const reasons = ["code_wrong", "code_locked", "code_missing", "cooldown", "too_many_codes", "no_channel", "no_code", "delivery_failed"];
  const texts = reasons.map((reason) => codeProblem(reason, code({ attempts_left: 4, expires_at: "2027-01-10T15:05:00Z" })));
  assert.equal(new Set(texts).size, reasons.length);
  assert.ok(texts.every((text) => text && text.length < 110));
  assert.match(texts[0], /Te quedan 4 intentos/);
  assert.match(codeProblem("code_wrong", code({ attempts_left: 1 })), /Te queda 1 intento/);
  assert.match(codeProblem("code_wrong", code({ attempts_left: 0 })), /Pide otro/);
  assert.equal(codeProblem("not_waiting", null), null);
});

test("the pause and the refused price come from the server", () => {
  assert.equal(pauseOf(project({ status: "paused", pause_reason: "materials", waiting_for_you: true })), "materials");
  assert.equal(pauseOf(project({ status: "paused", pause_reason: "other", waiting_for_you: true })), "team");
  assert.equal(pauseOf(project({ status: "paused", pause_reason: undefined, waiting_for_you: true })), "silence");
  assert.equal(resumable(project({ status: "paused", pause_reason: "materials" })), true);
  assert.equal(takesMaterials({ materials: [] }, project({ status: "paused", pause_reason: "materials" })), true);
  assert.match(nowText(project({ status: "paused", pause_reason: "materials", stages: [stage({ status: "in_progress", review: null })] })), /materiales/);
  const refused = stage({ status: "in_progress", review: null, change_price_rejected: true });
  assert.equal(stageText(refused), "No aceptaste el valor");
  assert.match(nowText(project({ stages: [refused] })), /No aceptaste el valor/);
});

test("the plan says its unit and what this request spends", () => {
  const included = (over) => readIncluded({ included: { name: "Base", state: "active", limit: 4, used: 1, remaining: 3, unit: "medias horas", ...over } });
  assert.equal(includedText(included({})), "Te quedan 3 de 4 medias horas.");
  assert.equal(spendText(included({}), 2), "Esta solicitud usa 2.");
  assert.equal(spendText(included({ remaining: 1 }), 2), "Esta solicitud usa 2: te cotizamos antes de hacerla.");
  assert.equal(spendText(included({ unit: null }), 2), "");
  assert.equal(spendText(included({}), undefined), "");
  assert.equal(spendText(included({ limit: null, remaining: null }), 2), "");
  const types = parseRequestTypes({ types: [{ key: "a", name: "A", included_units: 2 }, { key: "b", name: "B", included_units: null }, { key: "c", name: "C" }] });
  assert.deepEqual(types.map((type) => type.includedUnits), [2, null, undefined]);
});

test("the works come from their own list, page by page", () => {
  const row = (id, over = {}) => ({ id, number: `P-${id}`, name: `Trabajo ${id}`, status: "active", pause_reason: null, waiting_for_you: false, due_on: null, stages_total: 3, stages_approved: 1, current_stage: "Diseño", delivered_at: null, ...over });
  const first = readProjectPage({ data: [row(5), row(4)], meta: { current_page: 1, last_page: 2, total: 3 } });
  assert.deepEqual([first.last, first.total, first.rows.length], [2, 3, 2]);
  assert.equal(readProjectPage({ message: "no" }), null);
  const all = mergePage(first.rows, [row(4, { name: "Nuevo nombre" }), row(3)]);
  assert.deepEqual(all.map((entry) => entry.id), [5, 4, 3]);
  assert.equal(all[1].name, "Nuevo nombre");
  const start = { id: 9, status: "started", next_step: null, project: { id: 4, number: "P-4", name: "Viejo", status: "active" }, materials: [{ id: 1 }] };
  const waiting = { id: 8, status: "ready", next_step: { state: "awaiting_payment" }, project: null, materials: [] };
  const works = joinWorks([start, waiting], all);
  assert.deepEqual(works.map((work) => work.project?.id ?? null), [null, 5, 4, 3]);
  assert.equal(works[2].materials.length, 1);
  assert.equal(works[2].project.name, "Nuevo nombre");
  assert.equal(new Set(works.map((work) => work.id)).size, 4);
  assert.deepEqual(joinWorks([start], null), [start]);
  assert.match(summaryText(row(1)), /Etapa 2 de 3 · Entrega: por confirmar/);
  assert.equal(summaryText(row(1, { status: "paused" })), "En pausa");
  assert.equal(summaryText(row(1, { waiting_for_you: true })), "Te toca responder");
  assert.match(summaryText(row(1, { status: "finished", delivered_at: "2027-01-05T15:00:00Z" })), /^Entregado el 5 de enero/);
});

const list = {
  kind: "types",
  types: parseRequestTypes({
    types: [
      { key: "menu", name: "Cambiar el menú", category: "adjustment", included_units: 1, questions: [{ key: "pdf", label: "Menú", kind: "file", required: true }] },
      { key: "other", name: "Otra cosa", included_units: null, questions: [] },
    ],
  }),
};

test("a link answers a file question in its own type", () => {
  const menu = { ...EMPTY_TALK, picked: "menu" };
  assert.match(sayText(list, menu, nextAsk(list, menu), "http://files.test/m.pdf").problem, /https/);
  const given = sayText(list, menu, nextAsk(list, menu), "https://files.test/m.pdf").talk;
  assert.equal(talkProblem(list, given), null);
  assert.deepEqual(talkBody(list, given), { type: "menu", answers: { pdf: "https://files.test/m.pdf" } });
  assert.equal(fileLink("https://files.test/menú.pdf"), "https://files.test/men%C3%BA.pdf");
  assert.equal(fileLink(`https://files.test/${"a".repeat(500)}`), null);
  assert.equal(fileLink("javascript:alert(1)"), null);
});

test("a half made request is never replaced without asking", () => {
  const half = giveAnswer({ ...EMPTY_TALK, picked: "menu", message: "Con precios" }, list.types[0].questions[0], "https://files.test/m.pdf");
  const both = rival(half, "Necesito otra cosa");
  assert.equal(nextAsk(list, both).kind, "which");
  assert.ok(sayText(list, both, nextAsk(list, both), "hola").problem);
  assert.equal(talkName(list, both), "Cambiar el menú");
  assert.deepEqual(keepTalk(both), half);
  assert.deepEqual(swapTalk(both), beginTalk("Necesito otra cosa", true));
});
