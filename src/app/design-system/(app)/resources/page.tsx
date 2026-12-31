import type { Metadata } from "next";
import { PageHead } from "../PageHead";
import { sourceInfo } from "@/lib/ds/model";
import { RESOURCES_SUMMARY, RESOURCE_FILES } from "@/lib/ds/resources";

export const metadata: Metadata = {
  title: "Recursos · Sistema de diseño",
  description: "Tokens y patrones en JSON, llms.txt, índice de búsqueda y logos de Inflinds.",
  alternates: { canonical: "/design-system/resources/", types: { "text/markdown": "/design-system/resources.md" } },
};

export default function ResourcesPage() {
  const info = sourceInfo();
  return (
    <>
      <PageHead
        trail={[{ label: "Sistema de diseño", href: "/design-system/" }, { label: "Recursos" }]}
        title="Recursos"
        summary={RESOURCES_SUMMARY}
      />
      <ul className="divide-y divide-line rounded-2xl border border-line">
        {RESOURCE_FILES.map(([name, href, what]) => (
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
