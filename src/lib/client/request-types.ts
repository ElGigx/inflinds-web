export interface TypeQuestion {
  key: string;
  label: string;
  kind: "text" | "choice" | "file" | "url";
  options: string[];
  required: boolean;
}

export interface RequestType {
  key: string;
  name: string;
  summary: string;
  priceCop: number | null;
  category: string | null;
  questions: TypeQuestion[];
}

export type Answers = Record<string, string | File>;

export type TypeList = { kind: "types"; types: RequestType[] } | { kind: "absent" } | { kind: "failed" };

export const OTHER_TYPE = "other";
export const LIMITS = { title: 160, message: 4000, answer: 2000, fileBytes: 1536 * 1024 };
export const FILE_ACCEPT = ".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png";

const KINDS = ["text", "choice", "file", "url"];

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

export function parseRequestTypes(payload: unknown): RequestType[] | null {
  const rows = record(payload).types;
  if (!Array.isArray(rows)) return null;
  const types = rows.flatMap((raw) => {
    const row = record(raw);
    if (typeof row.key !== "string" || typeof row.name !== "string") return [];
    const questions = (Array.isArray(row.questions) ? row.questions : []).map((entry) => record(entry));
    if (questions.some((q) => typeof q.key !== "string" || typeof q.label !== "string" || !KINDS.includes(String(q.kind)))) return [];
    return [
      {
        key: row.key,
        name: row.name,
        summary: typeof row.summary === "string" ? row.summary : "",
        priceCop: row.pricing === "fixed" && typeof row.price_cop === "number" ? row.price_cop : null,
        category: typeof row.category === "string" ? row.category : null,
        questions: questions.map((q) => ({
          key: String(q.key),
          label: String(q.label),
          kind: q.kind as TypeQuestion["kind"],
          options: Array.isArray(q.options) ? q.options.filter((o): o is string => typeof o === "string") : [],
          required: q.required === true,
        })),
      },
    ];
  });
  return types.length > 0 ? types : null;
}

export async function loadRequestTypes(get: (path: string) => Promise<unknown>, base: string): Promise<TypeList> {
  try {
    const types = parseRequestTypes(await get(`${base}/request-types`));
    return types ? { kind: "types", types } : { kind: "failed" };
  } catch (error) {
    const status = record(error).status;
    if (status === 401) throw error;
    return status === 404 ? { kind: "absent" } : { kind: "failed" };
  }
}

export function fileProblem(file: File): string | null {
  if (!/\.(pdf|jpe?g|png)$/i.test(file.name) || (file.type !== "" && !["application/pdf", "image/jpeg", "image/png"].includes(file.type))) return "Sube un PDF o una imagen JPG o PNG.";
  return file.size > LIMITS.fileBytes ? "El archivo pesa más de 1,5 MB. Sube uno más liviano." : null;
}

export function isWebLink(value: string): boolean {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

export function typedProblem(type: RequestType, answers: Answers, message: string): string | null {
  for (const question of type.questions) {
    const value = answers[question.key];
    if (value === undefined || (typeof value === "string" && value.trim() === "")) {
      if (question.required) return `Falta responder: ${question.label}`;
      continue;
    }
    if (typeof value !== "string") {
      const problem = fileProblem(value);
      if (problem) return `${question.label}: ${problem}`;
    } else if ((question.kind === "url" || question.kind === "file") && !isWebLink(value.trim())) {
      return `Pega un enlace completo en «${question.label}», empezando por https://`;
    }
  }
  if (type.key === OTHER_TYPE && message.trim() === "") return "Cuéntanos qué necesitas.";
  return spoken(type, answers, message).length > LIMITS.message ? `Acorta el texto: caben ${LIMITS.message} letras.` : null;
}

function linked(question: TypeQuestion, value: string | File | undefined): value is string {
  return question.kind === "file" && typeof value === "string" && value.trim() !== "";
}

export function withoutFile(type: RequestType, answers: Answers): boolean {
  return type.questions.some((question) => question.required && linked(question, answers[question.key]));
}

function spoken(type: RequestType, answers: Answers, message: string): string {
  const whole = withoutFile(type, answers);
  const lines = type.questions.flatMap((question) => {
    const value = answers[question.key];
    if (value === undefined || (!whole && !linked(question, value))) return [];
    const text = typeof value === "string" ? value.trim() : value.name;
    return text ? [`${question.label}: ${text}`] : [];
  });
  return [...lines, message.trim()].filter(Boolean).join("\n");
}

export function typedRequest(type: RequestType, answers: Answers, message: string): FormData | Record<string, unknown> {
  const note = spoken(type, answers, message);
  if (withoutFile(type, answers)) return { type: OTHER_TYPE, title: type.name.slice(0, LIMITS.title), message: note };
  const text: Record<string, string> = {};
  const files: [string, File][] = [];
  for (const question of type.questions) {
    const value = answers[question.key];
    if (value === undefined) continue;
    if (typeof value !== "string") files.push([question.key, value]);
    else if (question.kind !== "file" && value.trim() !== "") text[question.key] = value.trim();
  }
  if (files.length === 0) return { type: type.key, ...(note ? { message: note } : {}), ...(Object.keys(text).length ? { answers: text } : {}) };
  const form = new FormData();
  form.append("type", type.key);
  if (note) form.append("message", note);
  for (const [key, value] of Object.entries(text)) form.append(`answers[${key}]`, value);
  for (const [key, file] of files) form.append(`files[${key}]`, file);
  return form;
}
