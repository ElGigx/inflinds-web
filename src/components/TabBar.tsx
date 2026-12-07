"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon from "./Icon";
import { AREAS, areaOf } from "@/lib/routes";

export default function TabBar() {
  const pathname = usePathname();
  const current = areaOf(pathname);

  return (
    <>
      <div aria-hidden="true" className="h-[calc(var(--tabbar-h)+env(safe-area-inset-bottom))] bg-night lg:hidden" />
      <nav aria-label="Áreas" className="tabbar">
        <ul className="grid grid-cols-5">
          {AREAS.map((area) => (
            <li key={area.key}>
              <Link
                href={area.href}
                aria-current={current === area.key ? "page" : undefined}
                className="tabbar-link"
              >
                <Icon name={area.icon} className="h-5 w-5" />
                <span>{area.label}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
