import type { Wait } from "./projects.ts";
import type { ProjectSummary } from "./works.ts";

export interface Service {
  key: string;
  name: string;
  amount_cop: number;
  interval: string;
  status: string;
  next_on: string | null;
  kind?: string | null;
  area?: string | null;
}

export interface Pending {
  key: string;
  concept: string;
  amount_cop: number;
  due_on: string | null;
  overdue?: boolean;
  review?: { declared_at: string | null; reference: string | null } | null;
}

export interface Rail {
  rail: string;
  kind: string;
  key?: string | null;
  instructions?: string | null;
}

export interface Overview {
  extras?: { projects: boolean; loyalty: boolean };
  services: Service[];
  pending: Pending[];
  payment: { method: string; key: string | null; instructions: string | null } | null;
  payments?: Rail[];
  assistant?: unknown;
  panel?: unknown;
  can_pay_online?: boolean;
}

export interface PaymentRow {
  key: string;
  concept: string;
  amount_cop: number;
  paid_at: string | null;
  rail: string | null;
  receipt_id: number | null;
  receipt_number: string | null;
}

export interface Message {
  id: number;
  mine: boolean;
  system: boolean;
  body: string;
  created_at: string | null;
  attachment?: { id: number; name: string; mime: string; bytes: number };
}

export interface StartTerms {
  version: string;
  start_condition: string;
  credit_days: number | null;
  total_cents: number;
  charge_now_cents: number | null;
  payment_plan?: { mode: string; advance_cents: number | null; stages: { name: string; amount_cents: number }[] };
}

export interface ContactOffer {
  version: string;
  project: string;
  marketing: string;
}

export interface RequestRow {
  contact_authorization?: ContactOffer | null;
  id: number;
  title: string;
  kind: string;
  status: string;
  quoted_price_cop: number | null;
  quote_detail: string | null;
  has_quote_document: boolean;
  start_terms?: StartTerms | null;
  type?: { key: string; name: string } | null;
  answers?: { label: string; kind: string; value: string; file_id?: number | null }[];
  attention?: { category: string | null; handling: string | null; respond_by: string | null } | null;
  updated_at: string | null;
}

export interface Material {
  id: number;
  label: string;
  kind: "text" | "file" | "link";
  required: boolean;
  status: string;
  text: string | null;
  url: string | null;
  has_file: boolean;
  received_at?: string | null;
}

export interface StartPayment {
  method: string;
  checkout_url: string | null;
  transfer: { rail: string; key: string | null; qr_image: string | null; instructions: string | null; holder: string | null } | null;
}

export interface ProjectStart {
  id: number;
  quote_id: number;
  status: string;
  start_condition: string;
  next_step: { state: string; amount_cents: number; due_on?: string | null; reason?: string | null; payment?: StartPayment | null } | null;
  project: { id: number; number: string | null; name: string; status: string } | null;
  materials: Material[];
  summary?: ProjectSummary | null;
}

export interface LinkedService {
  service: string;
  name: string;
  domain: string;
}

export interface Product {
  key: string;
  name: string;
  href: string;
  logo: string;
}

