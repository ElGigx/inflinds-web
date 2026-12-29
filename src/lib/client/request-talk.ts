import { fileLink, isWebLink, LIMITS, OTHER_TYPE, typedProblem, typedRequest, type Answers, type RequestType, type TypeList, type TypeQuestion } from "./request-types.ts";

export interface Talk {
  undecided: boolean;
  picked: string | null;
  answers: Record<string, Answers>;
  skipped: string[];
  message: string;
  noted: boolean;
  rival: string;
}

export type Ask = { kind: "which" } | { kind: "where" } | { kind: "type" } | { kind: "question"; question: TypeQuestion } | { kind: "note"; required: boolean } | { kind: "review" };

export interface Turn {
  id: string;
  asked: string;
  label: string;
  answer: string;
}

export const EMPTY_TALK: Talk = { undecided: false, picked: null, answers: {}, skipped: [], message: "", noted: false, rival: "" };

export function beginTalk(text: string, undecided: boolean): Talk {
  const message = text.trim();
  return { ...EMPTY_TALK, message, noted: message !== "", undecided: undecided && message !== "" };
}

export function started(talk: Talk): boolean {
  return talk.picked !== null || talk.message !== "";
}

export function rival(talk: Talk, text: string): Talk {
  return { ...talk, rival: text.trim() };
}

export function keepTalk(talk: Talk): Talk {
  return { ...talk, rival: "" };
}

export function swapTalk(talk: Talk): Talk {
  return beginTalk(talk.rival, true);
}

const typesOf = (list: TypeList): RequestType[] => (list.kind === "types" ? list.types : []);

export function pickedType(list: TypeList, talk: Talk): RequestType | null {
  return typesOf(list).find((type) => type.key === talk.picked) ?? null;
}

export function talkName(list: TypeList | null, talk: Talk): string {
  return (list && pickedType(list, talk)?.name) || talk.message.split("\n")[0] || "Sin terminar";
}

export function nextAsk(list: TypeList, talk: Talk): Ask {
  if (talk.rival) return { kind: "which" };
  if (talk.undecided) return { kind: "where" };
  const type = pickedType(list, talk);
  if (list.kind === "types" && !type) return { kind: "type" };
  if (type) {
    const given = talk.answers[type.key] ?? {};
    const question = type.questions.find((entry) => given[entry.key] === undefined && !talk.skipped.includes(`${type.key}.${entry.key}`));
    if (question) return { kind: "question", question };
  }
  const required = !type || type.key === OTHER_TYPE;
  if (required ? talk.message === "" : !talk.noted) return { kind: "note", required };
  return { kind: "review" };
}

export function askText(ask: Ask): string {
  if (ask.kind === "which") return "Tienes una solicitud a medias. ¿Cuál seguimos?";
  if (ask.kind === "where") return "¿Es un trabajo para hacer o una pregunta?";
  if (ask.kind === "type") return "¿Qué necesitas?";
  if (ask.kind === "question") return ask.question.required ? ask.question.label : `${ask.question.label} (opcional)`;
  if (ask.kind === "note") return ask.required ? "Cuéntanos qué necesitas." : "¿Algo más que debamos saber?";
  return "Así queda tu solicitud.";
}

export function askHint(ask: Ask): string {
  if (ask.kind === "question") return ask.question.kind === "url" ? "https://" : ask.question.kind === "file" ? "O pega un enlace" : ask.question.kind === "choice" ? "Elige o escríbela" : "Escribe tu respuesta";
  if (ask.kind === "note") return "Escribe tu respuesta";
  if (ask.kind === "which") return "Elige una de las dos";
  return ask.kind === "type" ? "O escríbelo aquí" : "Agrega algo más";
}

export function askLimit(ask: Ask): number {
  return ask.kind === "question" ? LIMITS.answer : LIMITS.message;
}

export function giveAnswer(talk: Talk, question: TypeQuestion, value: string | File): Talk {
  if (talk.picked === null) return talk;
  return { ...talk, answers: { ...talk.answers, [talk.picked]: { ...talk.answers[talk.picked], [question.key]: value } } };
}

