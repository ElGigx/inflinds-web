import { parseDay } from "./rules.ts";

export interface Certificate {
  id: number;
  source: "uploaded" | "issued";
  document_number: string;
  recipient_name: string;
  achievement_name: string;
  issuer: { id: number; name: string; nit: string | null } | null;
  issued_at: string | null;
  expires_at: string | null;
  access_code?: string | null;
  file_url?: string | null;
  file_download_url?: string | null;
}

export interface Permit {
  can?: { create: boolean; edit: boolean; upload?: boolean };
  reason?: string | null;
}

export interface FileRoom {
  used_bytes: number;
  limit_bytes: number | null;
}

export interface CertificatePage extends Permit {
  data: Certificate[];
  counts: { valid: number; expiring: number; expired: number };
  storage?: FileRoom;
  issuing?: Issuing;
}

export interface Issuing {
  credits: number;
  max_file_bytes: number;
  required: string[];
}

export interface Dues {
  expiring_soon: Certificate[];
  expired: Certificate[];
}

export interface Company {
  id: number;
  name: string;
  nit: string | null;
  certificates_count?: number;
}

export interface CompanyPage extends Permit {
  data: Company[];
}

export type CertificateStatus = "valid" | "expiring" | "expired";

export interface Draft {
  source: "uploaded" | "issued";
  document_number: string;
  recipient_name: string;
  achievement_name: string;
  issuer_id: string;
  issued_at: string;
  expires_at: string;
}

const MONTHS = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const ACCEPTED = ["application/pdf", "image/jpeg", "image/png", "image/webp"];

export function shortDay(value: string | null | undefined): string {
  const date = parseDay(value?.slice(0, 10));
  return date ? `${date.getDate()} ${MONTHS[date.getMonth()]} ${date.getFullYear()}` : "";
}

export function statusOf(id: number, dues: Dues | null): CertificateStatus {
  if (dues?.expired.some((row) => row.id === id)) return "expired";
  return dues?.expiring_soon.some((row) => row.id === id) ? "expiring" : "valid";
}

export function certificateViews(counts: CertificatePage["counts"]): { key: string; label: string; count: number }[] {
  return [
    { key: "", label: "Todos", count: counts.valid + counts.expiring + counts.expired },
    { key: "valid", label: "Vigentes", count: counts.valid },
    { key: "expiring", label: "Por vencer", count: counts.expiring },
    { key: "expired", label: "Vencidos", count: counts.expired },
  ];
}

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function matchCertificates(rows: Certificate[], text: string): Certificate[] {
  const wanted = plain(text.trim());
  if (!wanted) return rows;
  return rows.filter((row) => plain(`${row.recipient_name} ${row.document_number} ${row.achievement_name} ${row.access_code ?? ""} ${row.issuer?.name ?? ""}`).includes(wanted));
}

export function dueRows(dues: Dues | null): { row: Certificate; late: boolean }[] {
  if (!dues) return [];
  return [...dues.expired.map((row) => ({ row, late: true })), ...dues.expiring_soon.map((row) => ({ row, late: false }))];
}

export function expiryLine(expires: string | null | undefined, status: CertificateStatus): { text: string; late: boolean; strong: boolean } {
  if (!expires) return { text: "Sin vencimiento", late: false, strong: false };
  const late = status === "expired";
  return { text: `${late ? "Venció" : "Vence"} ${shortDay(expires)}`, late, strong: status !== "valid" };
}

export function costLine(issuing: Issuing | undefined): string {
  if (!issuing) return "Guardarlo puede gastar créditos del negocio.";
  if (issuing.credits <= 0) return "";
  return `Guardarlo gasta ${issuing.credits} ${issuing.credits === 1 ? "crédito" : "créditos"} del negocio.`;
}

