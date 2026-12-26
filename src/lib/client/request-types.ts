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
  priceLabel: string | null;
  questions: TypeQuestion[];
}

export type Answers = Record<string, string | File>;

export const REQUEST_TYPES_PATH = process.env.NEXT_PUBLIC_CLIENT_REQUEST_TYPES_PATH ?? "";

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
        priceLabel: typeof row.price_label === "string" ? row.price_label : null,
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

export async function loadRequestTypes(get: (path: string) => Promise<unknown>, base: string, path = REQUEST_TYPES_PATH): Promise<RequestType[] | null> {
  if (path === "") return null;
  try {
    return parseRequestTypes(await get(`${base}/${path}`));
  } catch {
    return null;
  }
}

export function missingAnswer(type: RequestType, answers: Answers): TypeQuestion | null {
  return (
    type.questions.find((q) => {
      const value = answers[q.key];
      return q.required && (value === undefined || (typeof value === "string" && value.trim() === ""));
    }) ?? null
  );
}

export function typedRequest(type: RequestType, answers: Answers, detail: string): FormData {
  const lines: string[] = [];
  const form = new FormData();
  form.append("type", type.key);
  form.append("title", type.name);
  for (const question of type.questions) {
    const value = answers[question.key];
    if (value === undefined || value === "") continue;
    if (typeof value === "string") {
      lines.push(`${question.label}: ${value.trim()}`);
      form.append(`answers[${question.key}]`, value.trim());
    } else {
      lines.push(`${question.label}: ${value.name}`);
      form.append(`files[${question.key}]`, value);
    }
  }
  if (detail.trim() !== "") lines.push(detail.trim());
  form.append("message", lines.join("\n").slice(0, 4000) || type.name);
  return form;
}