export function money(value: number): string {
  return new Intl.NumberFormat("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 }).format(value);
}

export function fromCents(value: number): string {
  return money(value / 100);
}

export function parseDay(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDay(value: string | null | undefined, today = new Date()): string {
  const date = parseDay(value);
  if (!date) return "";
  return new Intl.DateTimeFormat("es-CO", { day: "numeric", month: "long", year: date.getFullYear() === today.getFullYear() ? undefined : "numeric" }).format(date);
}

export const INTERVALS: Record<string, string> = { monthly: "Mensual", quarterly: "Trimestral", yearly: "Anual" };

export function renewal(service: Service, today = new Date()): { text: string; late: boolean } {
  const every = INTERVALS[service.interval] ?? "";
  if (service.status === "paused") return { text: [every, "En pausa"].filter(Boolean).join(" · "), late: false };
  const due = parseDay(service.next_on);
  if (service.status !== "active" || !due) return { text: every, late: false };
  const late = due.getTime() < new Date(today.toDateString()).getTime();
  const verb = late ? "Venció el" : service.interval === "yearly" ? "Vence el" : "Renueva el";
  return { text: [every, `${verb} ${formatDay(service.next_on, today)}`].filter(Boolean).join(" · "), late };
}

export function isOverdue(item: Pending): boolean {
  return item.overdue === true && !item.review;
}

export function paymentState(item: Pending): "review" | "overdue" | "pending" {
  if (item.review) return "review";
  return isOverdue(item) ? "overdue" : "pending";
}

export function returnedPayment(status: string): "paid" | "review" | "waiting" | "unknown" {
  if (status === "paid" || status === "review") return status;
  return status === "pending" ? "waiting" : "unknown";
}

export function nextCharge(overview: Overview, today = new Date()): { on: string; amount: number } | null {
  const rows = overview.pending.filter((item) => !item.review && !item.overdue && item.due_on).map((item) => ({ on: item.due_on as string, amount: item.amount_cop }));
  if (rows.length === 0) {
    for (const service of overview.services) {
      if (service.status === "active" && service.next_on && !renewal(service, today).late) rows.push({ on: service.next_on, amount: service.amount_cop });
    }
  }
  if (rows.length === 0) return null;
  const on = rows.map((row) => row.on).sort()[0];
  return { on, amount: rows.filter((row) => row.on === on).reduce((sum, row) => sum + row.amount, 0) };
}

export function sumPending(items: Pending[]): number {
  return items.reduce((sum, item) => sum + item.amount_cop, 0);
}

export type NextAction =
  | { kind: "overdue"; items: Pending[] }
  | { kind: "proposal"; request: RequestRow }
  | { kind: "order"; start: ProjectStart }
  | { kind: "charge"; start: ProjectStart }
  | Wait
  | { kind: "due"; items: Pending[] }
  | { kind: "clear" };

export function missingMaterials(start: ProjectStart): number {
  return start.materials.filter((material) => material.required && material.status === "pending").length;
}

export function needsPurchaseOrder(start: ProjectStart): boolean {
  return start.next_step?.state === "purchase_order_needed" || start.next_step?.state === "purchase_order_rejected";
}

export function needsPayment(start: ProjectStart): boolean {
  return start.next_step?.state === "awaiting_payment" || start.next_step?.state === "charge_pending";
}

export function chooseSite(businesses: { site_id: number }[], current: number | null, paying: number | null): number | null {
  const listed = (id: number | null) => id !== null && businesses.some((business) => business.site_id === id);
  if (listed(current)) return current;
  return listed(paying) ? paying : (businesses[0]?.site_id ?? null);
}

export function quoteChanged(shown: RequestRow, fresh: RequestRow): boolean {
  const terms = (row: RequestRow) => (row.start_terms ? [row.start_terms.version, row.start_terms.total_cents, row.start_terms.charge_now_cents] : []);
  const facts = (row: RequestRow) => JSON.stringify([row.status, row.title, row.quoted_price_cop, row.quote_detail, row.has_quote_document, terms(row)]);
  return facts(shown) !== facts(fresh);
}

export function nextAction(overview: Overview, requests: RequestRow[], starts: ProjectStart[], waits: Wait[] = []): NextAction {
  const overdue = overview.pending.filter(isOverdue);
  if (overdue.length > 0) return { kind: "overdue", items: overdue };
  const quoted = requests.find((request) => request.status === "quoted");
  if (quoted) return { kind: "proposal", request: quoted };
  const order = starts.find(needsPurchaseOrder);
  if (order) return { kind: "order", start: order };
  const charge = starts.find(needsPayment);
  if (charge) return { kind: "charge", start: charge };
  const waiting = waits.find((wait) => wait.kind !== "materials") ?? waits[0];
  if (waiting) return waiting;
  const due = overview.pending.filter((item) => !item.review);
  return due.length > 0 ? { kind: "due", items: due } : { kind: "clear" };
}

export const REQUEST_STATUS: Record<string, string> = {
  requested: "Recibida",
  quoted: "Cotizada",
  accepted: "Aceptada",
  rejected: "No aceptada",
  done: "Terminada",
  cancelled: "Cancelada",
};

export function featureAbsent(status: number): boolean {
  return status === 404 || status === 403;
}

export function troubled(failure: { status: number } | null): boolean {
  return failure !== null && !featureAbsent(failure.status);
}

export const STEP_TEXT: Record<string, string> = {
  pending: "Estamos preparando tu arranque",
  credit_review: "Estamos revisando el crédito",
  purchase_order_needed: "Falta tu orden de compra",
  purchase_order_review: "Estamos revisando tu orden de compra",
  purchase_order_rejected: "Hay que corregir la orden de compra",
  awaiting_payment: "Empieza cuando se confirme el pago",
  charge_pending: "Hay un cobro por pagar",
  in_review: "Estamos revisando tu pago",
  received: "Pago recibido",
  started: "En marcha",
};

export function termLines(terms: StartTerms): string[] {
  const lines = [`Total: ${fromCents(terms.total_cents)}`];
  if (terms.charge_now_cents !== null && terms.charge_now_cents > 0) lines.push(`Se cobra al aceptar: ${fromCents(terms.charge_now_cents)}`);
  if (terms.start_condition === "payment") lines.push("El trabajo empieza cuando se confirma el pago.");
  if (terms.start_condition === "purchase_order") lines.push("El trabajo empieza cuando aprobemos tu orden de compra.");
  if (terms.start_condition === "credit") lines.push(terms.credit_days ? `Con crédito a ${terms.credit_days} días, sujeto a aprobación.` : "Con crédito, sujeto a aprobación.");
  for (const stage of terms.payment_plan?.stages ?? []) lines.push(`${stage.name}: ${fromCents(stage.amount_cents)}`);
  return lines;
}

export interface Included {
  unit: string | null;
  name: string;
  state: string;
  limit: number | null;
  used: number;
  remaining: number | null;
}

export function readIncluded(payload: unknown): Included | null {
  const row = (payload as { included?: Partial<Included> | null } | null)?.included;
  if (!row || typeof row.name !== "string" || typeof row.state !== "string") return null;
  const count = (value: unknown) => (typeof value === "number" ? value : null);
  return { unit: typeof row.unit === "string" && row.unit.trim() ? row.unit.trim() : null, name: row.name, state: row.state, limit: count(row.limit), used: count(row.used) ?? 0, remaining: count(row.remaining) };
}

export function includedText(included: Included, adjusting = false): string {
  if (included.state === "overdue") return "Tu plan tiene un cobro vencido. Al pagarlo vuelves a usar lo incluido.";
  if (included.limit === null || included.remaining === null) return "Los ajustes están incluidos en tu plan.";
  if (included.remaining === 0) return "Ya usaste lo incluido en este periodo. Lo que pidas ahora se cotiza antes de hacerlo.";
  const unit = included.unit ?? (adjusting ? "ajustes" : null);
  if (unit === null) return "Tu plan incluye ajustes y todavía te quedan.";
  return `Te ${included.remaining === 1 ? "queda" : "quedan"} ${included.remaining} de ${included.limit} ${unit}.`;
}

export function spendText(included: Included, units: number | null | undefined): string {
  if (!included.unit || typeof units !== "number" || included.remaining === null) return "";
  return units > included.remaining ? `Esta solicitud usa ${units}: te cotizamos antes de hacerla.` : `Esta solicitud usa ${units}.`;
}

const ZONE = "America/Bogota";

export function clockText(value: string): string {
  return new Intl.DateTimeFormat("es-CO", { timeZone: ZONE, hour: "numeric", minute: "2-digit", hour12: true }).format(new Date(value)).replace(/\s+/g, " ");
}

export function respondText(value: string | null | undefined, now = new Date()): string {
  const at = value ? new Date(value) : null;
  if (!at || Number.isNaN(at.getTime())) return "";
  if (at.getTime() <= now.getTime()) return "Ya debíamos haberte respondido. Escríbenos aquí y lo revisamos.";
  const dayOf = (date: Date) => new Intl.DateTimeFormat("en-CA", { timeZone: ZONE }).format(date);
  const time = clockText(at.toISOString());
  const date = new Intl.DateTimeFormat("es-CO", { timeZone: ZONE, weekday: "long", day: "numeric", month: "long" }).format(at).replace(",", "");
  const day = dayOf(at) === dayOf(now) ? "hoy" : dayOf(at) === dayOf(new Date(now.getTime() + 86400000)) ? "mañana" : `el ${date}`;
  return `Te respondemos ${day} antes de ${time.startsWith("1:") ? "la" : "las"} ${time}`;
}

const PRODUCTS: Record<string, { name: string; logo: string }> = {
  merez: { name: "Merez", logo: "/brand/products/merez.svg" },
  llevalo: { name: "Llévalo", logo: "/brand/products/llevalo.svg" },
  learn: { name: "Learn", logo: "/brand/products/learn.svg" },
};

export function products(linked: LinkedService[]): Product[] {
  return linked.flatMap((entry) => {
    const known = PRODUCTS[entry.service];
    if (!known || !/^[a-z0-9.-]+(:\d+)?$/i.test(entry.domain)) return [];
    return [{ key: entry.service, name: known.name, logo: known.logo, href: `https://${entry.domain}/` }];
  });
}

export function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "?"
  );
}

