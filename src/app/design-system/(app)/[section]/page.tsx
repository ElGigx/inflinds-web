import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHead, PatternsTabs } from "../PageHead";
import { SECTIONS, pageHref, pagesOf, type SectionKey } from "@/lib/ds/model";
import { pageMetadata } from "@/lib/page-metadata";

const LISTED: SectionKey[] = ["foundations", "components", "panel-patterns", "site-patterns"];

export function generateStaticParams() {
  return LISTED.map((section) => ({ section }));
}

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }): Promise<Metadata> {
  const { section } = await params;
  const def = SECTIONS.find((item) => item.key === section);
  if (!def) return {};
  const count = pagesOf(def.key).length;
  const extras = count > 0 ? [`${count} páginas de referencia del sistema de diseño de Inflinds.`] : [];
  return pageMetadata({ title: `${def.label} · Sistema de diseño`, description: def.blurb, descriptionExtras: extras, path: def.href });
}

export default async function SectionPage({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  const def = SECTIONS.find((item) => item.key === section);
  if (!def || !LISTED.includes(def.key)) notFound();
  const pages = pagesOf(def.key);
  return (
    <>
      {(def.key === "panel-patterns" || def.key === "site-patterns") && <PatternsTabs current={def.key} />}
      <PageHead trail={[{ label: "Sistema de diseño", href: "/design-system/" }, { label: def.label }]} title={def.label} summary={def.blurb} />
      <ul className="grid gap-3 sm:grid-cols-2">
        {pages.map((page) => (
          <li key={page.id}>
            <Link href={pageHref(page)} className="card-link block h-full rounded-2xl border border-line bg-paper p-5">
              <span className="block font-display text-lg font-extrabold text-ink">{page.title}</span>
              <span className="mt-1 block text-sm leading-snug text-slate">{page.summary}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
