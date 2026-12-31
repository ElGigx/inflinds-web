import {
  PAGES,
  SECTIONS,
  STATUS_LABELS,
  TAB_LABELS,
  TAB_ORDER,
  allRules,
  antiPatterns,
  fontData,
  foundationRules,
  motionTokens,
  newsEntries,
  pageHref,
  pagesOf,
  ruleText,
  shapeData,
  sourceInfo,
  tokenGroup,
  type Block,
  type DsPage,
  type SectionKey,
} from "@/lib/ds/model";
import { ICON_NAMES } from "@/components/Icon";
import { FILES_BASE, ISOTYPES, familyLabel, type IsotypePart } from "@/lib/ds/isotypes";
import { IDENTITY, anchorHex, brandColors, identityLines, roleColors, type IdentityPart } from "@/lib/ds/identity";
import { isotypeLines } from "@/lib/ds/llms";
import { PRODUCTS_SUMMARY, RELATION, productLines } from "@/lib/ds/products";
import { RESOURCES_SUMMARY, RESOURCE_FILES } from "@/lib/ds/resources";
import * as start from "@/lib/ds/start";
import { partsOf, type PagePart, type PartContent } from "@/lib/ds/parts";
import { AREAS } from "@/lib/routes";

const BASE = "https://inflinds.com";

export const MARKDOWN_SECTIONS: SectionKey[] = SECTIONS.map((section) => section.key).filter((key) => key !== "start");

const NEWS = { label: "Novedades", href: "/design-system/news/", blurb: "Lo que cambió en cómo se ve y cómo se comporta la base, con su fecha." };

export function markdownHref(page: { section: SectionKey; id: string }): string {
  return `/design-system/${page.section}/${page.id}.md`;
}

export function sectionMarkdownHref(section: SectionKey | "news"): string {
  return `/design-system/${section}.md`;
}

function absolute(href: string): string {
  return href.startsWith("/") ? `${BASE}${href}` : href;
}

function cell(text: string): string {
  return text.replaceAll("|", "\\|");
}

function table(head: string[], rows: string[][]): string[] {
  return ["", `| ${head.map(cell).join(" | ")} |`, `|${head.map(() => "-").join("|")}|`, ...rows.map((row) => `| ${row.map(cell).join(" | ")} |`), ""];
}

function ruleLines(ids: string[], href: string): string[] {
  return ids.map((id) => `- [${id}](${BASE}${href}#rule-${id}): ${ruleText(id)}`);
}

function tokenLines(group: "meaning" | "roles" | "status" | "category" | "anchors"): string[] {
  return tokenGroup(group).map((token) => {
    if (group === "anchors") return `- ${token.name}: ${token.hex ?? "sin valor"}`;
    const value = token.light || token.dark ? `${token.light ?? "sin valor"} / ${token.dark ?? "sin valor"}` : "sin valor";
    const contrast = [token.contrastLight, token.contrastDark].filter(Boolean).map((ratio) => `${ratio}:1`);
    const tail = group === "roles" && contrast.length ? ` (${contrast.join(" · ")})` : "";
    const use = group === "meaning" && token.description ? `. ${token.description}` : "";
    return `- ${token.name}: ${value}${tail}${use}`;
  });
}

function swatchLines(part: IdentityPart): string[] {
  switch (part) {
    case "brand":
      return brandColors().map((brand) => `- ${brand.name} (${brand.color}, ${brand.token}): relleno ${brand.fill}; sobre claro ${brand.onLightContrast} ${brand.onLight}; sobre noche ${brand.onNightContrast} ${brand.onNight}. ${brand.status}.`);
    case "role":
      return roleColors().map((role) => `- ${role.name} (${role.color}, ${role.token}): tinta ${role.ink.light} en claro y ${role.ink.dark} en oscuro; fondo suave ${role.soft.light} y ${role.soft.dark}. ${role.status}.`);
    case "backgrounds":
      return IDENTITY.backgrounds.map((background) => `- ${background.name}: ${background.token} · ${anchorHex(background.token)}. ${background.use} ${background.status}.`);
    default:
      return identityLines(part);
  }
}

function catalogLines(): string[] {
  const groups = [
    ["Carpetas", "folder"],
    ["Elementos", "element"],
    ["Añadir", "add"],
  ];
  return [
    ...ISOTYPES.apps.map((app) => `- ${app.name} (${familyLabel(app.family)}): ${app.object}. Línea: ${app.line}. Punto: ${app.point.toLowerCase()}.`),
    ...ISOTYPES.web.map((app) => `- ${app.name}: ${app.object}.`),
    ...groups.map(([title, type]) => `- ${title}: ${ISOTYPES.modules.filter((entry) => entry.type === type).map((entry) => (type === "add" ? entry.name : `${entry.name} (${familyLabel(entry.family)})`)).join(", ")}.`),
    `- Descargar SVG de una app: ${BASE}${FILES_BASE}/<clave>.svg`,
    `- [Descargar los dibujos de una tinta](${BASE}${FILES_BASE}/sprite.svg)`,
  ];
}

