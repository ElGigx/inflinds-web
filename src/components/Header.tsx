"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Logo from "./Logo";
import { AREAS, areaOf } from "@/lib/routes";

export default function Header() {
  const pathname = usePathname();
  const current = areaOf(pathname);
  const main = AREAS.filter((area) => area.key !== "account");
  const account = AREAS.find((area) => area.key === "account")!;

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-night/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-6 px-5">
        <Logo light />
        <nav aria-label="Principal" className="hidden items-center gap-1 lg:flex">
          {main.map((area) => (
            <Link
              key={area.key}
              href={area.href}
              aria-current={current === area.key ? "page" : undefined}
              className="topbar-link"
            >
              {area.label}
            </Link>
          ))}
        </nav>
        <Link
          href={account.href}
          aria-current={current === account.key ? "page" : undefined}
          className="hidden min-h-11 items-center rounded-full border-[1.5px] border-white/30 px-4 text-sm font-bold text-white transition-colors hover:border-yellow hover:text-yellow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-yellow aria-[current=page]:border-yellow aria-[current=page]:text-yellow lg:inline-flex"
        >
          Cuenta
        </Link>
      </div>
    </header>
  );
}
