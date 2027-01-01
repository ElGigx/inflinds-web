import { certificateProblem, missingField, uploadProblem, type Certificate, type Company, type Draft, type FileRoom, type Issuing } from "./certificates.ts";

export const BATCH_LIMIT = 20;

export type RowState = "ready" | "sending" | "done" | "failed" | "unsure";

export interface BatchRow extends Draft {
  key: string;
  file: File;
  state: RowState;
  error: string;
  duplicate?: boolean;
  confirm?: boolean;
  issues?: Issues;
  warn?: string;
  another?: boolean;
}

export const confirmDuplicate = (rows: BatchRow[], key: string): BatchRow[] => rows.map((row) => (row.key === key ? { ...row, state: "ready", error: "", duplicate: false, confirm: true } : row));

export type Issues = Partial<Record<"issued_at" | "expires_at" | "issuer_id" | "match", string>>;

export function settle(row: BatchRow, change: Partial<BatchRow>): BatchRow {
  const issues = { ...row.issues };
  for (const field of ["issued_at", "expires_at", "issuer_id"] as const) if (field in change) delete issues[field];
  if ("document_number" in change || "recipient_name" in change) delete issues.match;
  return { ...row, ...change, issues };
}

export type Shared = Partial<Pick<Draft, "achievement_name" | "issuer_id" | "issued_at" | "expires_at">>;

export function newRow(file: File, key: string, today: string): BatchRow {
  return { key, file, state: "ready", error: "", source: "uploaded", document_number: "", recipient_name: "", achievement_name: "", issuer_id: "", issued_at: today, expires_at: "" };
}

export const editable = (row: BatchRow) => row.state === "ready" || row.state === "failed";

export const unsent = (rows: BatchRow[]) => rows.filter((row) => row.state !== "done");

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();

export function sheetDay(text: string): string | null {
  const value = text.trim();
  const local = value.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  const iso = local ? `${local[3]}-${local[2].padStart(2, "0")}-${local[1].padStart(2, "0")}` : value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const date = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(iso) ? iso : null;
}

export interface Dropped {
  line: number;
  reason: string;
}

export interface SheetResult {
  rows: BatchRow[];
  filled: number;
  badDates: number;
  dropped: Dropped[];
}

type Column = "file" | "document_number" | "recipient_name" | "achievement_name" | "issued_at" | "expires_at" | "company";

const ORDER: Column[] = ["document_number", "recipient_name", "achievement_name", "issued_at", "expires_at", "company"];
const HEADINGS: [RegExp, Column][] = [
  [/^archivo/, "file"],
  [/^(documento|numero|cedula)/, "document_number"],
  [/^(nombre|persona)/, "recipient_name"],
  [/^(certificacion|certificado|curso)/, "achievement_name"],
  [/^(expedicion|fecha de expedicion|emitido)/, "issued_at"],
  [/^(vencimiento|fecha de vencimiento|vence)/, "expires_at"],
  [/^(empresa|emisora|nit)/, "company"],
];

export function sheetLines(text: string): { line: number; cells: string[] }[] {
  const source = text.replace(/^\uFEFF/, "");
  const head = source.split(/\r?\n/).find((row) => row.trim()) ?? "";
  const mark = head.includes("\t") ? "\t" : head.includes(";") ? ";" : ",";
  const found: { line: number; cells: string[] }[] = [];
  let cells: string[] = [];
  let cell = "";
  let quoted = false;
  let line = 1;
  let start = 1;
  const close = () => {
    cells.push(cell.trim());
    cell = "";
  };
  const end = () => {
    close();
    if (cells.some(Boolean)) found.push({ line: start, cells });
    cells = [];
  };
  for (let at = 0; at < source.length; at += 1) {
    const char = source[at];
    if (char === "\n") line += 1;
    if (quoted) {
      if (char !== '"') cell += char;
      else if (source[at + 1] === '"') {
        cell += '"';
        at += 1;
      } else quoted = false;
    } else if (char === '"' && !cell.trim()) {
      cell = "";
      quoted = true;
    } else if (char === mark) close();
    else if (char === "\n") {
      end();
      start = line;
    } else if (char !== "\r") cell += char;
  }
  end();
  return found;
}

export function sheetText(bytes: ArrayBuffer | Uint8Array): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

