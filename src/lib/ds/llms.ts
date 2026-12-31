import patternsFile from "@/content/design-system/patterns.json";
import {
  PAGES,
  STATUS_LABELS,
  TAB_LABELS,
  TAB_ORDER,
  allRules,
  antiPatterns,
  fontData,
  foundationRules,
  motionTokens,
  navigationData,
  pageHref,
  shapeData,
  sourceInfo,
  tokenGroup,
  type Block,
  type DsPage,
} from "@/lib/ds/model";
import { ISOTYPES, contrastRows, familyLabel, hex, markColorsRows, type IsotypePart } from "@/lib/ds/isotypes";
import { RELATION, productLines } from "@/lib/ds/products";
import { identityLines } from "@/lib/ds/identity";
import { PATTERN_LEADS } from "@/lib/ds/structure";

const BASE = "https://inflinds.com";

function bullets(items: string[], ordered = false): string[] {
  return items.map((item, index) => `${ordered ? `${index + 1}.` : "-"} ${item}`);
}

export function isotypeLines(part: IsotypePart): string[] {
  const { construction, colors } = ISOTYPES;
  switch (part) {
    case "kinds":
      return ISOTYPES.backgrounds.map((item) => `- ${item.name}: ${item.when}. ${item.look}. ${item.action}.`);
    case "anatomy":
      return [`Lienzo ${construction.canvas}, trazo ${construction.stroke}, área viva ${construction.liveArea.min} a ${construction.liveArea.max}, punto de radio ${construction.dot.radius}.`];
    case "palette":
      return colors.steps.map((step) => `- ${step.step} (${step.use}): ${colors.families.map((family) => `${family.label} ${hex(`${family.id}-${step.step}`)}`).join(", ")}`);
    case "pairs":
      return ISOTYPES.pairs.map((pair) => `- ${pair.rule}.`);
    case "contrast":
      return [...contrastRows(), ...markColorsRows()].map((row) => `- ${row.join(": ")}`);
    case "catalog":
      return [
        ...ISOTYPES.apps.map((app) => `- ${app.name} (${familyLabel(app.family)}): ${app.object}. Línea: ${app.line}. Punto: ${app.point}.`),
        ...ISOTYPES.web.map((app) => `- ${app.name}: ${app.object}.`),
        ...ISOTYPES.modules.map((entry) => `- ${entry.name} (${familyLabel(entry.family)})`),
      ];
    case "exceptions":
      return ISOTYPES.exceptions.map((exception) => `- ${[...ISOTYPES.apps, ...ISOTYPES.web, ...ISOTYPES.modules].find((entry) => entry.key === exception.key)?.name ?? exception.key}: ${exception.reason}`);
    default:
      return [];
  }
}

function blockLines(block: Block): string[] {
  switch (block.type) {
    case "p":
      return [block.text];
    case "h":
      return ["", `#### ${block.text}`];
    case "list":
      return bullets(block.items, block.ordered);
    case "yesno":
      return [`Sí: ${block.yes}`, `No: ${block.no}`];
    case "table":
      return [`Columnas: ${block.head.join(" | ")}`, ...block.rows.map((row) => `- ${row.join(" | ")}`)];
    case "code":
      return [block.text];
    case "links":
      return block.items.map((item) => `- ${item.label}: ${item.href.startsWith("/") ? BASE : ""}${item.href}. ${item.text}`);
    case "rules":
      return block.ids.length ? [`Reglas: ${block.ids.join(", ")}`] : [];
    case "tokens":
    case "type":
    case "shape":
    case "motion":
      return ["Los valores están completos en «Tokens», al final."];
    case "ruleList":
      return ["El texto completo está en las secciones de reglas, arriba."];
    case "sketch":
      return bullets(block.items);
    case "isotype":
      return isotypeLines(block.part);
    case "identity":
      return identityLines(block.part);
    default:
      return [];
  }
}

function sectionedLines(blocks: Block[]): string[] {
  const groups = blocks.reduce<Block[][]>((all, block) => {
    if (block.type === "h" || all.length === 0) all.push([block]);
    else all[all.length - 1].push(block);
    return all;
  }, []);
  return groups.flatMap((group) => {
    const lines = group.flatMap(blockLines);
    return group[0].type === "h" && group.slice(1).flatMap(blockLines).length === 0 ? [] : lines;
  });
}

function pageLines(page: DsPage): string[] {
  const lines = ["", `### ${page.title}`, `${BASE}${pageHref(page)}`, page.summary];
  for (const key of TAB_ORDER) {
    const blocks = page.tabs[key] ?? [];
    const body = sectionedLines(blocks);
    if (body.length === 0) continue;
    if (page.section !== "method") lines.push("", `${TAB_LABELS[key]}:`);
    lines.push(...body);
  }
  return lines;
}

