import type { AccountSection } from "./entry.ts";
import type { PanelTab } from "./panel.ts";

export interface Place {
  tab: PanelTab;
  section: AccountSection | null;
  request: number | "new" | null;
  work: number | null;
  site: number | null;
}

const TABS: PanelTab[] = ["home", "work", "payments", "requests", "chat"];
const SECTIONS: AccountSection[] = ["profile", "security", "services"];
const KEYS = ["tab", "r", "w", "b"];

function number(value: string | null): number | null {
  return value && /^[1-9]\d{0,14}$/.test(value) ? Number(value) : null;
}

export function readPlace(search: string): Place {
  const query = new URLSearchParams(search);
  const wanted = query.get("tab");
  const section = SECTIONS.find((key) => key === wanted) ?? null;
  const tab = TABS.find((key) => key === wanted) ?? "home";
  return {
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
  const tab = place.section ?? (place.tab === "home" ? null : place.tab);
  if (tab) query.set("tab", tab);
  if (!place.section && place.tab === "requests" && place.request !== null) query.set("r", String(place.request));
  if (!place.section && place.tab === "work" && place.work !== null) query.set("w", String(place.work));
  if (place.site !== null) query.set("b", String(place.site));
  const rest = query.toString();
  return rest === "" ? "" : `?${rest}`;
}
