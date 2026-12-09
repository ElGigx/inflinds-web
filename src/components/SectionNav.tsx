"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BLOG_SECTIONS, SERVICE_SECTIONS, TOOL_SECTIONS, type ToolSection } from "@/lib/routes";

type Group = { label: string; items: ToolSection[] };

const GROUPS: Group[] = [
  { label: "Herramientas", items: TOOL_SECTIONS },
  { label: "Recursos", items: BLOG_SECTIONS },
  { label: "Servicios", items: SERVICE_SECTIONS },
];

const ALIASES: Record<string, string> = { "/gigx/portfolio/": "/gigx/" };

function normalize(pathname: string) {
  return pathname.endsWith("/") ? pathname : `${pathname}/`;
}

export default function SectionNav() {
  const raw = normalize(usePathname());
  const pathname = ALIASES[raw] ?? raw;
  const group = GROUPS.find((candidate) => candidate.items.some((item) => item.href === pathname));
  if (!group) return null;

  return (
    <div className="border-b border-ink/15 bg-surface dark:border-white/15 dark:bg-night-800 lg:hidden">
      <div className="mx-auto max-w-6xl px-5">
        <nav aria-label={`Secciones de ${group.label}`}>
          <ul className="option-row">
            {group.items.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={item.href === pathname ? "page" : undefined}
                  className="option-pill"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
