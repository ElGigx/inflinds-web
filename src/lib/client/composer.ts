import type { NavEntry, PanelTab } from "./panel.ts";

const HERE_MIN = 3;

export function mergeFound<Row extends { key: string }>(here: Row[], others: Row[][], limit = 6): Row[] {
  const sources = others.filter((rows) => rows.length > 0);
  const kept = here.slice(0, Math.max(HERE_MIN, limit - sources.length));
  const picked = [...kept];
  const taken = new Set(picked.map((row) => row.key));
  const depth = Math.max(0, ...sources.map((rows) => rows.length));
  for (let at = 0; at < depth; at += 1) {
    for (const rows of sources) {
      const row = rows[at];
      if (picked.length < limit && row && !taken.has(row.key)) {
        picked.push(row);
        taken.add(row.key);
      }
    }
  }
  return [...picked, ...here.slice(kept.length)].slice(0, limit);
}

export function startsGroup(mine: boolean[], at: number): boolean {
  return at === 0 || mine[at - 1] !== mine[at];
}

export interface Tool {
  kind: "search" | "view";
  label: string;
  icon: NavEntry["icon"] | "search";
  part: PanelTab;
  view: string;
}

export interface ToolSection {
  title: string;
  tools: Tool[];
}

const SHORTCUTS: Partial<Record<PanelTab, [string, string][]>> = {
  customers: [["unattended", "Ver clientes sin atender"]],
  quotes: [
    ["draft", "Ver borradores"],
    ["sent", "Ver las que no tienen respuesta"],
  ],
  certificates: [
    ["expiring", "Ver certificados por vencer"],
    ["expired", "Ver certificados vencidos"],
  ],
  payments: [
    ["paid", "Ver pagos hechos"],
    ["credits", "Ver créditos y recargar"],
  ],
};

export function toolSections({ current, search, groups, credits }: { current: PanelTab; search: string; groups: { label: string; items: NavEntry[] }[]; credits: boolean }): ToolSection[] {
  const shortcuts = (entry: NavEntry): Tool[] =>
    (SHORTCUTS[entry.key] ?? [["", `Abrir ${entry.label}`]])
      .filter(([view]) => view !== "credits" || credits)
      .map(([view, label]) => ({ kind: "view", label, icon: entry.icon, part: entry.key, view }));
  const open = groups.flatMap((group) => group.items).find((entry) => entry.key === current);
  const own: Tool[] = [];
  if (search) own.push({ kind: "search", label: "Buscar en esta pantalla", icon: "search", part: current, view: "" });
  if (open && SHORTCUTS[open.key]) own.push(...shortcuts(open));
  const rest = groups.map((group) => ({ title: group.label, tools: group.items.filter((entry) => entry.key !== current).flatMap(shortcuts) }));
  return [{ title: open?.label ?? "Esta pantalla", tools: own }, ...rest].filter((section) => section.tools.length > 0);
}