const digits = (value: string) => value.replace(/[^0-9]/g, "");

function companyOf(value: string, companies: Company[]): Company | undefined {
  const name = plain(value);
  const nit = digits(value);
  return companies.find((company) => plain(company.name) === name || (nit.length > 5 && digits(company.nit ?? "") === nit));
}

export function pasteSheet(rows: BatchRow[], text: string, companies: Company[] = []): SheetResult {
  const lines = sheetLines(text);
  const dropped: Dropped[] = [];
  let columns: (Column | undefined)[] | null = null;
  const titles = lines[0]?.cells ?? [];
  const titled = titles.map((title) => HEADINGS.find(([pattern]) => pattern.test(plain(title)))?.[1]);
  const known = titled.filter(Boolean).length;
  if (known > 1 || /^(archivo|documento|numero|cedula)$/.test(plain(titles[0] ?? ""))) {
    const heading = lines.shift()!;
    const filled = titles.filter(Boolean).length;
    const inOrder = [ORDER, ["file", ...ORDER] as Column[]].some((order) => filled === known && titled.slice(0, known).every((column, at) => column === order[at]));
    if (known > 1 && !inOrder) {
      columns = titled;
      titles.forEach((title, at) => {
        if (title && !titled[at]) dropped.push({ line: heading.line, reason: `No reconocimos la columna «${title}»: no se usó.` });
      });
    }
  }
  const names = new Map<string, string[]>();
  for (const row of rows) names.set(plain(row.file.name), [...(names.get(plain(row.file.name)) ?? []), row.key]);
  const byName = columns ? columns.includes("file") : lines.some(({ cells }) => names.has(plain(cells[0])));
  const order: (Column | undefined)[] = columns ?? (byName ? ["file", ...ORDER] : ORDER);
  const open = rows.filter(editable);
  const patches = new Map<string, Partial<BatchRow>>();
  let badDates = 0;
  lines.forEach(({ line, cells }, at) => {
    const values: Partial<Record<Column, string>> = {};
    order.forEach((column, index) => {
      if (column && cells[index] !== undefined) values[column] = cells[index];
    });
    const keys = byName ? names.get(plain(values.file ?? "")) : open[at] ? [open[at].key] : undefined;
    if (!keys) {
      dropped.push({ line, reason: byName ? `No hay un archivo llamado «${values.file ?? ""}».` : "Sobra: no hay un archivo para esta fila." });
      return;
    }
    if (patches.has(keys[0])) {
      patches.set(keys[0], { ...patches.get(keys[0]), issues: { ...patches.get(keys[0])?.issues, match: "La hoja trae dos filas para este archivo." } });
      dropped.push({ line, reason: `Segunda fila para «${values.file ?? ""}».` });
      return;
    }
    const issues: Issues = {};
    const warnings: string[] = [];
    const patch: Partial<BatchRow> = {};
    for (const field of ["document_number", "recipient_name", "achievement_name"] as const) if (values[field]) patch[field] = values[field];
    for (const [field, label] of [["issued_at", "expedición"], ["expires_at", "vencimiento"]] as const) {
      const value = values[field];
      if (!value) continue;
      const day = sheetDay(value);
      patch[field] = day ?? "";
      if (!day) {
        badDates += 1;
        issues[field] = `La fecha de ${label} «${value}» no se entendió: usa día/mes/año.`;
      }
    }
    if (!values.issued_at) warnings.push("missing-issue-date");
    if (values.company) {
      const company = companyOf(values.company, companies);
      patch.issuer_id = company ? String(company.id) : "";
      if (!company) issues.issuer_id = `No encontramos la empresa «${values.company}».`;
    }
    if (!byName) {
      if (lines.length !== open.length) issues.match = `La hoja trae ${lines.length} filas y hay ${open.length} archivos: no se sabe cuál es cuál.`;
      else warnings.push("Se llenó por el orden: comprueba que sea su archivo.");
    } else if (keys.length > 1) issues.match = "Hay dos archivos con este nombre.";
    patches.set(keys[0], { ...patch, issues, warn: warnings.join(" ") });
  });
  let filled = 0;
  const next = rows.map((row) => {
    const patch = patches.get(row.key);
    if (!patch || !editable(row)) return row;
    filled += 1;
    const issued = (patch.issued_at ?? row.issued_at).split("-").reverse().join("/");
    const warn = patch.warn?.replace("missing-issue-date", `La hoja no trae la expedición: queda ${issued}.`);
    return { ...row, ...patch, warn, state: "ready" as const, error: "", duplicate: false, another: false };
  });
  return { rows: next, filled, badDates, dropped };
}

