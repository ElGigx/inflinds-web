import { certificateProblem, missingField, uploadProblem, type Certificate, type Draft, type FileRoom, type Issuing } from "./certificates.ts";

export const BATCH_LIMIT = 20;

export type RowState = "ready" | "sending" | "done" | "failed" | "unsure";

export interface BatchRow extends Draft {
  key: string;
  file: File;
  state: RowState;
  error: string;
  duplicate?: boolean;
  confirm?: boolean;
}

export const confirmDuplicate = (rows: BatchRow[], key: string): BatchRow[] => rows.map((row) => (row.key === key ? { ...row, state: "ready", error: "", duplicate: false, confirm: true } : row));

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

export function pasteSheet(rows: BatchRow[], text: string): { rows: BatchRow[]; filled: number; badDates: number } {
  const lines = text
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line) => line.split(line.includes("\t") ? "\t" : line.includes(";") ? ";" : ",").map((cell) => cell.trim()));
  if (lines.length && /^(archivo|documento|numero|cedula)/.test(plain(lines[0][0]))) lines.shift();
  const names = new Map(rows.map((row) => [plain(row.file.name), row.key]));
  const byName = lines.some((cells) => names.has(plain(cells[0])));
  const open = rows.filter(editable);
  const patches = new Map<string, Partial<BatchRow>>();
  let badDates = 0;
  lines.forEach((cells, at) => {
    const key = byName ? names.get(plain(cells[0])) : open[at]?.key;
    if (!key) return;
    const [document_number, recipient_name, achievement_name, issued, expires] = byName ? cells.slice(1) : cells;
    const patch: Partial<BatchRow> = {};
    if (document_number) patch.document_number = document_number;
    if (recipient_name) patch.recipient_name = recipient_name;
    if (achievement_name) patch.achievement_name = achievement_name;
    for (const [field, value] of [["issued_at", issued], ["expires_at", expires]] as const) {
      if (!value) continue;
      const day = sheetDay(value);
      if (day) patch[field] = day;
      else badDates += 1;
    }
    patches.set(key, patch);
  });
  let filled = 0;
  const next = rows.map((row) => {
    const patch = patches.get(row.key);
    if (!patch || !editable(row)) return row;
    filled += 1;
    return { ...row, ...patch, state: "ready" as const, error: "" };
  });
  return { rows: next, filled, badDates };
}

export function applyShared(rows: BatchRow[], shared: Shared): BatchRow[] {
  const patch = Object.fromEntries(Object.entries(shared).filter(([, value]) => value)) as Shared;
  return rows.map((row) => (editable(row) ? { ...row, ...patch } : row));
}

export function rowProblem(row: BatchRow, issuing: Issuing | undefined): string | null {
  return certificateProblem(row) ?? missingField(row, issuing) ?? uploadProblem(row.file, issuing?.max_file_bytes);
}

const identity = (row: { document_number: string; achievement_name: string; issued_at: string | null }) => [plain(row.document_number), plain(row.achievement_name), row.issued_at?.slice(0, 10) ?? ""].join("|");

export function repeated(rows: BatchRow[], saved: Certificate[]): Map<string, string> {
  const found = new Map<string, string>();
  const before = new Set(saved.map(identity));
  const seen = new Set<string>();
  for (const row of unsent(rows)) {
    if (!row.document_number.trim() || !row.achievement_name.trim()) continue;
    const mark = identity(row);
    if (before.has(mark)) found.set(row.key, "Ya hay un certificado con este documento, certificación y fecha.");
    else if (seen.has(mark)) found.set(row.key, "Está repetido en esta tanda.");
    seen.add(mark);
  }
  return found;
}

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
  return { state: "failed", stop: status === 401 || status === 402 || status === 429 };
}