function markLines(part: IsotypePart): string[] {
  if (part === "catalog") return catalogLines();
  if (part === "palette") {
    const value = (amount: number) => String(amount).replace(".", ",");
    return [...isotypeLines(part), ...ISOTYPES.colors.steps.map((step) => `- Escalón ${step.step}: L ${value(step.lightness)} · C ${value(step.chroma)}`)];
  }
  if (part === "sizes") return ["Tamaños de prueba: 64, 32 y 24 px."];
  return isotypeLines(part);
}

function blockLines(block: Block, page: DsPage): string[] {
  switch (block.type) {
    case "p":
      return ["", block.text];
    case "h":
      return ["", `### ${block.text}`];
    case "list":
      return block.items.map((item, index) => `${block.ordered ? `${index + 1}.` : "-"} ${item}`);
    case "yesno":
      return ["", `**Sí:** ${block.yes}`, "", `**No:** ${block.no}`];
    case "table":
      return table(block.head, block.rows);
    case "code":
      return ["```", block.text, "```"];
    case "links":
      return block.items.map((item) => {
        const target = PAGES.find((other) => pageHref(other) === item.href);
        return `- [${item.label}](${absolute(target ? markdownHref(target) : item.href)}): ${item.text}`;
      });
    case "rules":
      return ruleLines(block.ids, pageHref(page));
    case "ruleList":
      if (block.scope === "all") {
        return [`Enlace directo de cada regla: ${BASE}${pageHref(page)}#rule-<id>`, ...allRules().map((rule) => `- ${rule.id}: ${rule.text}`)];
      }
      return (block.scope === "foundation" ? foundationRules() : antiPatterns()).map((item) => `- ${item}`);
    case "tokens":
      return [block.group === "anchors" ? "Token: valor." : "Token: claro / oscuro.", ...tokenLines(block.group)];
    case "type":
      return fontData().map((font) => `- Pila ${font.name}: ${font.stack}`);
    case "shape": {
      const shape = shapeData();
      return [
        `- Radios: ${Object.entries(shape.radius).map(([name, value]) => `${name} ${value}`).join(", ")}`,
        `- Alto de control: ${shape.controlHeight}.`,
        `- Espacio: ${Object.entries(shape.space).map(([name, value]) => `space-${name} ${value}`).join(", ")}`,
        `- Tramos desde: ${Object.entries(shape.breakpoint).map(([name, value]) => `${name} ${value}`).join(", ")}`,
      ];
    }
    case "motion":
      return motionTokens().map(([name, value, use]) => `- ${name}: ${value}. ${use}`);
    case "icons":
      return [ICON_NAMES.join(", ")];
    case "isotype":
      return markLines(block.part);
    case "identity":
      return swatchLines(block.part);
    case "example":
    case "sketch":
      return [];
  }
}

