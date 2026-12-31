import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageHead, PatternsTabs } from "../../PageHead";
import DsBlocks from "@/components/ds/DsBlocks";
import DsTabs from "@/components/ds/DsTabs";
import { markdownHref } from "@/lib/ds/markdown";
import { PAGES, SECTIONS, STATUS_LABELS, TAB_LABELS, TAB_ORDER, findPage, pageHref, type SectionKey } from "@/lib/ds/model";

export function generateStaticParams() {
  return PAGES.map((page) => ({ section: page.section, id: page.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ section: string; id: string }> }): Promise<Metadata> {
  const { section, id } = await params;
  const page = findPage(section as SectionKey, id);
  if (!page) return {};
  return { title: `${page.title} · Sistema de diseño`, description: page.summary, alternates: { canonical: pageHref(page), types: { "text/markdown": markdownHref(page) } } };
}

export default async function DesignSystemPage({ params }: { params: Promise<{ section: string; id: string }> }) {
  const { section, id } = await params;
  const page = findPage(section as SectionKey, id);
  if (!page) notFound();
  const sectionDef = SECTIONS.find((item) => item.key === page.section);
  const tabs = TAB_ORDER.filter((key) => (page.tabs[key]?.length ?? 0) > 0).map((key) => ({
    key,
    label: TAB_LABELS[key],
    content: <DsBlocks blocks={page.tabs[key] ?? []} />,
  }));
  return (
    <>
      {(page.section === "panel-patterns" || page.section === "site-patterns") && <PatternsTabs current={page.section} />}
      <PageHead
        trail={[
          { label: "Sistema de diseño", href: "/design-system/" },
          { label: sectionDef?.label ?? "", href: sectionDef?.href },
          { label: page.title },
        ]}
        title={page.title}
        summary={page.summary}
      />
      {page.status && (
        <p className="mb-6 rounded-lg bg-paper-soft px-4 py-3 text-sm text-ink">
          <strong>{STATUS_LABELS[page.status]}.</strong> {page.statusNote}
        </p>
      )}
      {page.section === "method" ? tabs[0]?.content : <DsTabs tabs={tabs} />}
      {page.updatedOn && <p className="mt-10 text-xs text-slate">Actualizado: {page.updatedOn}</p>}
    </>
  );
}
