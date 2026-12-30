import type { Wait } from "./projects.ts";
import { formatDay, fromCents, money, needsPayment, needsPurchaseOrder, STEP_TEXT, type Overview, type Pending, type ProjectStart, type RequestRow, type Service } from "./rules.ts";

import type { Part } from "./work-parts.ts";

export type PanelTab = "today" | "home" | "work" | "payments" | "requests" | "chat" | "customers" | "quotes" | "certificates" | "companies" | "inventory" | "service";

export interface NavEntry {
  key: PanelTab;
  label: string;
  icon: "home" | "file" | "card" | "chat" | "people" | "money" | "work" | "sun" | "award" | "building" | "box";
  area?: string;
  group?: Group | null;
}

export interface Group {
  key: string;
  label: string;
}

export const BASE_ENTRIES: NavEntry[] = [
  { key: "home", label: "Inicio", icon: "home" },
  { key: "requests", label: "Solicitudes", icon: "file" },
  { key: "payments", label: "Pagos", icon: "card" },
  { key: "chat", label: "Chat", icon: "chat" },
];

export const ENDED_ENTRIES: NavEntry[] = [
  { key: "payments", label: "Pagos", icon: "card" },
  { key: "requests", label: "Cotizaciones", icon: "file" },
];

const ICONS: Record<string, NavEntry["icon"]> = { home: "home", requests: "file", payments: "card", chat: "chat", customers: "people", quotes: "money", certificates: "award", companies: "building", inventory: "box", service: "work" };

export function navEntries(state: { ready: boolean; ended: boolean; closed: boolean; parts?: Part[] | null }): NavEntry[] {
  if (!state.ready || state.closed) return [];
  if (state.ended) return ENDED_ENTRIES;
  if (!state.parts) return BASE_ENTRIES;
  const entries = state.parts.map((part): NavEntry => ({ key: part.key, label: part.label, icon: ICONS[part.key], ...(part.area ? { area: part.area } : {}), ...(part.group?.label ? { group: part.group } : {}) }));
  return entries.map((entry) => entry.key).join() === BASE_ENTRIES.map((entry) => entry.key).join() ? BASE_ENTRIES : entries;
}

export type Area = "publish" | "sell" | "run" | "none";
export type ServiceIcon = "globe" | "mail" | "shield" | "service";

const KINDS: Record<string, { area: Area; icon: ServiceIcon }> = {
  site: { area: "publish", icon: "globe" },
  domain: { area: "publish", icon: "globe" },
  mail: { area: "sell", icon: "mail" },
  maintenance: { area: "run", icon: "shield" },
};

export function serviceLook(service: Pick<Service, "kind" | "area">): { area: Area; icon: ServiceIcon } {
  const known = service.kind && Object.hasOwn(KINDS, service.kind) ? KINDS[service.kind] : null;
  const area = service.area === "publish" || service.area === "sell" || service.area === "run" ? service.area : (known?.area ?? "none");
  return { area, icon: known?.icon ?? "service" };
}

export type AttentionTarget = { kind: "payments" } | { kind: "request"; id: number } | { kind: "work"; id: number } | { kind: "certificates"; id: number };

export interface Attention {
  key: string;
  title: string;
  detail: string;
  late: boolean;
  target: AttentionTarget;
}

function payment(item: Pending): Attention {
  const late = item.overdue === true;
  const when = item.due_on ? `${late ? "Venció el" : "Vence el"} ${formatDay(item.due_on)}` : late ? "Vencido" : "Por pagar";
  return { key: `pay-${item.key}`, title: item.concept, detail: `${when} · ${money(item.amount_cop)}`, late, target: { kind: "payments" } };
}

export function attention(overview: Overview | null, requests: RequestRow[], starts: ProjectStart[], waits: Wait[] = []): Attention[] {
  const due = (overview?.pending ?? []).filter((item) => !item.review);
  const name = (start: ProjectStart) => start.project?.name ?? "Tu proyecto";
  return [
    ...due.filter((item) => item.overdue).map(payment),
    ...requests
      .filter((request) => request.status === "quoted")
      .map((request): Attention => ({ key: `request-${request.id}`, title: request.title, detail: ["Propuesta por aprobar", request.quoted_price_cop != null ? money(request.quoted_price_cop) : ""].filter(Boolean).join(" · "), late: false, target: { kind: "request", id: request.id } })),
    ...starts
      .filter((start) => needsPurchaseOrder(start) || needsPayment(start))
      .map((start): Attention => ({ key: `start-${start.id}`, title: name(start), detail: [STEP_TEXT[start.next_step?.state ?? ""] ?? "Falta un paso", needsPayment(start) ? fromCents(start.next_step?.amount_cents ?? 0) : ""].filter(Boolean).join(" · "), late: start.next_step?.state === "purchase_order_rejected", target: { kind: "work", id: start.id } })),
    ...waits.map((wait): Attention => ({
      key: `wait-${wait.start.id}-${wait.kind}`,
      title: name(wait.start),
      detail: wait.kind === "materials" ? "Falta material tuyo" : wait.kind === "review" ? `Revisa «${wait.stage.name}»` : `Valor por aprobar en «${wait.stage.name}»`,
      late: false,
      target: { kind: "work", id: wait.start.id },
    })),
    ...due.filter((item) => !item.overdue).map(payment),
  ];
}

export type RequestScope = "open" | "done" | "all";

const CLOSED = ["done", "rejected", "cancelled"];

export function inScope(row: Pick<RequestRow, "status">, scope: RequestScope): boolean {
  return scope === "all" || CLOSED.includes(row.status) === (scope === "done");
}

export interface Found {
  key: string;
  title: string;
  where: string;
  target: AttentionTarget | { kind: "service"; key: string } | { kind: "customers" | "quotes" | "certificates" | "companies" | "inventory"; id: number };
}

const plain = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function searchPanel(text: string, data: { services: Service[]; pending: Pending[]; requests: RequestRow[]; starts: ProjectStart[] }): Found[] {
  const wanted = plain(text.trim());
  if (!wanted) return [];
  const rows: Found[] = [
    ...data.requests.map((row): Found => ({ key: `request-${row.id}`, title: row.title, where: "Solicitudes", target: { kind: "request", id: row.id } })),
    ...data.pending.map((row): Found => ({ key: `pay-${row.key}`, title: row.concept, where: "Pagos", target: { kind: "payments" } })),
    ...data.services.map((row): Found => ({ key: `service-${row.key}`, title: row.name, where: "Tus servicios", target: { kind: "service", key: row.key } })),
    ...data.starts.flatMap((start): Found[] => (start.project ? [{ key: `work-${start.id}`, title: start.project.name, where: "Trabajo", target: { kind: "work", id: start.id } }] : [])),
  ];
  return rows.filter((row) => plain(row.title).includes(wanted)).slice(0, 4);
}

export function partnerText(message: string, provider: string): string {
  return provider === "tu proveedor" ? message : message.replace(/tu proveedor/gi, () => provider);
}

export function searchNames<Row extends { name: string }>(rows: Row[], text: string): Row[] {
  const wanted = plain(text.trim());
  return wanted ? rows.filter((row) => plain(row.name).includes(wanted)) : [];
}
