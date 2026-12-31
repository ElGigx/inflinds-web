import { allRules, antiPatterns, foundationRules, type Block, type DsPage } from "@/lib/ds/model";

export type PartContent = Block | { type: "lines"; lines: string[] };

export type PagePart = { id: string; title: string; summary: string; content: (page: DsPage) => PartContent[] };

const RULE_THEMES = [
  { id: "layers", title: "capas", ids: ["sheet-only-on-phone", "one-layer", "native-dialog", "info-in-peek", "peek-by-hover", "progressive-disclosure", "close-by-device", "outcome-before-confirm", "safe-option-primary", "sign-after-viewing", "no-layer-on-layer-in-settings"] },
  { id: "navigation", title: "navegación", ids: ["tabs-on-top", "tabs-are-views", "one-view-switcher", "brand-identity-tabs", "destination-icon-map", "profile-gear", "side-menu-one-form", "blocks-by-surface", "chosen-pin-wins", "castor-notices-top-right", "one-attention-strip", "error-page-shape", "selected-surface-high", "underline-for-content"] },
  { id: "lists", title: "listas y fichas", ids: ["compact-table", "grouped-more-menu", "filters-phone-icons", "one-filters-control", "selection-behind-more", "single-count-source", "identity-first", "shared-formatters", "display-preference", "status-by-shape", "status-dot-on-exception", "archive-links-both-ways", "knowledge-shows-gaps", "recommended-tagged", "sync-not-by-color"] },
  { id: "chat", title: "chat e IA", ids: ["one-composer", "note-never-sent", "ai-apply-in-ink", "tools-are-ai-jobs", "autonomy-hard-limit", "ai-paused-manual", "assist-is-proposal", "assist-cost-visible", "assist-no-jump", "task-bar-replaces-composer", "chat-author-colors", "state-keeps-typing", "ai-failure-block"] },
  { id: "color-text", title: "color y texto", ids: ["no-ai-card", "no-pure-black", "motion-useful", "actor-colors", "leaf-only-ai", "one-fill-per-kind", "pay-signal", "rust-only-broken", "figures-in-ink-on-dark", "full-values", "no-loading-copy", "read-only-names-cause"] },
  { id: "controls", title: "acciones y controles", ids: ["touch-44", "phone-primary-bottom", "term-on-timeline", "build-and-summary-apart", "value-in-choice-block", "no-bordered-ovals", "two-visible-actions", "few-options-visible", "underline-secondary-action", "option-row-slides", "swipe-has-visible-control"] },
];

const LIST_BASE = ["Tabla compacta", "Menú ⋯", "Filtros en un solo", "Toda lista de registros", "Listas."];
const SCREEN_BASE = ["Mapa de íconos", "Bloque Cuenta", "Peek por hover", "AnnouncementSlot", "Selector de marca", "Avisos del asistente", "Perfil y ajustes", "Identidad de marca"];

const bullets = (items: string[]): PartContent => ({ type: "lines", lines: items.map((item) => `- ${item}`) });

function baseRules(scope: "color" | "lists" | "screen"): string[] {
  const rules = foundationRules();
  const starting = (prefix: string) => {
    const found = rules.filter((rule) => rule.startsWith(prefix));
    if (found.length !== 1) throw new Error(`Foundation rule prefix «${prefix}» matches ${found.length} rules`);
    return found[0];
  };
  if (scope === "lists") return LIST_BASE.map(starting);
  if (scope === "screen") return SCREEN_BASE.map(starting);
  const taken = new Set([...LIST_BASE, ...SCREEN_BASE].map(starting));
  return rules.filter((rule) => !taken.has(rule));
}

function fromStatus(page: DsPage, after: boolean): Block[] {
  const blocks = page.tabs.use ?? [];
  const cut = blocks.findIndex((block) => block.type === "h" && block.id === "status");
  if (cut < 0) throw new Error("The color page lost its status heading");
  return after ? blocks.slice(cut) : blocks.slice(0, cut);
}

const colorParts: PagePart[] = [
  { id: "meaning", title: "significado y quién habla", summary: "Qué quiere decir cada color, quién habla con él y sobre qué fondo.", content: (page) => [...fromStatus(page, false), ...(page.tabs.a11y ?? [])] },
  { id: "states", title: "estados y categorías", summary: "Colores de estado y de categoría con sus valores.", content: (page) => fromStatus(page, true) },
  { id: "tokens", title: "tokens y valores", summary: "Roles medidos, anclas de la paleta y uso en código.", content: (page) => page.tabs.code ?? [] },
  { id: "base-color", title: "reglas base de color y acciones", summary: "Rellenos, amarillo, verde de la IA, estados por forma, contraste y marca.", content: () => [bullets(baseRules("color"))] },
  { id: "base-lists", title: "reglas base de listas y registros", summary: "Tabla compacta, filtros, menú de acciones y listas.", content: () => [bullets(baseRules("lists"))] },
  { id: "base-screen", title: "reglas base de navegación y pantalla", summary: "Íconos de destino, cuenta, avisos, peek y lo que no se hace.", content: () => [bullets(baseRules("screen")), { type: "h", text: "Lo que no se hace" }, bullets(antiPatterns())] },
];

function ruleParts(): PagePart[] {
  const all = allRules();
  const known = new Set(all.map((rule) => rule.id));
  const assigned = RULE_THEMES.flatMap((theme) => theme.ids);
  for (const id of assigned) if (!known.has(id)) throw new Error(`Unknown rule ${id} in a theme`);
  if (new Set(assigned).size !== assigned.length) throw new Error("A rule is in two themes");
  const rest = all.map((rule) => rule.id).filter((id) => !assigned.includes(id));
  const themes = rest.length ? [...RULE_THEMES, { id: "other", title: "otras", ids: rest }] : RULE_THEMES;
  return themes.map((theme) => ({
    id: theme.id,
    title: theme.title,
    summary: theme.ids.join(", "),
    content: () => [{ type: "lines" as const, lines: all.filter((rule) => theme.ids.includes(rule.id)).map((rule) => `- ${rule.id}: ${rule.text}`) }],
  }));
}

export function partsOf(page: DsPage): PagePart[] {
  if (page.section !== "foundations") return [];
  if (page.id === "color") return colorParts;
  if (page.id === "rules") return ruleParts();
  return [];
}
