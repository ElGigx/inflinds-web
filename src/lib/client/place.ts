import type { AccountSection } from "./entry.ts";
import type { PanelTab } from "./panel.ts";

export interface Place {
  tab: PanelTab;
  section: AccountSection | null;
  request: number | "new" | null;
  work: number | null;
  site: number | null;
  item?: number | "new" | null;
}

const TABS: PanelTab[] = ["today", "home", "work", "payments", "requests", "chat", "customers", "quotes", "certificates", "companies", "inventory", "service"];
const RECORDS: PanelTab[] = ["customers", "quotes", "certificates", "companies", "inventory"];
const SECTIONS: AccountSection[] = ["profile", "security", "services", "team"];
const KEYS = ["tab", "account", "r", "w", "b", "i"];

function number(value: string | null): number | null {
  return value && /^[1-9]\d{0,14}$/.test(value) ? Number(value) : null;
}

export function readPlace(search: string): Place {
  const query = new URLSearchParams(search);
  const wanted = query.get("tab");
  const section = SECTIONS.find((key) => key === (query.get("account") ?? wanted)) ?? null;
  const tab = TABS.find((key) => key === wanted) ?? "home";
  const item = RECORDS.includes(tab) ? (query.get("i") === "new" ? "new" : number(query.get("i"))) : null;
  return {
    ...(item === null ? {} : { item }),
    tab,
    section,
    request: tab === "requests" ? (query.get("r") === "new" ? "new" : number(query.get("r"))) : null,
    work: tab === "work" ? number(query.get("w")) : null,
    site: number(query.get("b")),
  };
}

export function writePlace(search: string, place: Place): string {
  const query = new URLSearchParams(search);
  for (const key of KEYS) query.delete(key);
  if (place.section) query.set("account", place.section);
  else if (place.tab !== "home") query.set("tab", place.tab);
  if (!place.section && place.tab === "requests" && place.request !== null) query.set("r", String(place.request));
  if (!place.section && place.tab === "work" && place.work !== null) query.set("w", String(place.work));
  if (!place.section && RECORDS.includes(place.tab) && place.item) query.set("i", String(place.item));
  if (place.site !== null) query.set("b", String(place.site));
  const rest = query.toString();
  return rest === "" ? "" : `?${rest}`;
}

export function keepPlace(search: string, who: string | null): string | null {
  const kept = writePlace("", readPlace(search));
  return kept === "" ? null : JSON.stringify({ who, search: kept });
}

export function resumePlace(saved: string | null, who: string): Place | null {
  if (!saved) return null;
  try {
    const data = JSON.parse(saved) as { who?: unknown; search?: unknown };
    if (typeof data.search !== "string" || !data.search.startsWith("?") || (data.who !== null && data.who !== who)) return null;
    return readPlace(data.search);
  } catch {
    return null;
  }
}