export function railLabel(rail: string | null): string {
  if (rail === "wompi") return "En línea";
  if (rail === "bre-b") return "Transferencia Bre-B";
  return rail === "manual" ? "Manual" : (rail ?? "");
}

export function takesTransfer(overview: Overview): boolean {
  if (!overview.can_pay_online) return true;
  return overview.payments ? overview.payments.some((rail) => rail.rail === "bre-b" && Boolean(rail.key)) : Boolean(overview.payment?.key);
}

export function howToPay(overview: Overview, provider: string): string {
  const lines: string[] = [];
  if (overview.payments) {
    for (const rail of overview.payments) {
      if (rail.rail === "bre-b" && rail.key) lines.push(`Por transferencia: Bre-B a la llave ${rail.key}${rail.instructions ? ` · ${rail.instructions}` : ""}. Después toca «Ya pagué» y ${provider} lo confirma.`);
    }
  } else if (overview.payment?.key) {
    lines.push(`Transfiere por Bre-B a la llave ${overview.payment.key}${overview.payment.instructions ? ` · ${overview.payment.instructions}` : ""}. Después toca «Ya pagué» y ${provider} lo confirma.`);
  }
  if (lines.length === 0 && overview.can_pay_online) return "";
  return lines.length > 0 ? lines.join(" ") : `Paga con el medio que acordaste con ${provider} y toca «Ya pagué»: le llega el aviso y lo confirma.`;
}

export interface Link {
  status: string;
  ended_at: string | null;
}

export function linkEnded(link: Link | null | undefined): boolean {
  return link?.status === "ended";
}

export function endedText(provider: string, endedAt: string | null): string {
  const when = endedAt && !Number.isNaN(Date.parse(endedAt)) ? ` el ${formatDay(endedAt)}` : "";
  return `Tu vínculo con ${provider} terminó${when}: aquí ves tus recibos y cotizaciones aceptadas, y pagas lo pendiente.`;
}

export function acceptedQuote(row: { status: string }): boolean {
  return row.status === "accepted" || row.status === "done";
}

export function capitalized(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
