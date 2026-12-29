import assert from "node:assert/strict";
import test from "node:test";
import { fitFile, fittedText, HEAVY_IMAGE, HEAVY_PDF } from "../src/lib/client/images.ts";
import { beginTalk, EMPTY_TALK, giveAnswer, nextAsk, reopen, sayText, skip, talkBody, talkProblem, turns } from "../src/lib/client/request-talk.ts";
import { LIMITS, parseRequestTypes } from "../src/lib/client/request-types.ts";
import { includedText, readIncluded } from "../src/lib/client/rules.ts";

const list = {
  kind: "types",
  types: parseRequestTypes({
    types: [
      { key: "study", name: "Estudio", category: "new_work", pricing: "quote", questions: [
        { key: "site", label: "Sitio", kind: "url", required: true },
        { key: "goal", label: "Meta", kind: "choice", options: ["Ventas", "Textos"], required: true },
        { key: "file", label: "Muestra", kind: "file", required: false },
      ] },
      { key: "menu", name: "Cambiar el menú", category: "adjustment", pricing: "quote", questions: [{ key: "pdf", label: "Menú", kind: "file", required: true }] },
      { key: "other", name: "Otra cosa", category: null, pricing: "quote", questions: [] },
    ],
  }),
};
const say = (talk, text) => {
  const reply = sayText(list, talk, nextAsk(list, talk), text);
  assert.equal(reply.problem, undefined);
  return reply.talk;
};

test("the request asks one thing at a time and ends in a review", () => {
  let talk = EMPTY_TALK;
  assert.equal(nextAsk(list, talk).kind, "type");
  talk = { ...talk, picked: "study" };
  assert.equal(nextAsk(list, talk).question.key, "site");
  assert.match(sayText(list, talk, nextAsk(list, talk), "mi sitio").problem, /enlace completo/);
  talk = say(talk, "https://a.test");
  assert.match(sayText(list, talk, nextAsk(list, talk), "Otra").problem, /opciones/);
  talk = say(talk, "ventas");
  talk = skip(talk, nextAsk(list, talk));
  assert.deepEqual(nextAsk(list, talk), { kind: "note", required: false });
  talk = skip(talk, nextAsk(list, talk));
  assert.equal(nextAsk(list, talk).kind, "review");
  assert.deepEqual(turns(list, talk).map((turn) => turn.answer), ["Estudio", "https://a.test", "Ventas", "Sin respuesta", "Nada más"]);
  assert.deepEqual(talkBody(list, talk), { type: "study", answers: { site: "https://a.test", goal: "Ventas" } });
});

test("a required question cannot be skipped", () => {
  const talk = { ...EMPTY_TALK, picked: "study" };
  assert.equal(skip(talk, nextAsk(list, talk)), talk);
});

test("text written before choosing decides between a work and the chat, and is not asked again", () => {
  let talk = beginTalk(" Se dañó el botón ", true);
  assert.equal(nextAsk(list, talk).kind, "where");
  talk = { ...talk, undecided: false };
  assert.equal(nextAsk(list, talk).kind, "type");
  talk = say(talk, "otra cosa");
  assert.equal(nextAsk(list, talk).kind, "review");
  assert.deepEqual(talkBody(list, talk), { type: "other", message: "Se dañó el botón" });
});

test("correcting one answer asks only that one again", () => {
  let talk = say(say({ ...EMPTY_TALK, picked: "study" }, "https://a.test"), "Ventas");
  talk = skip(skip(talk, nextAsk(list, talk)), { kind: "note", required: false });
  const back = reopen(talk, "question.site");
  assert.equal(back.text, "https://a.test");
  assert.equal(nextAsk(list, back.talk).question.key, "site");
  assert.equal(nextAsk(list, say(back.talk, "https://b.test")).kind, "review");
  const note = reopen(beginTalk("Hola", false), "note");
  assert.equal(note.text, "Hola");
});

test("without a list of types a plain request still goes out", () => {
  for (const kind of ["absent", "failed"]) {
    const talk = sayText({ kind }, EMPTY_TALK, nextAsk({ kind }, EMPTY_TALK), "Cambiar el horario\nDesde el lunes").talk;
    assert.equal(nextAsk({ kind }, talk).kind, "review");
    assert.deepEqual(talkBody({ kind }, talk), { title: "Cambiar el horario", message: "Cambiar el horario\nDesde el lunes" });
  }
});

