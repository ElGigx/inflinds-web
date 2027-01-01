import type { NavEntry, PanelTab } from "./panel.ts";

export interface Prefs {
  third: string | null;
  tip: boolean;
  hidden: string[];
  added: string[];
  rail: boolean;
  pins: Record<string, boolean>;
}

export const SUGGESTED_PINS: Record<string, boolean> = {};

export function isPinned(prefs: Pick<Prefs, "pins">, list: string, suggested: Record<string, boolean> = SUGGESTED_PINS): boolean {
  return prefs.pins[list] ?? suggested[list] ?? false;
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

const MEMBER_PARTS: PanelTab[] = ["customers", "quotes", "certificates", "companies", "inventory", "chat"];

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
const flags = (value: unknown): Record<string, boolean> =>
  value && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter((entry): entry is [string, boolean] => typeof entry[1] === "boolean")) : {};
const strings = (value: unknown): string[] => (Array.isArray(value) ? value.filter((entry): entry is string => typeof entry === "string") : []);

export function readPrefs(store: Store, person: string, site: number | null): Prefs {
  try {
    const data = JSON.parse(store.getItem(keyFor(person, site)) ?? "{}") as Partial<Prefs>;
    return { third: typeof data.third === "string" ? data.third : null, tip: data.tip === true, hidden: strings(data.hidden), added: strings(data.added), rail: data.rail === true, pins: flags(data.pins) };
  } catch {
    return { third: null, tip: false, hidden: [], added: [], rail: false, pins: {} };
  }
}

export function writePrefs(store: Store, person: string, site: number | null, prefs: Prefs): void {
  try {
    store.setItem(keyFor(person, site), JSON.stringify(prefs));
  } catch {
    return;
  }
}

export type GroupKey = "sell" | "publish" | "run" | "assist" | "service";

export type HomeEntry = NavEntry & { count?: number; late?: boolean };

export interface HomeGroup {
  key: GroupKey;
  label: string;
  items: HomeEntry[];
  count: number;
  late: boolean;
}

export type HomeSlot = { entry: HomeEntry; group?: undefined } | { group: HomeGroup; entry?: undefined };

const GROUPS: [GroupKey, string][] = [
  ["sell", "Vender"],
  ["publish", "Publicar"],
  ["run", "Operar"],
  ["assist", "Asistencia"],
  ["service", "Mi servicio"],
];

const AREA_BY_PART: Partial<Record<PanelTab, GroupKey>> = { customers: "sell", quotes: "sell", certificates: "publish", companies: "publish", inventory: "run", work: "run" };
const USAGE_KEY = "inflinds.client.usage";
const ENOUGH_USE = 5;
const WIDE_PLACES = 6;

export function areaOf(entry: Pick<NavEntry, "key" | "area">): GroupKey {
  const known = GROUPS.find(([key]) => key === entry.area)?.[0];
  return known ?? AREA_BY_PART[entry.key] ?? "service";
}

export function homeGroups(entries: HomeEntry[]): HomeGroup[] {
  return GROUPS.flatMap(([key, label]) => {
    const items = entries.filter((entry) => areaOf(entry) === key);
    if (items.length === 0) return [];
    const shared = items[0].group;
    const named = shared && items.every((item) => item.group?.key === shared.key) ? shared.label : label;
    return [{ key, label: named, items, count: items.reduce((sum, item) => sum + (item.count ?? 0), 0), late: items.some((item) => item.late === true) }];
  });
}

const inOrder = (entries: HomeEntry[]) => homeGroups(entries).flatMap((group) => group.items);
export const onlyService = (groups: { key: string }[]): boolean => groups.length === 1 && groups[0].key === "service";

function folded(entries: HomeEntry[]): HomeSlot[] {
  const groups = homeGroups(entries);
  const loose = onlyService(groups);
  return groups.flatMap((group): HomeSlot[] => (loose || group.items.length === 1 ? group.items.map((entry) => ({ entry })) : [{ group }]));
}

export function sixFit(width: number): boolean {
  return width >= WIDE_PLACES * 88 + (WIDE_PLACES - 1) * 8;
}

export function homeLayout(entries: HomeEntry[], wide: boolean, rank: string[]): HomeSlot[] {
  if (!wide) return folded(entries);
  const ordered = inOrder(entries);
  if (ordered.length <= WIDE_PLACES) return ordered.map((entry) => ({ entry }));
  const used = rank.flatMap((key) => ordered.filter((entry) => entry.key === key));
  const rest = (loose: HomeEntry[]) => folded(ordered.filter((entry) => !loose.includes(entry)));
  let loose: HomeEntry[] = [];
  for (const entry of [...used, ...ordered.filter((item) => !used.includes(item))]) {
    const next = [...loose, entry];
    if (next.length + rest(next).length <= WIDE_PLACES) loose = next;
  }
  return [...loose.map((entry) => ({ entry })), ...rest(loose)];
}

export interface RowFit {
  scroll: boolean;
  column: number;
  gap: number;
}

export function fitRow(places: number, width: number, word: number, tile: number): RowFit {
  const gap = 4;
  const least = Math.max(word, tile + gap, 44);
  const columns = Math.max(places, 4);
  const even = (width - gap * (columns - 1)) / columns;
  const column = Math.max(even, least);
  if (places * column + (places - 1) * gap <= width + 0.5) return { scroll: false, column, gap };
  let shown = Math.max(1, Math.floor(width / (least + gap) - 0.5));
  while (shown > 1 && width / (shown + 0.5) - gap < least) shown -= 1;
  return { scroll: true, column: width / (shown + 0.5) - gap, gap };
}

export function tileSize(places: number, screen: number): number {
  if (places <= 4) return 62;
  return Math.round(Math.min(56, Math.max(48, 48 + ((screen - 320) * 8) / 55)));
}

interface Usage {
  counts: Record<string, number>;
  day: string;
  pair: string[];
}

function readUsage(store: Store, person: string, site: number | null): Usage {
  try {
    const data = JSON.parse(store.getItem(`${USAGE_KEY}:${person}:${site}`) ?? "{}") as Partial<Usage>;
    const counts = data.counts && typeof data.counts === "object" ? data.counts : {};
    return { counts, day: typeof data.day === "string" ? data.day : "", pair: strings(data.pair) };
  } catch {
    return { counts: {}, day: "", pair: [] };
  }
}

function writeUsage(store: Store, person: string, site: number | null, usage: Usage): void {
  try {
    store.setItem(`${USAGE_KEY}:${person}:${site}`, JSON.stringify(usage));
  } catch {
    return;
  }
}

export function countOpening(store: Store, person: string, site: number | null, key: string): void {
  const usage = readUsage(store, person, site);
  writeUsage(store, person, site, { ...usage, counts: { ...usage.counts, [key]: (usage.counts[key] ?? 0) + 1 } });
}

export function dailyRank(store: Store, person: string, site: number | null, day: string, keys: string[]): string[] {
  const usage = readUsage(store, person, site);
  if (usage.day === day && usage.pair.length === keys.length && usage.pair.every((key) => keys.includes(key))) return usage.pair;
  const used = keys.reduce((sum, key) => sum + (usage.counts[key] ?? 0), 0);
  const pair = used < ENOUGH_USE ? keys : [...keys].sort((one, two) => (usage.counts[two] ?? 0) - (usage.counts[one] ?? 0));
  writeUsage(store, person, site, { ...usage, day, pair });
  return pair;
}

export function railExtras<Part extends { key: string }>(parts: Part[], shown: string[], added: string[]): Part[] {
  return parts.filter((part) => added.includes(part.key) && !shown.includes(part.key));
}
