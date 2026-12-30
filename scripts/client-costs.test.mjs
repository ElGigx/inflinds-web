import assert from "node:assert/strict";
import { test } from "node:test";
import { readAssistant, readTurn } from "../src/lib/client/assistant.ts";
import { groupEntries, topUpState } from "../src/lib/client/credits.ts";
import { PART_ISOTYPES } from "../src/lib/client/isotypes.ts";
import { pdfLabel, pdfNote } from "../src/lib/client/work-parts.ts";

test("the quote PDF tells its cost only while it has not been charged", () => {
  assert.equal(pdfLabel({ credits: 80, already_charged: false }), "PDF · 80 créditos");
  assert.match(pdfNote({ credits: 80, already_charged: false }, false), /gasta 80 créditos.*no cobra/);
  assert.match(pdfNote({ credits: 80, already_charged: false }, true), /saldo no alcanza/);
  for (const free of [{ credits: 80, already_charged: true }, { credits: 0, already_charged: false }, undefined]) {
    assert.equal(pdfLabel(free), "PDF");
    assert.equal(pdfNote(free, false), "");
  }
});

test("assistant changes carry the credits they spend", () => {
  assert.equal(readAssistant({ available: true, balance: 10, change_credits: 2 }).change, 2);
  assert.equal(readTurn({ reply: "Listo", proposals: [{ id: 1, title: "Crear cliente", credits: 2 }] }).proposals[0].credits, 2);
});

test("repeated movements of a day read as one row", () => {
  const row = (id, at) => ({ id, credits: -2, text: "Asistente Merez", at });
  const groups = groupEntries([row(1, "2026-12-30T10:00:00"), row(2, "2026-12-30T09:00:00"), row(3, "2026-12-29T09:00:00")]);
  assert.deepEqual(groups.map((group) => [group.credits, group.times]), [[-4, 2], [-2, 1]]);
});

test("inventory wears the published stock mark", () => {
  assert.equal(PART_ISOTYPES.inventory, "stock");
});

test("a settled recharge reads as paid and a declined payment as failed", () => {
  assert.equal(topUpState({ status: "verified", payment_status: "approved" }), "paid");
  assert.equal(topUpState({ status: "new", payment_status: "declined" }), "failed");
  assert.equal(topUpState({ status: "payment_review", payment_status: "pending" }), "review");
  assert.equal(topUpState({ status: "new", payment_status: null }), "waiting");
});
