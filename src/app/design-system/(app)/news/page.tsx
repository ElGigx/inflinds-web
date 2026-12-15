import type { Metadata } from "next";
import { PageHead } from "../PageHead";
import { newsEntries } from "@/lib/ds/model";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "Novedades · Sistema de diseño",
  description: "Decisiones fechadas de la base común: qué cambió en cómo se ve y cómo se comporta.",
  descriptionExtras: ["Sistema de diseño de Inflinds: la base que comparten sus productos."],
  path: "/design-system/news/",
});

export default function NewsPage() {
  const entries = newsEntries();
  return (
    <>
      <PageHead trail={[{ label: "Sistema de diseño", href: "/design-system/" }, { label: "Novedades" }]} title="Novedades" summary="Lo que cambió en cómo se ve y cómo se comporta la base, con su fecha." />
      <ol className="space-y-4">
        {entries.map((entry) => (
          <li key={entry.id} id={entry.id} className="rounded-2xl border border-line bg-paper p-5 scroll-mt-20">
            <time dateTime={entry.date} className="font-mono text-xs text-slate">
              {entry.date}
            </time>
            <h2 className="mt-1 font-display text-lg font-extrabold text-ink">{entry.topic}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink">{entry.summary}</p>
          </li>
        ))}
      </ol>
    </>
  );
}