export function missingField(draft: Draft, issuing: Issuing | undefined): string | null {
  if (issuing?.required.includes("issuer_id") && !draft.issuer_id) return "Elige la empresa emisora.";
  return issuing?.required.includes("expires_at") && !draft.expires_at ? "Escribe la fecha de vencimiento." : null;
}

export function certificateProblem(draft: Draft): string | null {
  if (!draft.document_number.trim()) return "Escribe el número de documento.";
  if (!draft.recipient_name.trim()) return "Escribe el nombre de la persona.";
  if (!draft.achievement_name.trim()) return "Escribe la certificación.";
  if (!draft.issued_at) return "Escribe la fecha de expedición.";
  return draft.expires_at && draft.expires_at < draft.issued_at ? "El vencimiento no puede ser antes de la expedición." : null;
}

export function certificateBody(draft: Draft) {
  return {
    document_number: draft.document_number.trim(),
    recipient_name: draft.recipient_name.trim(),
    achievement_name: draft.achievement_name.trim(),
    issuer_id: draft.issuer_id ? Number(draft.issuer_id) : null,
    issued_at: draft.issued_at,
    expires_at: draft.expires_at || null,
  };
}

export function draftOf(row: Certificate | null, today: string, source: Draft["source"] = "uploaded"): Draft {
  return {
    source: row?.source ?? source,
    document_number: row?.document_number ?? "",
    recipient_name: row?.recipient_name ?? "",
    achievement_name: row?.achievement_name ?? "",
    issuer_id: row?.issuer ? String(row.issuer.id) : "",
    issued_at: row?.issued_at?.slice(0, 10) ?? today,
    expires_at: row?.expires_at?.slice(0, 10) ?? "",
  };
}

export function uploadProblem(file: { name: string; type: string; size?: number }, maxBytes = 0): string | null {
  if (!ACCEPTED.includes(file.type)) return "Sube un PDF o una foto (JPG, PNG o WebP).";
  return maxBytes > 0 && (file.size ?? 0) > maxBytes ? `El archivo pasa de ${Math.floor(maxBytes / 1048576)} MB.` : null;
}

function fileSize(bytes: number): string {
  const [size, unit] = bytes >= 1073741824 ? [bytes / 1073741824, "GB"] : bytes >= 1048576 ? [bytes / 1048576, "MB"] : [bytes > 0 ? Math.max(1, bytes / 1024) : 0, "KB"];
  return `${new Intl.NumberFormat("es-CO", { maximumFractionDigits: 1 }).format(size)} ${unit}`;
}

export function roomLeft(room: FileRoom | undefined): string {
  if (!room || room.limit_bytes === null) return "";
  const left = room.limit_bytes - room.used_bytes;
  return left <= 0 ? "No queda espacio para archivos" : `Quedan ${fileSize(left)} para archivos`;
}

export function roomUsed(room: FileRoom | undefined): { text: string; share: number | null } | null {
  if (!room) return null;
  if (room.limit_bytes === null) return { text: `Espacio usado: ${fileSize(room.used_bytes)}`, share: null };
  const full = room.used_bytes >= room.limit_bytes;
  return { text: `Espacio usado: ${fileSize(room.used_bytes)} de ${fileSize(room.limit_bytes)}${full ? ". No queda espacio para archivos" : ""}`, share: full ? 100 : Math.round((room.used_bytes / room.limit_bytes) * 100) };
}

export function byExpiry(rows: Certificate[], view: string): Certificate[] {
  if (view !== "expiring" && view !== "expired") return rows;
  const sorted = [...rows].sort((one, two) => (one.expires_at ?? "").localeCompare(two.expires_at ?? ""));
  return view === "expired" ? sorted.reverse() : sorted;
}

export function sameCertificate(rows: Certificate[], draft: Pick<Draft, "document_number" | "achievement_name" | "issued_at">): Certificate | undefined {
  return rows.find((row) => row.document_number === draft.document_number.trim() && row.achievement_name === draft.achievement_name.trim() && row.issued_at?.slice(0, 10) === draft.issued_at);
}
