export type PartKey = "home" | "customers" | "quotes" | "certificates" | "companies" | "inventory" | "service" | "requests" | "payments" | "chat";

export interface Part {
  key: PartKey;
  label: string;
  area?: string;
  group?: { key: string; label: string } | null;
  position: number;
}

export interface Guard {
  can?: { create: boolean; edit: boolean; share?: boolean };
  reason?: string | null;
  share_reason?: string | null;
}

export interface Customer {
  id: number;
  name: string | null;
  company: string | null;
  email: string | null;
  phone: string | null;
  created_at?: string | null;
  stage?: { id: number; name: string } | null;
  attended?: boolean;
  attended_at?: string | null;
  stages?: { id: number; name: string }[];
  form_data?: Record<string, unknown> | null;
  photos?: { id: number; name: string }[];
  documents?: { id: number; name: string }[];
  custom_fields?: Record<string, unknown> | null;
}

export interface CustomerPage extends Guard {
  data: Customer[];
  total: number;
  stages: { id: number; name: string; count: number }[];
  unattended: number;
}

export interface QuoteLine {
  product_id: number | null;
  description: string | null;
  quantity: number | string;
  unit_price: number | string;
  vat_rate?: number | string | null;
  subtotal?: number | string | null;
  lead_item_id?: number | null;
  fields?: unknown;
}

export interface Quote {
  id: number;
  lead_id?: number | null;
  number: string | null;
  status: string;
  customer_name: string | null;
  customer_company: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  subtotal: number | string | null;
  vat_amount: number | string | null;
  total: number | string | null;
  expires_at?: string | null;
  notes?: string | null;
  items?: QuoteLine[];
  pdf?: PdfCharge;
  pdf_short?: boolean;
}

export interface PdfCharge {
  credits: number;
  already_charged: boolean;
}

const owesPdf = (pdf: PdfCharge | undefined): pdf is PdfCharge => Boolean(pdf && !pdf.already_charged && pdf.credits > 0);
const creditsWord = (credits: number): string => `${credits} ${credits === 1 ? "crédito" : "créditos"}`;

export function pdfLabel(pdf: PdfCharge | undefined): string {
  return owesPdf(pdf) ? `PDF · ${creditsWord(pdf.credits)}` : "PDF";
}

export function pdfNote(pdf: PdfCharge | undefined, short: boolean | undefined): string {
  if (!owesPdf(pdf)) return "";
  const first = `El primer PDF gasta ${creditsWord(pdf.credits)} del negocio. Volver a abrirlo no cobra.`;
  return short ? `${first} El saldo no alcanza: lo que falte queda por pagar.` : first;
}

export interface QuotePage extends Guard {
  data: Quote[];
  total: number;
  counts: Record<string, number>;
  totals?: Record<string, number>;
}

export interface QuoteLink {
  id: number;
  status: string;
  recipient_name?: string | null;
  recipient_email?: string | null;
  requested_at?: string | null;
  expires_at?: string | null;
}

const LINK_STATUS: Record<string, string> = { pending: "Por responder", accepted: "Aceptada", declined: "Rechazada", expired: "Vencido", revoked: "Revocado" };

export function linkView(link: Pick<QuoteLink, "status">): { label: string; live: boolean } {
  return { label: LINK_STATUS[link.status] ?? link.status, live: link.status === "pending" };
}

export function quotesPath(base: string, view: string, text: string, size: number): string {
  const query = new URLSearchParams({ per_page: String(size) });
  if (view) query.set("status", view);
  if (text.trim()) query.set("q", text.trim());
  return `${base}/quotes?${query}`;
}

export interface Product {
  id: number;
  name: string;
  price: number;
  type: string;
}

export interface Line {
  product_id: number;
  name: string;
  price: number;
  quantity: string;
  unit: string;
  saved?: { description: string | null; vat_rate: number | string | null; lead_item_id: number | null };
}

const KNOWN: PartKey[] = ["home", "customers", "quotes", "certificates", "companies", "inventory", "service", "requests", "payments", "chat"];
const INSIDE_SERVICE = ["payments", "requests", "chat", "work"];

const TRADE = ["customers", "quotes", "certificates", "companies", "inventory"];

export function readParts(panel: unknown): Part[] | null {
  const held = panel as { parts?: unknown; available?: unknown } | null | undefined;
  if (!Array.isArray(held?.parts)) return null;
  const known = (rows: Part[]) => rows.filter((row) => row && KNOWN.includes(row.key) && typeof row.label === "string");
  const menu = known(held.parts as Part[]).sort((one, two) => (one.position ?? 0) - (two.position ?? 0));
  const beyond = known(Array.isArray(held.available) ? (held.available as Part[]) : []).filter((row) => TRADE.includes(row.key) && !menu.some((part) => part.key === row.key));
  return [...menu, ...beyond.map((row, at) => ({ ...row, position: menu.length + at + 1 }))];
}

export function activeKey(entries: { key: string }[], tab: string): string {
  if (entries.some((entry) => entry.key === tab)) return tab;
  return INSIDE_SERVICE.includes(tab) && entries.some((entry) => entry.key === "service") ? "service" : tab;
}

