import assert from "node:assert/strict";
import { test } from "node:test";
import { readHistory } from "../src/lib/client/assistant.ts";
import { costLine, missingField, uploadProblem } from "../src/lib/client/certificates.ts";
import { readOpenTopUps } from "../src/lib/client/credits.ts";

test("each message of the history keeps its own proposals, documents and options", () => {
  const history = readHistory({
    conversation_id: "c1",
    messages: [{ role: "assistant", text: "Listo.", proposals: [{ id: 4, title: "Crear cliente" }], documents: [{ id: 2, title: "Contrato" }], options: ["Sí"] }],
    proposals: [{ id: 4, title: "Crear cliente" }],
  });
  assert.equal(history.messages[0].proposals[0].id, 4);
  assert.equal(history.messages[0].documents[0].title, "Contrato");
  assert.deepEqual(history.messages[0].options, ["Sí"]);
});

test("an open top up says whether it can still be paid", () => {
  assert.deepEqual(readOpenTopUps({ data: [{ id: 9, amount_cop: 20000, payable: true }, { id: 10, payable: false }] }), [
    { id: 9, amount: 20000, payable: true },
    { id: 10, amount: 0, payable: false },
  ]);
  assert.deepEqual(readOpenTopUps(null), []);
});

test("the certificate terms of the server set the cost, the size cap and the needed fields", () => {
  const issuing = { credits: 1, max_file_bytes: 1048576, required: ["issuer_id"] };
  assert.equal(costLine(issuing), "Guardarlo gasta 1 crédito del negocio.");
  assert.equal(costLine({ ...issuing, credits: 0 }), "");
  assert.equal(uploadProblem({ name: "a.pdf", type: "application/pdf", size: 2000000 }, issuing.max_file_bytes), "El archivo pasa de 1 MB.");
  assert.equal(missingField({ issuer_id: "" }, issuing), "Elige la empresa emisora.");
});
