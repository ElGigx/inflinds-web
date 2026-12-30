import type { NavEntry, PanelTab } from "./panel.ts";

export interface Prefs {
  third: string | null;
  tip: boolean;
  hidden: string[];
  added: string[];
}

export type Store = Pick<Storage, "getItem" | "setItem">;

export interface CreateOption {
  key: "request" | "quote" | "customer" | "certificate" | "company";
  label: string;
}

const PREFS_KEY = "inflinds.client.bar";

export const TODAY_ENTRY: NavEntry = { key: "today", label: "Hoy", icon: "sun" };
export const HOME_ENTRY: NavEntry = { key: "home", label: "Inicio", icon: "home" };

const INSIDE_SERVICE: NavEntry[] = [
  { key: "requests", label: "Solicitudes", icon: "file" },
  { key: "payments", label: "Pagos", icon: "card" },
  { key: "chat", label: "Chat", icon: "chat" },
];

const MEMBER_PARTS: PanelTab[] = ["customers", "quotes", "certificates", "companies"];

export function destinations(allowed: NavEntry[], member: boolean): NavEntry[] {
  const rows = allowed.filter((entry) => entry.key !== "home" && (!member || MEMBER_PARTS.includes(entry.key)));
  if (!rows.some((entry) => entry.key === "service")) return rows;
  const own = rows.filter((entry) => entry.key !== "service");
  return [...own, ...INSIDE_SERVICE.filter((extra) => !own.some((entry) => entry.key === extra.key))];
}

export function barEntries(allowed: NavEntry[], state: { ended: boolean; member: boolean; third: string | null }): NavEntry[] {
  if (state.ended || allowed.length === 0) return allowed;
  const rows = destinations(allowed, state.member);
  const third = rows.find((entry) => entry.key === state.third) ?? rows.find((entry) => entry.key === "chat") ?? rows[0];
  return third ? [TODAY_ENTRY, HOME_ENTRY, third] : [TODAY_ENTRY, HOME_ENTRY];
}

export function menuItems<Service extends { key: string }>(rows: NavEntry[], third: string | undefined, services: Service[], prefs: Pick<Prefs, "hidden" | "added">): { parts: NavEntry[]; services: Service[] } {
  return {
    parts: rows.filter((entry) => entry.key !== third && !prefs.hidden.includes(entry.key)),
    services: services.filter((service) => prefs.added.includes(service.key)),
  };
}

export function createOptions(can: { ask: boolean; started: boolean; quotes: boolean; customers: boolean; certificates?: boolean; companies?: boolean }): CreateOption[] {
  const rows: (CreateOption | false)[] = [
    can.ask && { key: "request", label: can.started ? "Seguir solicitud" : "Solicitud" },
    can.quotes && { key: "quote", label: "Cotización" },
    can.customers && { key: "customer", label: "Cliente" },
    Boolean(can.certificates) && { key: "certificate", label: "Certificado" },
    Boolean(can.companies) && { key: "company", label: "Empresa" },
  ];
  return rows.filter((row): row is CreateOption => Boolean(row));
}

const keyFor = (person: string, site: number | null) => `${PREFS_KEY}:${person}:${site}`;
const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : []);

export function readPrefs(store: Store, person: string, site: number | null): Prefs {
  try {
    const data = JSON.parse(store.getItem(keyFor(person, site)) ?? "{}") as Partial<Prefs>;
    return { third: typeof data.third === "string" ? data.third : null, tip: data.tip === true, hidden: strings(data.hidden), added: strings(data.added) };
  } catch {
    return { third: null, tip: false, hidden: [], added: [] };
  }
}

export function writePrefs(store: Store, person: string, site: number | null, prefs: Prefs): void {
  try {
    store.setItem(keyFor(person, site), JSON.stringify(prefs));
  } catch {
    return;
  }
}
