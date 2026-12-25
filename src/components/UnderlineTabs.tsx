"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export type UnderlineTab = { label: string; href: string };

export default function UnderlineTabs({ tabs, label, current }: { tabs: UnderlineTab[]; label: string; current?: string }) {
  const pathname = usePathname();
  const path = current ?? (pathname.endsWith("/") ? pathname : `${pathname}/`);

  return (
    <nav aria-label={label}>
      <ul className="underline-tabs">
        {tabs.map((tab) => (
          <li key={tab.href}>
            <Link href={tab.href} aria-current={tab.href === path ? "page" : undefined} className="underline-tab">
              {tab.label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
