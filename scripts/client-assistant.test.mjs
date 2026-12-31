import assert from "node:assert/strict";
import { test } from "node:test";
import { assistantError, assistantMode, clock, dictationNote, readAssistant, readTurn } from "../src/lib/client/assistant.ts";

const on = { available: true, name: "Merez", voice: true, balance: 120 };

test("without the server field the assistant stays off", () => {
  for (const value of [undefined, null, "yes", {}, { available: false, balance: 9 }, { available: "true", balance: 9 }, { available: true }, { available: true, balance: "9" }]) {
    assert.equal(readAssistant(value), null, JSON.stringify(value));
    assert.equal(assistantMode(readAssistant(value)), "off");
  }
});

test("balance decides between talking and searching", () => {
  assert.equal(assistantMode(readAssistant(on)), "talk");
  assert.equal(assistantMode(readAssistant({ ...on, balance: 0 })), "empty");
  assert.equal(assistantMode(readAssistant({ ...on, balance: -3 })), "empty");
});

test("the assistant is never called by the internal agent name", () => {
  assert.equal(readAssistant({ ...on, name: "Castor" }).name, "Merez");
  assert.equal(readAssistant({ ...on, name: "" }).name, "Merez");
  assert.equal(readAssistant({ ...on, voice: undefined }).voice, false);
});

test("a top up address is only taken over https", () => {
  assert.equal(readAssistant({ ...on, topup_url: "javascript:alert(1)" }).topup, null);
  assert.equal(readAssistant({ ...on, topup_url: "https://pay.example.test/x" }).topup, "https://pay.example.test/x");
});

test("a reply keeps only well formed cards", () => {
  const turn = readTurn({ reply: "Listo", conversation_id: "c1", balance: 100, transcript: "Hola", voice: { seconds: 7 }, documents: [{ id: 3, title: "Contrato" }, { id: "../x", title: "No" }], proposals: [{ id: 9, title: "Cambiar horario", summary: "De 8 a 6", status: "pending" }, { title: "sin id" }] });
  assert.deepEqual(turn.documents, [{ id: 3, title: "Contrato", kind: "" }]);
  assert.deepEqual(turn.proposals, [{ id: 9, title: "Cambiar horario", summary: "De 8 a 6", status: "pending" }]);
  assert.equal(turn.seconds, 7);
  assert.equal(turn.transcript, "Hola");
  assert.equal(readTurn({}), null);
});

test("errors speak plainly and never mention the server", () => {
  assert.match(assistantError(402, {}), /saldo/i);
  assert.match(assistantError(429, { code: "speech_daily_cap" }), /límite/i);
  assert.match(assistantError(503, {}), /no está disponible/i);
  assert.equal(clock(65), "1:05");
});

test("a document card keeps its type, date, state and the key that opens it", () => {
  const turn = readTurn({ reply: "Listo", documents: [{ id: 3, type: "quote", title: "COT-3", status: "confirmed", date: "2026-12-30", key: `quote-3-${"a".repeat(32)}` }, { id: 4, type: "article", title: "Entrada", key: "../x" }] });
  assert.deepEqual(turn.documents, [{ id: 3, title: "COT-3", kind: "quote", status: "Confirmada", date: "2026-12-30", key: `quote-3-${"a".repeat(32)}` }, { id: 4, title: "Entrada", kind: "article" }]);
});

test("the price of dictating shows only when the server sends one", () => {
  assert.equal(readAssistant(on).dictation, undefined);
  assert.equal(readAssistant({ ...on, voice_dictation: { credits_per_minute: 0 } }).dictation, undefined);
  assert.equal(readAssistant({ ...on, voice_dictation: { credits_per_minute: 2 } }).dictation, 2);
  assert.equal(dictationNote(1), "Dictar gasta 1 crédito por minuto.");
  assert.equal(dictationNote(2), "Dictar gasta 2 créditos por minuto.");
});
