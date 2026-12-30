import tokens from "@/content/design-system/tokens.json";
import patternsFile from "@/content/design-system/patterns.json";
import rulesFile from "@/content/design-system/rules.json";
import navigation from "@/content/design-system/navigation.json";
import news from "@/content/design-system/novedades.json";
import source from "@/content/design-system/source.json";
import method from "@/content/design-system/method.json";
import { COMPONENT_SPECS, FOUNDATION_SPECS, SITE_PATTERN_SPECS } from "@/lib/ds/spec";
import { GRID_SPEC, PATTERN_LEADS } from "@/lib/ds/structure";
import { isotypePage, type IsotypePart } from "@/lib/ds/isotypes";
import { PRODUCT_SYSTEMS, type SystemLink } from "@/lib/ds/products";
import { IDENTITY, identityPage, type IdentityPart } from "@/lib/ds/identity";

export type SectionKey = "start" | "identity" | "method" | "foundations" | "components" | "panel-patterns" | "site-patterns" | "products" | "resources";
export type TabKey = "use" | "behavior" | "code" | "a11y";

export const TAB_LABELS: Record<TabKey, string> = {
  use: "Uso",
  behavior: "Comportamiento",
  code: "Código",
  a11y: "Accesibilidad",
};

export const TAB_ORDER: TabKey[] = ["use", "behavior", "code", "a11y"];

export type Block =
  | { type: "p"; text: string }
  | { type: "h"; text: string; id?: string }
  | { type: "list"; items: string[]; ordered?: boolean }
  | { type: "yesno"; yes: string; no: string }
  | { type: "table"; head: string[]; rows: string[][] }
  | { type: "example"; id: string; title: string; height?: number }
  | { type: "code"; text: string }
  | { type: "links"; items: SystemLink[] }
  | { type: "tokens"; group: "meaning" | "roles" | "status" | "category" | "anchors" }
  | { type: "rules"; ids: string[] }
  | { type: "ruleList"; scope: "foundation" | "antiPatterns" | "all" }
  | { type: "type" }
  | { type: "shape" }
  | { type: "motion" }
  | { type: "icons" }
  | { type: "isotype"; part: IsotypePart }
  | { type: "identity"; part: IdentityPart }
  | { type: "sketch"; items: string[] };

export type DsPage = {
  section: SectionKey;
  id: string;
  title: string;
  summary: string;
  tabs: Partial<Record<TabKey, Block[]>>;
  updatedOn?: string;
  status?: PatternStatus;
  statusNote?: string;
};

export type PatternStatus = "live" | "building";

export const STATUS_LABELS: Record<PatternStatus, string> = {
  live: "Publicado",
  building: "Aprobado, en construcción",
};

export type SectionDef = { key: SectionKey; label: string; href: string; blurb: string };

export const SECTIONS: SectionDef[] = [
  { key: "start", label: "Empezar", href: "/design-system/", blurb: "Qué es esta base y qué cambió." },
  { key: "identity", label: "Identidad Inflinds", href: "/design-system/identity/", blurb: "Color de marca y de rol, logo, fondos, luz, movimiento, música y panel de Inflinds." },
  { key: "method", label: "Cómo diseñamos", href: "/design-system/method/", blurb: "El proceso de una pantalla, primero el patrón, la prueba de carga y cómo se usan los datos." },
  { key: "foundations", label: "Fundamentos", href: "/design-system/foundations/", blurb: "Color y sus roles, tipografía, forma, movimiento, íconos e isotipos." },
  { key: "components", label: "Componentes", href: "/design-system/components/", blurb: "Las piezas con las que se arma cualquier pantalla." },
  { key: "panel-patterns", label: "Patrones de panel", href: "/design-system/panel-patterns/", blurb: "Listas, fichas, capas, compositor, navegación y estados." },
  { key: "site-patterns", label: "Patrones de sitio", href: "/design-system/site-patterns/", blurb: "Navegación, portada, producto y captación de los sitios de venta." },
  { key: "products", label: "Productos", href: "/design-system/products/", blurb: "Lo específico de cada producto, sin duplicar la base." },
  { key: "resources", label: "Recursos", href: "/design-system/resources/", blurb: "Tokens y patrones en JSON, llms.txt y logos." },
];

const rulesById = new Map(rulesFile.rules.map((rule) => [rule.id, rule.text]));

export function ruleText(id: string): string {
  return rulesById.get(id) ?? id;
}

export function allRules() {
  return rulesFile.rules;
}

export function foundationRules(): string[] {
  return rulesFile.foundation;
}

export function antiPatterns(): string[] {
  return rulesFile.antiPatterns;
}

export function tokenGroup(group: "meaning" | "roles" | "status" | "category" | "anchors") {
  return tokens[group] as { name: string; light?: string | null; dark?: string | null; hex?: string; description?: string; contrastLight?: number; contrastDark?: number }[];
}

export function tokenData() {
  return tokens;
}

export function motionTokens() {
  return [
    ["--motion-fast", "100 ms", "Botones: tono al pasar y hundido al pulsar"],
    ["--motion-normal", "180 ms", "Entrada de capas, resaltes y elevación"],
    ["--motion-slow", "300 ms", "Cambios de pantalla en teléfono"],
    ["--motion-exit", "130 ms", "Salida de capas"],
    ["--motion-layer-offset", "8 px", "Distancia desde donde nace una capa"],
    ["--ease-decelerate", "cubic-bezier(0.2, 0, 0, 1)", "Curva de entrada: llega frenando"],
    ["--ease-accelerate", "cubic-bezier(0.3, 0, 1, 1)", "Curva de salida"],
  ];
}