export function applyShared(rows: BatchRow[], shared: Shared): BatchRow[] {
  const patch = Object.fromEntries(Object.entries(shared).filter(([, value]) => value)) as Shared;
  return rows.map((row) => (editable(row) ? settle(row, patch) : row));
}

export function rowProblem(row: BatchRow, issuing: Issuing | undefined): string | null {
  return Object.values(row.issues ?? {}).join(" ") || (certificateProblem(row) ?? lengthProblem(row) ?? missingField(row, issuing) ?? uploadProblem(row.file, issuing?.max_file_bytes));
}

function lengthProblem(row: BatchRow): string | null {
  const number = row.document_number.trim();
  if (/^\d+([.,]\d+)?e\+?\d+$/i.test(number)) return "La hoja cambió el número a notación científica: escríbelo completo.";
  if (number.length > 50) return "El número de documento pasa de 50 caracteres.";
  return row.recipient_name.trim().length > 255 || row.achievement_name.trim().length > 255 ? "El nombre o la certificación pasan de 255 caracteres." : null;
}

const identity = (row: { document_number: string; achievement_name: string; issued_at: string | null }) => [plain(row.document_number), plain(row.achievement_name), row.issued_at?.slice(0, 10) ?? ""].join("|");

export function repeated(rows: BatchRow[], saved: Certificate[]): Map<string, string> {
  const found = new Map<string, string>();
  const before = new Set(saved.map(identity));
  const seen = new Set<string>();
  for (const row of [...rows].sort((one, two) => Number(two.state === "done") - Number(one.state === "done"))) {
    if (!row.document_number.trim() || !row.achievement_name.trim()) continue;
    const mark = identity(row);
    if (row.state === "done") seen.add(mark);
    else if (before.has(mark)) found.set(row.key, "Ya hay un certificado con este documento, certificación y fecha.");
    else if (seen.has(mark)) found.set(row.key, "Está repetido en esta tanda.");
    seen.add(mark);
  }
  return found;
}

export type Level = "ready" | "warn" | "error";

export interface Verdict {
  row: BatchRow;
  level: Level;
  reason: string;
  repeat: boolean;
}

export function judge(rows: BatchRow[], saved: Certificate[], issuing: Issuing | undefined): Verdict[] {
  const repeats = repeated(rows, saved);
  return unsent(rows).map((row): Verdict => {
    if (!editable(row)) return { row, level: "warn", reason: "Sin confirmar: se reintenta tal como está, sin duplicar.", repeat: false };
    const problem = rowProblem(row, issuing);
    if (problem) return { row, level: "error", reason: problem, repeat: false };
    const repeat = repeats.get(row.key);
    if (repeat && !row.another) return { row, level: "error", reason: repeat, repeat: true };
    const reason = [repeat ? `${repeat} Lo incluiste.` : "", row.warn ?? ""].filter(Boolean).join(" ");
    return { row, level: reason ? "warn" : "ready", reason, repeat: false };
  });
}

export const sendable = (verdicts: Verdict[]) => verdicts.filter((verdict) => verdict.level !== "error").map((verdict) => verdict.row);

export function roomProblem(rows: BatchRow[], room: FileRoom | undefined): string | null {
  if (!room || room.limit_bytes === null) return null;
  const needed = unsent(rows).reduce((sum, row) => sum + row.file.size, 0);
  return needed > room.limit_bytes - room.used_bytes ? "Estos archivos no caben en el espacio que queda. Quita algunos o sube versiones más livianas." : null;
}

export function batchCost(rows: BatchRow[], issuing: Issuing | undefined): number | null {
  return issuing ? issuing.credits * unsent(rows).length : null;
}

export function failureKind(status: number, code: unknown): { state: "failed" | "unsure"; stop: boolean } {
  if (code === "charge_not_recorded") return { state: "failed", stop: true };
  if (status === 0 || status >= 500) return { state: "unsure", stop: true };
  return { state: "failed", stop: status === 401 || status === 402 || status === 403 || status === 429 };
}
