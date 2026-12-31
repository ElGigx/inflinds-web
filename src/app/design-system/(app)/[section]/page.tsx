import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHead, PatternsTabs } from "../PageHead";
import { sectionMarkdownHref } from "@/lib/ds/markdown";
import { SECTIONS, STATUS_LABELS, pageHref, pagesOf, type SectionKey } from "@/lib/ds/model";

const LISTED: SectionKey[] = ["identity", "method", "foundations", "components", "panel-patterns", "site-patterns"];

export function generateStaticParams() {
  return LISTED.map((section) => ({ section }));
}

export async function generateMetadata({ params }: { params: Promise<{ section: string }> }): Promise<Metadata> {
  const { section } = await params;
  const def = SECTIONS.find((item) => item.key === section);
  if (!def) return {};
  return { title: `${def.label} · Sistema de diseño`, description: def.blurb, alternates: { canonical: def.href, types: { "text/markdown": sectionMarkdownHref(def.key) } } };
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
              {page.status && <span className="mt-3 block text-xs font-bold text-slate">{STATUS_LABELS[page.status]}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
