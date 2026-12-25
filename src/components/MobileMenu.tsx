"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { composerAllowed } from "@/lib/composer-presence";
import { BLOG_SECTIONS, PRODUCTS, SERVICE_SECTIONS, TOOL_SECTIONS } from "@/lib/routes";

const GROUPS = [
  { label: "Productos", links: PRODUCTS.map((product) => ({ label: product.label, href: product.href })) },
  { label: "Herramientas", links: TOOL_SECTIONS.map((item) => (item.href === "/tools/" ? { ...item, label: "Todas las herramientas" } : item)) },
  { label: "Servicios", links: SERVICE_SECTIONS },
  { label: "Recursos", links: BLOG_SECTIONS },
];

export default function MobileMenu() {
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    dialogRef.current?.close();
  }, [pathname]);

  const groups = composerAllowed(pathname)
    ? GROUPS
    : [...GROUPS, { label: "Cuenta", links: [{ label: "Entrar a tu cuenta", href: "/login/" }] }];

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-label="Abrir menú"
        aria-haspopup="dialog"
        onClick={() => dialogRef.current?.showModal()}
        className="-ml-2 grid h-11 w-11 place-items-center rounded-lg text-white focus-visible:outline-2 focus-visible:outline-human"
      >
        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </button>
      <dialog
        ref={dialogRef}
        aria-label="Menú"
        onClick={(event) => {
          if (event.target === event.currentTarget || (event.target as Element).closest("a")) event.currentTarget.close();
        }}
        className="m-0 h-dvh max-h-none w-[min(20rem,85vw)] overflow-y-auto bg-night p-0 text-white backdrop:bg-night/60"
      >
        <div className="p-4 pb-10">
          <button
            type="button"
            aria-label="Cerrar menú"
            onClick={() => dialogRef.current?.close()}
            className="grid h-11 w-11 place-items-center rounded-lg text-2xl focus-visible:outline-2 focus-visible:outline-human"
          >
            <span aria-hidden="true">×</span>
          </button>
          <nav aria-label="Principal">
            {groups.map((group) => (
              <div key={group.label} className="mt-4 border-t border-white/10 pt-4">
                <p className="text-xs font-bold uppercase tracking-[0.18em] text-yellow">{group.label}</p>
                <ul className="mt-1">
                  {group.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        aria-current={link.href === pathname ? "page" : undefined}
                        className="flex min-h-11 items-center justify-between gap-2 text-base text-fog-200 aria-[current=page]:font-bold aria-[current=page]:text-white"
                      >
                        {link.label}
                        <span aria-hidden="true" className="text-fog-500">›</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
      </dialog>
    </div>
  );
}
