import assert from "node:assert/strict";
import test from "node:test";
import { applyShared, batchCost, failureKind, newRow, pasteSheet, repeated, roomProblem, rowProblem, sheetDay, unsent, confirmDuplicate, judge, sendable, sheetLines, sheetText, settle } from "../src/lib/client/certificate-batch.ts";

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

const companies = [{ id: 7, name: "Escuela Modelo", nit: "900.123.456-1" }];
const levels = (verdicts) => verdicts.map((verdict) => verdict.level);

test("a sheet reads quotes, a byte mark, headings in any order and Excel encoding", () => {
  assert.deepEqual(sheetLines('\uFEFFa;b\n"x;1";"dice ""x"""\n\n2;3').map((row) => [row.line, row.cells]), [[1, ["a", "b"]], [2, ["x;1", 'dice "x"']], [4, ["2", "3"]]]);
  assert.equal(sheetText(new Uint8Array([0x4a, 0x6f, 0x73, 0xe9])), "José");
  const out = pasteSheet(rows(), 'nombre,archivo,documento,empresa,certificación\n"Pérez, Ana",uno.pdf,1,900123456-1,Curso', companies);
  assert.deepEqual([out.rows[0].recipient_name, out.rows[0].issuer_id, out.rows[0].achievement_name], ["Pérez, Ana", "7", "Curso"]);
});

test("a formula cell stays as the text it is", () => {
  const out = pasteSheet(rows(), "uno.pdf;=1+1;+Ana;-Curso\ndos.pdf;@SUM(A1);Eva;Curso");
  assert.deepEqual([out.rows[0].document_number, out.rows[0].recipient_name, out.rows[0].achievement_name, out.rows[1].document_number], ["=1+1", "+Ana", "-Curso", "@SUM(A1)"]);
});

test("a row is ready, warned or wrong, and unknown lines are reported", () => {
  const bad = pasteSheet(rows(), "uno.pdf;1;Ana;Curso;31/02/2026\ndos.pdf;2;Eva;Curso;01/12/2026;;Otra\ntres.pdf;3;Leo;Curso", companies);
  assert.deepEqual(bad.dropped.map((item) => item.line), [3]);
  assert.deepEqual(levels(judge(bad.rows, [], issuing)), ["error", "error"]);
  assert.equal(bad.rows[0].issued_at, "");
  assert.deepEqual(levels(judge(pasteSheet(rows(), "1;Ana;Curso\n2;Eva;Curso").rows, [], issuing)), ["warn", "warn"]);
  assert.deepEqual(levels(judge(pasteSheet(rows(), "1;Ana;Curso").rows, [], issuing)), ["error", "error"]);
  assert.equal(judge(pasteSheet(rows(), "uno.pdf;1;Ana;Curso\nuno.pdf;2;Eva;Curso").rows, [], issuing)[0].level, "error");
  assert.equal(judge(pasteSheet(rows(), "uno.pdf;1,02E+09;Ana;Curso").rows, [], issuing)[0].level, "error");
});

test("importing the same sheet again sends nothing unless a row is opted in", () => {
  const filled = pasteSheet(rows(), "uno.pdf;1;Ana;Curso;30/12/2026\ndos.pdf;2;Eva;Curso;30/12/2026").rows;
  const saved = filled.map((row) => ({ document_number: row.document_number, achievement_name: row.achievement_name, issued_at: row.issued_at }));
  assert.equal(sendable(judge(filled, saved, issuing)).length, 0);
  assert.equal(batchCost(sendable(judge(filled, saved, issuing)), issuing), 0);
  assert.equal(sendable(judge([{ ...filled[0], another: true }, filled[1]], saved, issuing)).length, 1);
  assert.equal(sendable(judge([{ ...filled[0], state: "unsure" }], saved, issuing)).length, 1);
  assert.deepEqual(failureKind(403, undefined), { state: "failed", stop: true });
});

test("a repeat stays out after its twin was sent", () => {
  const [first, second] = pasteSheet(rows(), "uno.pdf;1;Ana;Curso;30/12/2026\ndos.pdf;1;Ana;Curso;30/12/2026").rows;
  assert.equal(sendable(judge([{ ...first, state: "done" }, second], [], issuing)).length, 0);
});

test("editing one field keeps the errors of the others", () => {
  const [row] = pasteSheet(rows(), "uno.pdf;1;Ana;Curso;01/12/2026;31/02/2027;Otra", companies).rows;
  const named = settle(row, { recipient_name: "Eva" });
  assert.deepEqual(Object.keys(named.issues), ["expires_at", "issuer_id"]);
  assert.deepEqual(Object.keys(settle(named, { expires_at: "" }).issues), ["issuer_id"]);
  assert.deepEqual(Object.keys(applyShared([named], { issuer_id: "7" })[0].issues), ["expires_at"]);
});

test("headings still count with trailing cells, unknown ones are said and a missing date is warned", () => {
  const out = pasteSheet(rows(), "nombre;documento;Fecha de emisión\nAna;1;01/12/2026;\nEva;2;01/12/2026;");
  assert.deepEqual([out.rows[0].recipient_name, out.rows[0].document_number], ["Ana", "1"]);
  assert.match(out.dropped[0].reason, /Fecha de emisión/);
  assert.match(out.rows[0].warn, /no trae la expedición: queda 30\/12\/2026/);
});
