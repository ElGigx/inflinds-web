import type { ReactNode } from "react";

export function Kicker({ children, dark = false }: { children: ReactNode; dark?: boolean }) {
  return (
    <p
      className={`font-display font-bold text-xs uppercase tracking-[0.18em] ${
        dark ? "text-yellow" : "text-brand-600"
      }`}
    >
      {children}
    </p>
  );
}

export function ChipRow({
  items,
  label,
  wrap = false,
}: {
  items: { text: string; href?: string }[];
  label: string;
  wrap?: boolean;
}) {
  const base = "inline-flex min-h-11 items-center whitespace-nowrap font-display font-bold text-xs uppercase tracking-[0.18em] text-ink";
  return (
    <ul aria-label={label} className={wrap ? "flex flex-wrap gap-x-6" : "-mx-5 flex gap-6 overflow-x-auto px-5"}>
      {items.map((it) => (
        <li key={it.text} className="shrink-0 border-b border-line">
          {it.href ? (
            <a href={it.href} className={`${base} underline decoration-human-line decoration-2 underline-offset-4 hover:decoration-human-ink`}>
              {it.text}
            </a>
          ) : (
            <span className={base}>{it.text}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

export function ExternalLink({
  href,
  children,
  className = "",
}: {
  href: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <a href={href} target="_blank" rel="noopener me" className={className}>
      {children}
    </a>
  );
}
