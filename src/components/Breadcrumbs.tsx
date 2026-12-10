import Link from "next/link";

export type Crumb = { label: string; href?: string };

/*
 * Miga de pan de las páginas públicas: una sola línea; si no cabe, se recorta
 * el tramo intermedio y el último queda entero. El último tramo es el actual y
 * no es enlace.
 */
export default function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Miga de pan" className="mb-3 min-w-0">
      <ol className="flex items-baseline gap-1.5 overflow-hidden text-xs leading-4 text-slate">
        {items.map((crumb, index) => {
          const current = index === items.length - 1;
          return (
            <li key={`${crumb.label}-${index}`} className={`flex items-baseline gap-1.5 ${current ? "flex-none whitespace-nowrap" : "min-w-0"}`}>
              {index > 0 && (
                <span aria-hidden="true" className="flex-none opacity-60">
                  /
                </span>
              )}
              {crumb.href && !current ? (
                <Link
                  href={crumb.href}
                  className="min-w-0 truncate rounded-sm underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span aria-current={current ? "page" : undefined} className="truncate">
                  {crumb.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
