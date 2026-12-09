import Link from "next/link";
import { Eyebrow } from "@/components/ui";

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

export function PageHead({ eyebrow, title, summary }: { eyebrow: string; title: string; summary?: string }) {
  return (
    <header className="mb-8">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h1 className="mt-3 font-display text-4xl font-extrabold leading-[1.08] tracking-tight text-ink">{title}</h1>
      {summary && <p className="mt-3 max-w-2xl text-lg leading-relaxed text-slate">{summary}</p>}
    </header>
  );
}
