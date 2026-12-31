import type { Metadata } from "next";
import Link from "next/link";
import { PageHead } from "./PageHead";
import NavigationSection from "./NavigationSection";
import { SECTIONS, newsEntries } from "@/lib/ds/model";
import { BRIDGE, BRIDGE_TITLE, START_AI, START_SUMMARY, START_TITLE } from "@/lib/ds/start";

export const metadata: Metadata = {
  title: "Sistema de diseño",
  description: "La base común de Inflinds, Merez, Learn y Llévalo: fundamentos, componentes y patrones de panel y de sitio, con ejemplos vivos.",
  alternates: { canonical: "/design-system/", types: { "text/markdown": "/design-system/start.md" } },
};

export default function StartPage() {
  const latest = newsEntries().slice(0, 3);
  return (
    <>
      <PageHead
        trail={[{ label: "Sistema de diseño" }]}
        title={START_TITLE}
        summary={START_SUMMARY}
      />
      <p className="mb-6 text-sm text-ink">
        {START_AI}{" "}
        <a href="/design-system/llms-full.txt" className="break-all font-bold underline decoration-human-line decoration-2 underline-offset-4">
          inflinds.com/design-system/llms-full.txt
        </a>
      </p>
      <ul className="grid gap-3 sm:grid-cols-2">
        {SECTIONS.filter((section) => section.key !== "start").map((section) => (
          <li key={section.key}>
            <Link href={section.href} className="card-link block h-full rounded-2xl border border-line bg-paper p-5">
              <span className="block font-display text-lg font-extrabold text-ink">{section.label}</span>
              <span className="mt-1 block text-sm leading-snug text-slate">{section.blurb}</span>
            </Link>
          </li>
        ))}
      </ul>

      <section className="mt-14" aria-labelledby="puente">
        <h2 id="puente" className="font-display text-2xl font-extrabold text-ink">{BRIDGE_TITLE}</h2>
        <ol className="mt-5 grid gap-3 sm:grid-cols-2">
          {BRIDGE.map(([title, text], index) => (
            <li key={title} className="flex gap-4 rounded-2xl border border-line bg-paper p-4">
              <span className="font-display text-3xl font-extrabold leading-none text-figure">{index + 1}</span>
              <span>
                <span className="block font-display text-base font-extrabold text-ink">{title}</span>
                <span className="mt-1 block text-sm leading-relaxed text-slate">{text}</span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-14" aria-labelledby="novedades">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="novedades" className="font-display text-2xl font-extrabold text-ink">Novedades</h2>
          <Link href="/design-system/news/" className="link-sales text-sm">
            Ver todas <span aria-hidden="true">→</span>
          </Link>
        </div>
        <ul className="mt-5 space-y-3">
          {latest.map((entry) => (
            <li key={entry.id} className="rounded-2xl border border-line bg-paper p-4">
              <time dateTime={entry.date} className="font-mono text-xs text-slate">{entry.date}</time>
              <p className="mt-1 font-display font-extrabold text-ink">{entry.topic}</p>
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-6 [&_section]:py-10 [&_h2]:text-ink">
        <NavigationSection />
      </div>
    </>
  );
}
