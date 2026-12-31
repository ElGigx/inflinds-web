import { PAGES, SECTIONS, newsEntries } from "@/lib/ds/model";
import { markdownHref, sectionMarkdownHref } from "@/lib/ds/markdown";
import { RELATION, productLines } from "@/lib/ds/products";

export const dynamic = "force-static";

const BASE = "https://inflinds.com";

const MOST_USED = [
  "foundations/color",
  "foundations/grid",
  "foundations/typography",
  "foundations/rules",
  "components/buttons",
  "components/which-piece",
  "panel-patterns/sheet-modal",
  "panel-patterns/list-page",
  "panel-patterns/composer",
  "panel-patterns/human-vs-ai",
];

export function GET() {
  const lines = [
    "# Sistema de diseño de Inflinds",
    "",
    "> La base común de Inflinds, Merez, Learn y Llévalo: fundamentos, componentes y patrones de panel y de sitio. Cada página tiene pestañas Uso, Comportamiento, Código y Accesibilidad, con direcciones estables.",
    "",
    "## Para empezar",
    "- Abre solo la página que necesitas: cada enlace terminado en .md es esa página en texto corto. Cada .md termina con el enlace a su página completa, con ejemplos vivos.",
    `- [Todo en un solo archivo](${BASE}/design-system/llms-full.txt): método, reglas, patrones y tokens completos en texto plano.`,
    "",
    "## Sistemas de cada producto",
    RELATION,
    ...productLines(),
    "",
    "## Datos",
    `- [Tokens](${BASE}/design-system/tokens.json): roles de color, tipografía y forma.`,
    `- [Patrones](${BASE}/design-system/patterns.json): patrones de panel y reglas.`,
    `- [Índice de búsqueda](${BASE}/design-system/search-index.json)`,
    `- [Novedades](${BASE}/design-system/news.md): decisiones fechadas.`,
  ];
  lines.push("", "## Secciones", "Cada índice enlaza todas sus páginas.");
  for (const section of SECTIONS) lines.push(`- [${section.label}](${BASE}${sectionMarkdownHref(section.key)}): ${section.blurb}`);
  lines.push("", "## Lo más usado");
  for (const key of MOST_USED) {
    const page = PAGES.find((item) => `${item.section}/${item.id}` === key);
    if (!page) throw new Error(`Unknown page ${key}`);
    lines.push(`- [${page.title}](${BASE}${markdownHref(page)}): ${page.summary.split(/[:.;]/)[0]}.`);
  }
  const latest = newsEntries()[0];
  if (latest) lines.push("", `Última novedad: ${latest.date}, ${latest.topic}.`);
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
