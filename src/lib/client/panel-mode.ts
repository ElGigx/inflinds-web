import type { Attention, NavEntry, PanelTab } from "./panel.ts";
import type { Part, PartKey } from "./work-parts.ts";

const TRADE: PartKey[] = ["customers", "quotes", "certificates", "companies", "inventory"];
const LEADS = ["certificates", "quotes", "customers", "inventory"] as const;
const IN_SERVICE: PanelTab[] = ["service", "requests", "payments", "chat", "work"];

export const SERVICE_ENTRY: NavEntry = { key: "service", label: "Mi servicio", icon: "work" };

export type PanelMode = "portal" | "trade" | "base";
export type Lead = (typeof LEADS)[number];

export interface Scope {
  mode: PanelMode;
  parts: Part[] | null;
  cut: boolean;
}

export function panelAddress(value: unknown): string | null {
  if (typeof value !== "string" || !URL.canParse(value)) return null;
  const url = new URL(value);
  return url.protocol === "https:" ? url.href : null;
}

export const isTrade = (key: string): boolean => (TRADE as string[]).includes(key);

export function scopeParts(served: Part[] | null, { address, member }: { address: boolean; member: boolean }): Scope {
  const holds = Boolean(served?.some((part) => isTrade(part.key)));
  if (!address) {
    if (!holds) return { mode: "portal", parts: served, cut: false };
    return { mode: "portal", parts: member ? [] : null, cut: true };
  }
  if (!served || !holds) return { mode: "base", parts: served, cut: false };
  const missing = !member && !served.some((part) => part.key === "service");
  return { mode: "trade", parts: missing ? [...served, { key: "service", label: SERVICE_ENTRY.label, position: served.length + 1 }] : served, cut: false };
}

export function leadPart(entries: { key: string }[]): Lead | null {
  const first = entries.find((entry) => (LEADS as readonly string[]).includes(entry.key));
  return (first?.key as Lead | undefined) ?? null;
}

export function tradeMenu(parts: NavEntry[], withService: boolean): NavEntry[] {
  const own = parts.filter((entry) => !IN_SERVICE.includes(entry.key));
  return withService ? [...own, SERVICE_ENTRY] : own;
}

export const inService = (key: string): boolean => (IN_SERVICE as string[]).includes(key);

export function providerDue(rows: Attention[]): { overdue: number; approve: number } {
  const overdue = rows.filter((row) => row.late).length;
  const approve = rows.filter((row) => !row.late && (row.key.startsWith("request-") || /^wait-\d+-(review|price)$/.test(row.key))).length;
  return { overdue, approve };
}

export function providerLine({ overdue, approve }: { overdue: number; approve: number }): string {
  return [overdue ? `${overdue} ${overdue === 1 ? "vencido" : "vencidos"}` : "", approve ? `${approve} por aprobar` : ""].filter(Boolean).join(" · ");
}