export function skip(talk: Talk, ask: Ask): Talk {
  if (ask.kind === "note" && !ask.required) return { ...talk, noted: true };
  return ask.kind === "question" && !ask.question.required ? { ...talk, skipped: [...talk.skipped, `${talk.picked}.${ask.question.key}`] } : talk;
}

const joined = (first: string, second: string) => [first, second].filter(Boolean).join("\n");
const same = (first: string, second: string) => first.localeCompare(second, "es", { sensitivity: "base" }) === 0;

export function sayText(list: TypeList, talk: Talk, ask: Ask, raw: string): { talk: Talk; problem?: undefined } | { talk?: undefined; problem: string } {
  const text = raw.trim();
  if (ask.kind === "which") return { problem: "Elige cuál seguimos." };
  if (text === "") return { problem: "Escribe tu respuesta." };
  if (ask.kind === "question") {
    const { question } = ask;
    if (question.kind === "choice") {
      const option = question.options.find((entry) => same(entry, text));
      return option ? { talk: giveAnswer(talk, question, option) } : { problem: "Elige una de las opciones." };
    }
    if (question.kind === "file") {
      const link = fileLink(text);
      return link ? { talk: giveAnswer(talk, question, link) } : { problem: "Sube un archivo o pega un enlace completo, empezando por https://" };
    }
    if (question.kind === "url" && !isWebLink(text)) return { problem: "Pega un enlace completo, empezando por https://" };
    return { talk: giveAnswer(talk, question, text) };
  }
  if (ask.kind === "type") {
    const type = typesOf(list).find((entry) => same(entry.name, text));
    if (type) return { talk: { ...talk, picked: type.key } };
  }
  const message = joined(talk.message, text);
  if (message.length > LIMITS.message) return { problem: `Acorta el texto: caben ${LIMITS.message} letras.` };
  return { talk: { ...talk, message, noted: true } };
}

const shown = (value: string | File) => (typeof value === "string" ? value : value.name);

export function turns(list: TypeList, talk: Talk): Turn[] {
  const type = pickedType(list, talk);
  const rows: Turn[] = [];
  if (type) rows.push({ id: "type", asked: askText({ kind: "type" }), label: "Qué necesitas", answer: type.name });
  for (const question of type?.questions ?? []) {
    const value = talk.answers[type?.key ?? ""]?.[question.key];
    const row = { id: `question.${question.key}`, asked: question.label, label: question.label };
    if (value !== undefined) rows.push({ ...row, answer: shown(value) });
    else if (talk.skipped.includes(`${type?.key}.${question.key}`)) rows.push({ ...row, answer: "Sin respuesta" });
  }
  const required = !type || type.key === OTHER_TYPE;
  const note = { id: "note", asked: askText({ kind: "note", required }), label: "Detalle" };
  if (talk.message) rows.push({ ...note, answer: talk.message });
  else if (talk.noted && !required) rows.push({ ...note, answer: "Nada más" });
  return rows;
}

export function reopen(talk: Talk, id: string): { talk: Talk; text: string } {
  if (id === "type") return { talk: { ...talk, picked: null }, text: "" };
  if (id === "note") return { talk: { ...talk, message: "", noted: false }, text: talk.message };
  const key = id.replace(/^question\./, "");
  const picked = talk.picked ?? "";
  const given = { ...talk.answers[picked] };
  const value = given[key];
  delete given[key];
  return { talk: { ...talk, answers: { ...talk.answers, [picked]: given }, skipped: talk.skipped.filter((entry) => entry !== `${picked}.${key}`) }, text: typeof value === "string" ? value : "" };
}

export function talkProblem(list: TypeList, talk: Talk): string | null {
  const type = pickedType(list, talk);
  if (type) return typedProblem(type, talk.answers[type.key] ?? {}, talk.message);
  return talk.message ? null : "Cuéntanos qué necesitas.";
}

export function talkBody(list: TypeList, talk: Talk): FormData | Record<string, unknown> {
  const type = pickedType(list, talk);
  if (type) return typedRequest(type, talk.answers[type.key] ?? {}, talk.message);
  return { title: talk.message.split("\n")[0].slice(0, 80).trim(), message: talk.message };
}