function tabLines(blocks: Block[], page: DsPage, seen: Set<string>): string[] {
  const groups = blocks.reduce<Block[][]>((all, block) => {
    if (block.type === "h" || all.length === 0) all.push([block]);
    else all[all.length - 1].push(block);
    return all;
  }, []);
  return groups.flatMap((group) => {
    const heading = group[0].type === "h" ? blockLines(group[0], page) : [];
    const body = group.slice(heading.length ? 1 : 0).flatMap((block) => {
      if (block.type === "p" && block.text === page.summary) return [];
      const lines = blockLines(block, page);
      if (block.type !== "list" && block.type !== "identity") return lines;
      return lines.filter((line) => {
        const key = line.replace(/^(-|\d+\.) /, "");
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    });
    return body.length ? [...heading, ...body] : [];
  });
}

function freshness(page?: DsPage): string {
  if (page?.updatedOn) return `Actualizado: ${page.updatedOn}.`;
  return `Base ${sourceInfo().version}; última novedad del sistema: ${newsEntries()[0]?.date}.`;
}

function finish(lines: string[]): string {
  return `${lines.join("\n").replace(/\n{3,}/g, "\n\n").trim()}\n`;
}

function partHref(page: DsPage, part: PagePart): string {
  return `/design-system/${page.section}/${page.id}-${part.id}.md`;
}

function partMarkdown(page: DsPage, part: PagePart): string {
  const seen = new Set<string>();
  const lines = [`# ${page.title}: ${part.title}`];
  if (page.id === "rules") lines.push("", `Enlace directo de cada regla: ${BASE}${pageHref(page)}#rule-<id>`, "");
  else lines.push("", part.summary, "");
  const content: PartContent[] = part.content(page);
  if (content.every((item): item is Block => item.type !== "lines")) lines.push(...tabLines(content, page, seen));
  else for (const item of content) lines.push(...(item.type === "lines" ? item.lines : blockLines(item, page)));
  lines.push("", "---", `${freshness(page)} Índice: ${BASE}${markdownHref(page)} · Página completa: ${BASE}${pageHref(page)}`);
  return finish(lines);
}

export function pageMarkdown(page: DsPage): string {
  const parts = partsOf(page);
  if (parts.length) {
    return finish([
      `# ${page.title}`,
      "",
      page.summary,
      "",
      "Esta página va en partes. Abre solo la que necesitas.",
      "",
      ...parts.map((part) => `- [${part.title}](${BASE}${partHref(page, part)}): ${part.summary}`),
      "",
      "---",
      `${freshness(page)} Página completa: ${BASE}${pageHref(page)}`,
    ]);
  }
  const seen = new Set<string>();
  const lines = [`# ${page.title}`, "", page.summary];
  if (page.status) lines.push("", `**${STATUS_LABELS[page.status]}.** ${page.statusNote ?? ""}`.trim());
  for (const key of TAB_ORDER) {
    const body = tabLines(page.tabs[key] ?? [], page, seen);
    if (body.length === 0) continue;
    if (page.section !== "method") lines.push("", `## ${TAB_LABELS[key]}`);
    lines.push(...body);
  }
  lines.push("", "---", `${freshness(page)} Página completa, con ejemplos vivos: ${BASE}${pageHref(page)}`);
  return finish(lines);
}

export function sectionMarkdown(key: SectionKey | "news"): string {
  const section = key === "news" ? NEWS : SECTIONS.find((item) => item.key === key)!;
  const summary = key === "products" ? PRODUCTS_SUMMARY : key === "resources" ? RESOURCES_SUMMARY : section.blurb;
  const lines = [`# ${section.label}`, "", summary, ""];
  if (key === "news") {
    lines.push(...newsEntries().map((entry) => `- ${entry.date} · **${entry.topic}.** ${entry.summary}`));
  } else if (key === "products") {
    lines.push(RELATION, "", ...productLines());
  } else if (key === "resources") {
    lines.push(...RESOURCE_FILES.map(([name, href, what]) => `- [${name}](${absolute(href)}): ${what}`));
  } else {
    lines.push(...pagesOf(key).map((page) => `- [${page.title}](${BASE}${markdownHref(page)}): ${page.summary}${page.status ? ` (${STATUS_LABELS[page.status]})` : ""}`));
  }
  lines.push("", "---", `${freshness()} Página completa: ${BASE}${section.href}`);
  return finish(lines);
}

function yesNo(yes: string, no: string): string[] {
  return ["", `**Sí:** ${yes}`, "", `**No:** ${no}`];
}

export function startMarkdown(): string {
  return finish([
    `# ${start.START_TITLE}`,
    "",
    start.START_SUMMARY,
    "",
    `${start.START_AI} [inflinds.com/design-system/llms-full.txt](${BASE}/design-system/llms-full.txt). Índice de páginas sueltas: ${BASE}/design-system/llms.txt`,
    "",
    "## Secciones",
    ...SECTIONS.filter((section) => section.key !== "start").map((section) => `- [${section.label}](${BASE}${sectionMarkdownHref(section.key)}): ${section.blurb}`),
    "",
    `## ${start.BRIDGE_TITLE}`,
    ...start.BRIDGE.map(([title, text]) => `- ${title}: ${text}`),
    "",
    "## Novedades",
    ...newsEntries().slice(0, 3).map((entry) => `- ${entry.date} · ${entry.topic}`),
    `- [Todas](${BASE}${sectionMarkdownHref("news")})`,
    "",
    "## Navegación: cinco áreas, cinco niveles",
    start.NAV_INTRO,
    "",
    "### Las cinco áreas",
    start.NAV_AREAS,
    ...AREAS.map((area) => `- ${area.label} (${area.href}): ${area.blurb}`),
    "",
    "### Barra inferior (solo teléfono)",
    ...yesNo(`${start.TABBAR_YES} ${start.TABBAR_CODE}.`, start.TABBAR_NO),
    "",
    "### Fila de sección (N2, solo teléfono)",
    ...yesNo(start.SECTION_ROW_YES, start.SECTION_ROW_NO),
    "",
    "### Pestañas con línea (N4)",
    ...yesNo(start.UNDERLINE_YES, start.UNDERLINE_NO),
    "",
    "### Los cinco niveles",
    ...start.LEVELS.map(([code, name, text]) => `- ${code} ${name}: ${text}`),
    "",
    "### Vocabulario",
    ...start.VOCABULARY.map(([term, text]) => `- ${term}: ${text}`),
    ...yesNo(start.WORDS_YES, start.WORDS_NO),
    "",
    "---",
    `${freshness()} Página completa: ${BASE}/design-system/`,
  ]);
}

export function markdownFiles(): { path: string[]; body: () => string }[] {
  return [
    { path: ["start.md"], body: startMarkdown },
    ...[...MARKDOWN_SECTIONS, "news" as const].map((key) => ({ path: [`${key}.md`], body: () => sectionMarkdown(key) })),
    ...PAGES.map((page) => ({ path: [page.section, `${page.id}.md`], body: () => pageMarkdown(page) })),
    ...PAGES.flatMap((page) => partsOf(page).map((part) => ({ path: [page.section, `${page.id}-${part.id}.md`], body: () => partMarkdown(page, part) }))),
  ];
}
