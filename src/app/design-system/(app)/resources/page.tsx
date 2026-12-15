import type { Metadata } from "next";
import { PageHead } from "../PageHead";
import { sourceInfo } from "@/lib/ds/model";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "Recursos · Sistema de diseño",
  description: "Tokens y patrones en JSON, llms.txt, índice de búsqueda y logos de Inflinds.",
  descriptionExtras: ["Todo con direcciones estables, para personas y para agentes de IA."],
  path: "/design-system/resources/",
});

const FILES = [
  ["Tokens", "/design-system/tokens.json", "Roles de color, familias, tipografía y forma, en claro y oscuro."],
  ["Patrones", "/design-system/patterns.json", "Los patrones de panel y las reglas que los gobiernan."],
  ["Índice de búsqueda", "/design-system/search-index.json", "Todas las páginas, tokens y reglas con su dirección estable."],
  ["llms.txt", "/design-system/llms.txt", "Resumen para agentes de IA con enlaces a cada página."],
  ["Logo de Inflinds", "/brand/logo.svg", "Versión para fondo claro."],
  ["Logo de Inflinds en blanco", "/brand/logo-blanco.svg", "Versión para fondo noche."],
  ["Ícono", "/brand/favicon.svg", "Ícono del estudio."],
  ["Mapa del sitio", "/sitemap.xml", "Incluye cada página de este sistema."],
];

export default function ResourcesPage() {
  const info = sourceInfo();
  return (
    <>
      <PageHead
        trail={[{ label: "Sistema de diseño", href: "/design-system/" }, { label: "Recursos" }]}
        title="Recursos"
        summary="Todo lo que sirve a una persona, a un socio o a un agente para usar esta base."
      />
      <ul className="divide-y divide-line rounded-2xl border border-line">
        {FILES.map(([name, href, what]) => (
          <li key={href} className="flex flex-wrap items-baseline justify-between gap-2 p-4">
            <span>
              <a href={href} className="font-bold text-ink-900 underline decoration-human-line decoration-2 underline-offset-4">
                {name}
              </a>
              <span className="mt-0.5 block text-sm text-slate">{what}</span>
            </span>
            <code className="font-mono text-xs text-slate">{href}</code>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-xs text-slate">Versión de la base: {info.version}.</p>
    </>
  );
}
