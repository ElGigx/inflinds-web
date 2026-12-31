import { PAGES, SECTIONS, newsEntries } from "@/lib/ds/model";
import { markdownHref, sectionMarkdownHref } from "@/lib/ds/markdown";
import { RELATION, productLines } from "@/lib/ds/products";

export const dynamic = "force-static";

const BASE = "https://inflinds.com";

export function GET() {
  const lines = [
    "# Sistema de diseño de Inflinds",
    "",
    "> La base común de Inflinds, Merez, Learn y Llévalo: fundamentos, componentes y patrones de panel y de sitio. Cada página tiene pestañas Uso, Comportamiento, Código y Accesibilidad, con direcciones estables.",
    "",
    "## Para empezar",
    "- Abre solo la página que necesitas: cada enlace terminado en .md es esa página en texto corto. La misma página con ejemplos vivos: quita .md y termina en /.",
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
  for (const section of SECTIONS) {
    const pages = PAGES.filter((page) => page.section === section.key);
    const link = section.key === "start" ? section.href : sectionMarkdownHref(section.key);
    lines.push("", `## ${section.label}`, `- [${section.label}](${BASE}${link}): ${section.blurb}`);
    for (const page of pages) lines.push(`- [${page.title}](${BASE}${markdownHref(page)}): ${page.summary}`);
  }
  const latest = newsEntries()[0];
  if (latest) lines.push("", `Última novedad: ${latest.date}, ${latest.topic}.`);
  return new Response(lines.join("\n") + "\n", { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
