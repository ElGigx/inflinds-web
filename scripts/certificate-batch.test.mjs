import assert from "node:assert/strict";
import test from "node:test";
import { applyShared, batchCost, failureKind, newRow, pasteSheet, repeated, roomProblem, rowProblem, sheetDay, unsent, confirmDuplicate } from "../src/lib/client/certificate-batch.ts";

const file = (name, size = 100) => ({ name, size, type: "application/pdf" });
const rows = () => [newRow(file("uno.pdf"), "a", "2026-12-30"), newRow(file("dos.pdf", 300), "b", "2026-12-30")];
const issuing = { credits: 10, max_file_bytes: 1000, required: [] };

test("a pasted sheet fills by order or by file name and reads local dates", () => {
  const byOrder = pasteSheet(rows(), "documento\tnombre\n1\tAna\tCurso\t01/12/2026\t01/12/2027\n2\tLuis");
  assert.equal(byOrder.filled, 2);
  assert.equal(byOrder.rows[0].expires_at, "2027-12-01");
  assert.equal(byOrder.rows[1].recipient_name, "Luis");
  const byName = pasteSheet(rows(), "dos.pdf;9;Eva;Curso;2026-12-01;31/02/2027");
  assert.equal(byName.rows[1].document_number, "9");
  assert.equal(byName.rows[0].document_number, "");
  assert.equal(byName.badDates, 1);
  assert.equal(sheetDay("2027-13-01"), null);
});

test("sent rows keep their data, and repeats, cost and room count only what is left", () => {
  const filled = applyShared(pasteSheet(rows(), "1,Ana\n1,Ana").rows, { achievement_name: "Curso", expires_at: "2027-01-31" });
  assert.equal(rowProblem(filled[0], issuing), null);
  assert.equal(repeated(filled, []).size, 1);
  assert.equal(repeated(filled, [{ document_number: "1", achievement_name: "curso", issued_at: "2026-12-30" }]).size, 2);
  assert.equal(batchCost(filled, issuing), 20);
  const half = [{ ...filled[0], state: "done" }, { ...filled[1], state: "unsure" }];
  assert.equal(unsent(half).length, 1);
  assert.equal(batchCost(half, issuing), 10);
  assert.equal(applyShared(half, { achievement_name: "Otro" })[1].achievement_name, "Curso");
  assert.equal(roomProblem(half, { used_bytes: 0, limit_bytes: 300 }), null);
  assert.ok(roomProblem(filled, { used_bytes: 0, limit_bytes: 300 }));
});

test("a failure says whether the batch goes on", () => {
  assert.deepEqual(failureKind(422, undefined), { state: "failed", stop: false });
  assert.deepEqual(failureKind(402, undefined), { state: "failed", stop: true });
  assert.deepEqual(failureKind(0, undefined), { state: "unsure", stop: true });
  assert.deepEqual(failureKind(503, "charge_not_recorded"), { state: "failed", stop: true });
});

test("a file already on a certificate asks to be confirmed and goes again with the confirmation", () => {
  const [first, second] = rows();
  const told = [{ ...first, state: "failed", duplicate: true, error: "Ya está" }, second];
  const next = confirmDuplicate(told, "a");
  assert.deepEqual([next[0].state, next[0].confirm, next[0].duplicate, next[0].error], ["ready", true, false, ""]);
  assert.equal(next[1], second);
});