export function tabAllowed(entries: { key: string }[], tab: string): boolean {
  if (entries.some((entry) => entry.key === activeKey(entries, tab))) return true;
  return tab === "work" && entries.some((entry) => entry.key === "home") && entries.some((entry) => entry.key === "payments");
}

export function whatsappLink(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, "");
  if (phone.trim().startsWith("+")) return digits.length >= 10 ? `https://wa.me/${digits}` : null;
  if (digits.length === 12 && digits.startsWith("573")) return `https://wa.me/${digits}`;
  return digits.length === 10 && digits.startsWith("3") ? `https://wa.me/57${digits}` : null;
}

export function lineItems(lines: Line[]): Record<string, unknown>[] {
  return lines.map((line) => ({
    product_id: line.product_id,
    quantity: Number(line.quantity),
    ...(line.saved || (line.unit !== "" && Number(line.unit) !== line.price) ? { unit_price: Number(line.unit) } : {}),
    ...(line.saved?.description ? { description: line.saved.description } : {}),
    ...(line.saved?.vat_rate != null ? { vat_rate: Number(line.saved.vat_rate) } : {}),
    ...(line.saved?.lead_item_id ? { lead_item_id: line.saved.lead_item_id } : {}),
  }));
}

export function sumOf(rows: { total: number | string | null }[], count: number): number | null {
  return rows.length < count ? null : rows.reduce((sum, row) => sum + Number(row.total ?? 0), 0);
}

export const STATUS: Record<string, string> = { draft: "Borrador", confirmed: "Confirmada", sent: "Enviada", accepted: "Aceptada", rejected: "Rechazada" };

export function statusView(quote: { status: string; expires_at?: string | null }, today = new Date()): { label: string; late: boolean } {
  const open = quote.status === "confirmed" || quote.status === "sent";
  if (open && quote.expires_at && dayOf(quote.expires_at) < localDay(today)) return { label: "Venció", late: true };
  return { label: STATUS[quote.status] ?? quote.status, late: false };
}

export function dayOf(value: string): string {
  return value.slice(0, 10);
}

function localDay(date: Date): string {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
}

export function lineProblem(lines: Line[]): string | null {
  if (lines.length === 0) return "Agrega al menos un producto o servicio.";
  if (lines.some((line) => !(Number(line.quantity) > 0))) return "Revisa las cantidades.";
  return lines.some((line) => line.unit.trim() === "" || !(Number(line.unit) >= 0)) ? "Escribe el precio." : null;
}

export function refusalText(status: number, message: string): string {
  return status === 404 ? "No encontramos este registro. Puede que ya no exista." : message;
}

export function customerName(row: { name?: string | null; company?: string | null }): string {
  return row.name || row.company || "Sin nombre";
}

export function quoteName(row: { customer_name: string | null; customer_company: string | null }): string {
  return row.customer_name || row.customer_company || "Sin cliente";
}

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function matchQuotes(rows: Quote[], text: string): Quote[] {
  const wanted = plain(text.trim());
  return wanted ? rows.filter((row) => plain(`${row.number ?? ""} ${row.customer_name ?? ""} ${row.customer_company ?? ""}`).includes(wanted)) : [];
}

export function showPrice(raw: string): string {
  const [whole, decimals] = raw.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return decimals === undefined ? grouped : `${grouped},${decimals}`;
}

export function readPrice(typed: string, pasted = false): string {
  const text = pasted && /^\s*\d+\.\d{1,2}\s*$/.test(typed) ? typed.replace(".", ",") : typed;
  const [whole, ...rest] = text.replace(/[^\d,]/g, "").split(",");
  return rest.length === 0 ? whole : `${whole}.${rest.join("").slice(0, 2)}`;
}

const CAPTURE_LABELS: Record<string, string> = {
  service: "Tipo de trabajo",
  place: "Barrio o municipio",
  measurements: "Medidas",
  message: "Descripción",
  attachments_count: "Archivos adjuntos",
  whatsapp: "Otro WhatsApp",
};

const CAPTURE_HIDDEN = /^(utm_|gclid|fbclid|consent|autoriza|channel|campaign|service_slug$|phone_is_whatsapp$)/i;

function answerText(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number") return String(value);
  if (Array.isArray(value)) return value.map(answerText).filter(Boolean).join(", ");
  return "";
}

export const ATTACHED = "Archivos adjuntos";

export function customerAnswers(customer: Pick<Customer, "form_data" | "custom_fields">): [string, string][] {
  const entries = Object.entries({ ...customer.form_data, ...customer.custom_fields }).filter(([key]) => !CAPTURE_HIDDEN.test(key));
  const rank = Object.keys(CAPTURE_LABELS);
  const place = (key: string) => (rank.includes(key) ? rank.indexOf(key) : rank.length);
  return entries
    .sort(([one], [other]) => place(one) - place(other))
    .map(([key, value]): [string, string] => [CAPTURE_LABELS[key] ?? key.replace(/_/g, " ").replace(/^./, (first) => first.toUpperCase()), answerText(value)])
    .filter(([, value]) => value !== "" && value !== "0");
}