export function shapeData() {
  return tokens.shape;
}

export function fontData() {
  return tokens.fonts;
}

export function sourceInfo() {
  return source;
}

export function newsEntries() {
  return [...IDENTITY.news, ...news].sort((a, b) => b.date.localeCompare(a.date));
}

export function navigationData() {
  return navigation;
}

function patternPages(): DsPage[] {
  return patternsFile.patterns.map((pattern) => ({
    section: pattern.area === "site" ? ("site-patterns" as const) : ("panel-patterns" as const),
    id: pattern.id,
    status: pattern.status as PatternStatus,
    statusNote: pattern.statusNote ?? undefined,
    title: pattern.name,
    summary: pattern.summary,
    updatedOn: pattern.updatedOn ?? undefined,
    tabs: {
      use: [
        ...(PATTERN_LEADS[pattern.id] ?? []),
        { type: "p", text: pattern.summary },
        { type: "h", text: "Cuándo usarlo" },
        { type: "list", items: pattern.whenToUse },
        { type: "h", text: "Anatomía" },
        { type: "list", items: pattern.anatomy, ordered: true },
        ...(PATTERN_LEADS[pattern.id] ? [] : [{ type: "example" as const, id: `sketch-${pattern.id}`, title: `Esquema vivo de ${pattern.name}`, height: 360 }]),
        { type: "yesno", yes: pattern.yes, no: pattern.no },
      ],
      behavior: [
        { type: "h", text: "Escritorio" },
        { type: "p", text: pattern.desktop },
        { type: "h", text: "Teléfono" },
        { type: "p", text: pattern.phone },
        { type: "h", text: "Estados" },
        { type: "list", items: pattern.states },
      ],
      code: [
        { type: "h", text: "Componentes" },
        pattern.components.length > 0 ? { type: "list", items: pattern.components } : { type: "p", text: "Todavía no hay componente compartido." },
        { type: "h", text: "Reglas que lo gobiernan" },
        { type: "rules", ids: pattern.rules },
      ],
      a11y: pattern.accessibility.length > 0 ? [{ type: "list", items: pattern.accessibility }] : undefined,
    },
  }));
}

function specPages(section: SectionKey, specs: Omit<DsPage, "section">[]): DsPage[] {
  return specs.map((spec) => ({ ...spec, section }));
}

function withAfter(pages: DsPage[], id: string, extra: DsPage): DsPage[] {
  const position = pages.findIndex((page) => page.id === id) + 1;
  return [...pages.slice(0, position), extra, ...pages.slice(position)];
}

function methodPages(): DsPage[] {
  return method.pages.map((page) => ({
    section: "method" as const,
    id: page.id,
    title: page.title,
    summary: page.summary,
    updatedOn: method.updatedOn,
    tabs: {
      use: page.sections.flatMap((section): Block[] => [
        { type: "h", text: section.title },
        section.table
          ? { type: "table", head: section.table.head, rows: section.table.rows }
          : { type: "list", items: section.items, ordered: section.ordered },
      ]),
    },
  }));
}

export const PAGES: DsPage[] = [
  identityPage(),
  ...methodPages(),
  ...withAfter(specPages("foundations", [...FOUNDATION_SPECS.slice(0, 3), GRID_SPEC, ...FOUNDATION_SPECS.slice(3)]), "icons", isotypePage()),
  ...specPages("components", COMPONENT_SPECS),
  ...patternPages(),
  ...specPages("site-patterns", SITE_PATTERN_SPECS),
];

export function pagesOf(section: SectionKey): DsPage[] {
  return PAGES.filter((page) => page.section === section);
}

export function findPage(section: SectionKey, id: string): DsPage | undefined {
  return PAGES.find((page) => page.section === section && page.id === id);
}

export function pageHref(page: { section: SectionKey; id: string }): string {
  return `/design-system/${page.section}/${page.id}/`;
}

export type SearchEntry = { title: string; kind: string; url: string; text: string };

function ruleHome(ruleId: string): string {
  const owner = patternsFile.patterns.find((pattern) => pattern.rules.includes(ruleId));
  const section = owner?.area === "site" ? "site-patterns" : "panel-patterns";
  return owner ? `/design-system/${section}/${owner.id}/#rule-${ruleId}` : `/design-system/foundations/rules/#rule-${ruleId}`;
}

export function searchIndex(): SearchEntry[] {
  const entries: SearchEntry[] = [];
  for (const section of SECTIONS) {
    entries.push({ title: section.label, kind: "Sección", url: section.href, text: section.blurb });
  }
  entries.push({ title: "Novedades", kind: "Sección", url: "/design-system/news/", text: "Decisiones fechadas de la base" });
  for (const system of PRODUCT_SYSTEMS) {
    for (const link of system.links ?? []) entries.push({ title: link.label, kind: system.name, url: link.href, text: link.text });
  }
  for (const page of PAGES) {
    const label = SECTIONS.find((section) => section.key === page.section)?.label ?? "";
    entries.push({ title: page.title, kind: label, url: pageHref(page), text: page.summary });
  }
  for (const group of ["meaning", "roles", "status", "category"] as const) {
    for (const token of tokenGroup(group)) {
      entries.push({
        title: token.name,
        kind: "Token",
        url: `/design-system/foundations/color/#token-${token.name}`,
        text: [token.description, token.light, token.dark].filter(Boolean).join(" "),
      });
    }
  }
  for (const rule of rulesFile.rules) {
    entries.push({ title: rule.id, kind: "Regla", url: ruleHome(rule.id), text: rule.text });
  }
  return entries;
}