function patternLines(): string[] {
  return patternsFile.patterns.flatMap((pattern) => [
    "",
    `### ${pattern.name} (${pattern.id})`,
    `Estado: ${STATUS_LABELS[pattern.status as keyof typeof STATUS_LABELS]}.${pattern.statusNote ? ` ${pattern.statusNote}` : ""}`,
    `Actualizado el ${pattern.updatedOn}.`,
    pattern.summary,
    ...(PATTERN_LEADS[pattern.id] ?? []).flatMap(blockLines),
    "Cuándo usarlo:",
    ...bullets(pattern.whenToUse),
    "Anatomía:",
    ...bullets(pattern.anatomy, true),
    "Estados:",
    ...bullets(pattern.states),
    `Escritorio: ${pattern.desktop}`,
    `Teléfono: ${pattern.phone}`,
    "Accesibilidad:",
    ...bullets(pattern.accessibility),
    `Sí: ${pattern.yes}`,
    `No: ${pattern.no}`,
    `Reglas: ${pattern.rules.join(", ")}`,
  ]);
}

function tokenLines(): string[] {
  const lines: string[] = [];
  const groups = [
    ["meaning", "Color con significado"],
    ["roles", "Roles de color"],
    ["status", "Estados"],
    ["category", "Categorías"],
    ["anchors", "Anclas de la paleta"],
  ] as const;
  for (const [group, title] of groups) {
    lines.push("", `### ${title}`);
    for (const token of tokenGroup(group)) {
      const value = group === "anchors" ? (token.hex ?? "") : `claro ${token.light ?? "sin valor"}, oscuro ${token.dark ?? "sin valor"}`;
      lines.push(`- ${token.name}: ${value}${token.description ? `. ${token.description}` : ""}`);
    }
  }
  lines.push("", "### Tipografía");
  for (const font of fontData()) lines.push(`- ${font.name}: ${font.stack}`);
  lines.push("", "### Forma");
  for (const [name, value] of Object.entries(shapeData().radius)) lines.push(`- radio ${name}: ${value}`);
  lines.push(`- alto de control: ${shapeData().controlHeight}`);
  for (const [name, value] of Object.entries(shapeData().space)) lines.push(`- space-${name}: ${value}`);
  for (const [name, value] of Object.entries(shapeData().breakpoint)) lines.push(`- tramo ${name}: desde ${value}`);
  lines.push("", "### Movimiento");
  for (const [name, value, use] of motionTokens()) lines.push(`- ${name}: ${value}. ${use}.`);
  return lines;
}

export function buildLlmsFull(): string {
  const navigation = navigationData();
  const bySection = (section: DsPage["section"]) => PAGES.filter((page) => page.section === section && !patternsFile.patterns.some((pattern) => pattern.id === page.id));
  const lines = [
    "# Sistema de diseño de Inflinds: texto completo",
    "",
    "> Base común de Inflinds, Merez, Learn y Llévalo: método, reglas, patrones y tokens en un solo archivo.",
    "",
    "## Cómo usarlo",
    "- Antes de diseñar, lee el método. Después busca el patrón y sigue sus reglas.",
    "- Usa los roles de color por su nombre, nunca el hexadecimal suelto.",
    `- Un patrón «${STATUS_LABELS.live}» ya se usa en producción. Uno «${STATUS_LABELS.building}» se diseña así, pero no se presenta como disponible.`,
    "- Si dos indicaciones chocan, gana la más reciente.",
    `- Versión de la base: ${sourceInfo().version}. Índice corto: ${BASE}/design-system/llms.txt`,
    "",
    "## Sistemas de cada producto",
    RELATION,
    ...productLines(),
    "",
    "## Identidad Inflinds",
    ...bySection("identity").flatMap(pageLines),
    "",
    "## Cómo diseñamos",
    ...bySection("method").flatMap(pageLines),
    "",
    "## Reglas",
    ...allRules().map((rule) => `- ${rule.id}: ${rule.text}`),
    "",
    "## Reglas de fundamento",
    ...bullets(foundationRules()),
    "",
    "## Lo que no se hace",
    ...bullets(antiPatterns()),
    "",
    "## Navegación",
    ...navigation.levels.map((level) => `- ${level.name}: ${level.what} Escritorio: ${level.desktop} Teléfono: ${level.phone}`),
    ...bullets(navigation.rules),
    "",
    "## Patrones",
    ...patternLines(),
    "",
    "## Fundamentos",
    ...bySection("foundations").filter((page) => page.id !== "rules").flatMap(pageLines),
    "",
    "## Componentes",
    ...bySection("components").flatMap(pageLines),
    "",
    "## Patrones de sitio de venta",
    ...bySection("site-patterns").flatMap(pageLines),
    "",
    "## Tokens",
    ...tokenLines(),
  ];
  return lines.join("\n") + "\n";
}