test("a link in place of a file is never lost", () => {
  const study = list.types[0];
  let talk = say(say({ ...EMPTY_TALK, picked: "study" }, "https://a.test"), "Ventas");
  talk = giveAnswer(talk, study.questions[2], "https://files.test/a.pdf");
  assert.deepEqual(talkBody(list, talk), { type: "study", message: "Muestra: https://files.test/a.pdf", answers: { site: "https://a.test", goal: "Ventas", file: "https://files.test/a.pdf" } });
  const menu = say(say({ ...EMPTY_TALK, picked: "menu" }, "https://files.test/m.pdf"), "Gracias");
  assert.equal(talkProblem(list, menu), null);
  assert.deepEqual(talkBody(list, menu), { type: "menu", message: "Menú: https://files.test/m.pdf\nGracias", answers: { pdf: "https://files.test/m.pdf" } });
});

test("a text that would be cut is refused", () => {
  const talk = { ...say(say({ ...EMPTY_TALK, picked: "study" }, "https://a.test"), "Ventas"), message: "a".repeat(LIMITS.message), noted: true };
  assert.match(talkProblem(list, giveAnswer(talk, list.types[0].questions[2], "https://files.test/a.pdf")), /Acorta/);
});

test("what is left of the plan names a unit only when it is known", () => {
  const included = (over) => readIncluded({ included: { name: "Base", state: "active", limit: 2, used: 1, remaining: 1, ...over } });
  assert.doesNotMatch(includedText(included({})), /\d|periodo/);
  assert.equal(includedText(included({}), true), "Te queda 1 de 2 ajustes.");
  assert.equal(includedText(included({ unit: "medias horas" })), "Te queda 1 de 2 medias horas.");
  assert.equal(includedText(included({ limit: 4, remaining: 3 }), true), "Te quedan 3 de 4 ajustes.");
  assert.match(includedText(included({ state: "overdue" }), true), /vencido/);
});

const big = (name, type, size = LIMITS.fileBytes + 1) => new File([new Uint8Array(size)], name, { type });
const picture = (over = {}, calls = []) => async () => ({
  width: 4000,
  height: 3000,
  transparent: () => false,
  encode: async (edge, type, quality) => {
    calls.push([edge, type, quality]);
    return new Blob([new Uint8Array(edge > 1600 ? LIMITS.fileBytes + 5 : 900)], { type });
  },
  close: () => calls.push("closed"),
  ...over,
});

test("a heavy photo is made smaller until it fits", async () => {
  const calls = [];
  const result = await fitFile(big("foto.jpeg", "image/jpeg"), picture({}, calls));
  assert.equal(result.kind, "ready");
  assert.equal(result.file.name, "foto.jpg");
  assert.equal(result.file.type, "image/jpeg");
  assert.ok(result.file.size <= LIMITS.fileBytes);
  assert.deepEqual(calls.at(-2), [1600, "image/jpeg", 0.86]);
  assert.equal(calls.at(-1), "closed");
  assert.match(fittedText(result.from, result.file), /de 1,5 MB a 1 KB/);
});

test("a transparent logo stays a transparent image", async () => {
  const calls = [];
  const result = await fitFile(big("logo.png", "image/png"), picture({ transparent: () => true }, calls));
  assert.equal(result.file.type, "image/png");
  assert.equal(result.file.name, "logo.png");
  assert.ok(calls.filter(Array.isArray).every(([, type]) => type === "image/png"));
});

test("a light file is sent as it is and what cannot shrink offers a link", async () => {
  const never = async () => assert.fail("opened");
  const light = big("a.png", "image/png", 10);
  assert.deepEqual(await fitFile(light, never), { kind: "ready", file: light, from: null });
  assert.deepEqual(await fitFile(big("a.pdf", "application/pdf"), never), { kind: "refused", problem: HEAVY_PDF, linkable: true });
  assert.equal((await fitFile(big("a.gif", "image/gif"), never)).linkable, false);
  const stuck = await fitFile(big("a.png", "image/png"), picture({ transparent: () => true, encode: async (edge, type) => new Blob([new Uint8Array(LIMITS.fileBytes + 1)], { type }) }));
  assert.deepEqual(stuck, { kind: "refused", problem: HEAVY_IMAGE, linkable: true });
  assert.equal((await fitFile(big("a.jpg", "image/jpeg"), async () => { throw new Error("x"); })).linkable, true);
});
