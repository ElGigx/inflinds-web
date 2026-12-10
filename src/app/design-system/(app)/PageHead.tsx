import Link from "next/link";
import Breadcrumbs, { type Crumb } from "@/components/Breadcrumbs";
import InfoPeek from "@/components/InfoPeek";

export function PatternsTabs({ current }: { current: "panel-patterns" | "site-patterns" }) {
  const items = [
    { key: "panel-patterns", label: "Panel", href: "/design-system/panel-patterns/" },
    { key: "site-patterns", label: "Sitio", href: "/design-system/site-patterns/" },
  ];
  return (
    <div className="underline-tabs mb-6" role="navigation" aria-label="Tipo de patrón">
      {items.map((item) => (
        <Link key={item.key} href={item.href} aria-current={current === item.key ? "page" : undefined} className="underline-tab">
          {item.label}
        </Link>
      ))}
    </div>
  );
}

export function PageHead({ trail, title, summary }: { trail: Crumb[]; title: string; summary?: string }) {
  return (
    <header className="page-head mb-8">
      <Breadcrumbs items={trail} />
      <div className="page-head-title-line">
        <h1 className="page-head-title font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink">
          {summary ? (
            <InfoPeek variant="title" title={title}>
              {summary}
            </InfoPeek>
          ) : (
            title
          )}
        </h1>
        {summary && (
          <InfoPeek variant="icon" className="page-head-peek" title={title} label={`Más información sobre ${title}`}>
            {summary}
          </InfoPeek>
        )}
      </div>
    </header>
  );
}
