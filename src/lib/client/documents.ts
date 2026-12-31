import type { Document } from "./assistant";

export const LARGE_FILE = 8 * 1024 * 1024;
export const underDocument = (): boolean => document.querySelector("dialog.doc-view[open]") !== null;

const KINDS: Record<string, string> = { quote: "Cotización", certificate: "Certificado" };
const ALL: Record<string, { counted: string; open: string }> = { quote: { counted: "Ver las", open: "Ver todas" }, certificate: { counted: "Ver los", open: "Ver todos" } };
const SHOWN = 3;
const SENT_AT_MOST = 8;

const month = new Intl.DateTimeFormat("es-CO", { month: "short", timeZone: "UTC" });
const business = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: "America/Bogota" });
const pesos = new Intl.NumberFormat("es-CO", { maximumFractionDigits: 0 });

export const businessDay = (): string => business.format(new Date());

export function shortDay(date: string | undefined, today: string): string {
  if (!date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return "";
  const [year, , day] = date.split("-");
  const name = month.format(new Date(`${date}T00:00:00Z`)).replace(".", "");
  return [String(Number(day)), name, year === today.slice(0, 4) ? "" : year].filter(Boolean).join(" ");
}

export function cardLines(document: Document, repeat: { kind: boolean; status: boolean }, today: string): { title: string; lines: string[] } {
  const certificate = document.kind === "certificate" && Boolean(document.person);
  const who = certificate ? (document.course ?? "") : [document.customer, document.total === undefined ? "" : `$ ${pesos.format(document.total)}`].filter(Boolean).join(" · ");
  const expires = shortDay(document.expires, today);
  const when = certificate ? (expires ? `${document.state === "expired" ? "Venció" : "Vence"} ${expires}` : "Sin vencimiento") : shortDay(document.date, today);
  const rest = [repeat.kind ? (KINDS[document.kind] ?? "") : "", repeat.status ? (document.status ?? "") : "", when].filter(Boolean).join(" · ");
  return { title: certificate ? (document.person ?? document.title) : document.title, lines: [who, rest].filter(Boolean) };
}

export function shelf(documents: Document[]) {
  const first = documents[0];
  const mixed = { kind: documents.some((one) => one.kind !== first?.kind), status: documents.some((one) => one.state !== first?.state) };
  const words = first && !mixed.kind ? ALL[first.kind] : undefined;
  if (!words || documents.length <= SHOWN) return { shown: documents, more: null, mixed };
  const label = documents.length < SENT_AT_MOST ? `${words.counted} ${documents.length}` : words.open;
  const state = mixed.status || (first.kind === "certificate" && first.state !== "expired") ? "" : (first.state ?? "");
  return { shown: documents.slice(0, SHOWN), more: { label, kind: first.kind, state }, mixed };
}

export function fileSize(bytes: number): string {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`;
}
