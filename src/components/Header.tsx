"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import Icon from "./Icon";
import ContactBar from "./ContactBar";
import Logo from "./Logo";
import { PrimaryButton } from "./ui";
import { apps, services, toolbox } from "@/lib/site";
import { PRODUCTS, areaOf, toolHref, toolKindLabel } from "@/lib/routes";
import { FAMILIES, FAMILY_ORDER, familyOf } from "@/lib/tool-taxonomy";

type MenuKey = "products" | "tools" | "services" | "resources";

const quickLinks = [
  { label: "Precios", href: "https://www.merez.co/pricing/", icon: "banknote" },
  { label: "Entrar al panel", href: "https://app.merez.co", icon: "grid" },
  { label: "Documentación", href: "https://docs.merez.co", icon: "file" },
];

const PRODUCT_GROUPS = [
  {
    kind: "platform",
    label: "Plataformas",
    desc: "Para operar tu negocio",
    icon: "layers",
    items: PRODUCTS.filter((product) => product.kind === "platform"),
  },
  {
    kind: "marketplace",
    label: "Marketplace",
    desc: "Para vender",
    icon: "truck",
    items: PRODUCTS.filter((product) => product.kind === "marketplace"),
  },
];

const resourceGroups = [
  {
    label: "Blog",
    desc: "Artículos y guías",
    icon: "edit",
    items: [
      { label: "Artículos", desc: "Ideas y criterios de trabajo", href: "/blog/", icon: "edit" },
      { label: "Guías", desc: "Respuestas claras para decidir y hacer", href: "/blog/#seccion-help", icon: "clipboard" },
      { label: "Autores", desc: "Quiénes escriben", href: "/blog/#authors", icon: "users" },
    ],
    cta: { label: "Ver el blog", href: "/blog/" },
  },
  {
    label: "Bitácora",
    desc: "Registro de cambios",
    icon: "file",
    items: [
      { label: "Bitácora", desc: "Lo que construimos y aprendimos", href: "/log/", icon: "file" },
    ],
    cta: { label: "Ver la bitácora", href: "/log/" },
  },
  {
    label: "Design system",
    desc: "Cómo se ve y se arma Inflinds",
    icon: "layers",
    items: [
      { label: "Design system", desc: "Tokens, componentes y patrones de uso", href: "/design-system/", icon: "layers" },
    ],
    cta: { label: "Abrir el design system", href: "/design-system/" },
  },
];

const featuredTools = ["vat-and-totals", "percentages", "sale-price"].flatMap((slug) =>
  toolbox.filter((tool) => tool.slug === slug),
);

export default function Header() {
  const pathname = usePathname();
  const current = areaOf(pathname);
  const [menu, setMenu] = useState<MenuKey | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu(null);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    setMenu(null);
  }, [pathname]);

  const enter = (key: MenuKey) => {
    if (timer.current) clearTimeout(timer.current);
    setMenu(key);
  };

  const leave = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setMenu(null), 120);
  };

  const counts = FAMILY_ORDER.map((key) => ({
    key,
    count: toolbox.filter((tool) => familyOf(tool.slug) === key).length,
  }));

  const linkBase = "rounded-lg px-3 py-2 text-sm font-bold transition-colors";
  const inactive = "text-fog-300 hover:text-white hover:bg-white/5";
  const active = "text-yellow bg-white/5";

  return (
    <header className="sticky top-0 z-50 bg-night/90 backdrop-blur-md border-b border-white/10">
      <div className="mx-auto max-w-6xl px-5 h-16 flex items-center justify-between">
        <Logo light />

        <div className="flex items-center gap-1 lg:hidden">
          <ContactBar />
        </div>

        <nav className="hidden lg:flex items-center gap-1" aria-label="Principal">
          <div
            className="relative"
            onMouseEnter={() => enter("products")}
            onMouseLeave={leave}
          >
            <button
              type="button"
              aria-expanded={menu === "products"}
              aria-haspopup="true"
              aria-current={current === "products" ? "page" : undefined}
              onClick={() => setMenu(menu === "products" ? null : "products")}
              className={`inline-flex items-center gap-1 ${linkBase} ${
                current === "products" || menu === "products" ? active : inactive
              }`}
            >
              Productos
              <Icon
                name="chevron-down"
                className={`h-3.5 w-3.5 transition-transform motion-reduce:transition-none ${
                  menu === "products" ? "rotate-180" : ""
                }`}
              />
            </button>

            {menu === "products" && (
              <div className="fixed left-1/2 top-16 z-50 max-h-[calc(100vh-5rem)] w-[min(1120px,calc(100vw-2rem))] -translate-x-1/2 overflow-y-auto rounded-3xl border border-white/10 bg-night-800 p-4 shadow-layer">
                <div className="mb-3 flex items-end justify-between gap-4 px-1">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-yellow">
                      Productos
                    </p>
                    <p className="mt-1 font-display text-lg font-extrabold leading-tight text-white">
                      Plataformas para operar y un marketplace para vender.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-[1.4fr_1fr] gap-3">
                  {PRODUCT_GROUPS.map((group) => (
                    <div key={group.kind} className="flex flex-col rounded-2xl bg-white/5 p-4">
                      <div className="flex items-center gap-3">
                        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-yellow/15 text-yellow">
                          <Icon name={group.icon} className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="font-display text-base font-bold text-white">{group.label}</p>
                          <p className="text-xs text-fog-400">{group.desc}</p>
                        </div>
                      </div>
                      <div className={`mt-3 grid gap-1.5 ${group.items.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
                        {group.items.map((product) => (
                          <div key={product.key} className="flex flex-col rounded-lg px-2.5 py-2.5 hover:bg-white/10">
                            <Link
                              href={product.href}
                              onClick={() => setMenu(null)}
                              className="flex items-start gap-2.5"
                            >
                              <Image
                                src={product.logo}
                                alt=""
                                width={36}
                                height={36}
                                className="mt-0.5 h-9 w-9 shrink-0 rounded-lg ring-1 ring-white/10"
                              />
                              <span className="min-w-0">
                                <span className="block text-xs font-bold text-white">{product.label}</span>
                                <span className="mt-1 block text-[11px] leading-snug text-fog-300">
                                  {product.tagline}
                                </span>
                              </span>
                            </Link>
                            <a
                              href={product.external}
                              target="_blank"
                              rel="noreferrer"
                              onClick={() => setMenu(null)}
                              className="mt-2 inline-flex items-center gap-1 pl-[46px] text-[11px] font-bold text-yellow hover:underline"
                            >
                              {product.host} <span aria-hidden="true">↗</span>
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-night px-4 py-3">
                  <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                    {quickLinks.map((item) => (
                      <a
                        key={item.href}
                        href={item.href}
                        target="_blank"
                        rel="noreferrer"
                        onClick={() => setMenu(null)}
                        className="inline-flex items-center gap-1.5 text-[13px] font-bold text-fog-200 hover:text-white"
                      >
                        <Icon name={item.icon} className="h-3.5 w-3.5 text-yellow" />
                        {item.label}
                      </a>
                    ))}
                  </div>
                  <Link
                    href="/products/"
                    onClick={() => setMenu(null)}
                    className="inline-flex items-center gap-1 text-[13px] font-bold text-yellow hover:underline"
                  >
                    Ver todos los productos <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
            )}
          </div>

          <div
            className="relative"
            onMouseEnter={() => enter("tools")}
            onMouseLeave={leave}
          >
            <button
              type="button"
              aria-expanded={menu === "tools"}
              aria-haspopup="true"
              aria-current={current === "tools" ? "page" : undefined}
              onClick={() => setMenu(menu === "tools" ? null : "tools")}
              className={`inline-flex items-center gap-1 ${linkBase} ${
                current === "tools" || menu === "tools" ? active : inactive
              }`}
            >
              Herramientas
              <Icon
                name="chevron-down"
                className={`h-3.5 w-3.5 transition-transform motion-reduce:transition-none ${
                  menu === "tools" ? "rotate-180" : ""
                }`}
              />
            </button>

            {menu === "tools" && (
              <div className="fixed left-1/2 top-16 z-50 max-h-[calc(100vh-5rem)] w-[min(1120px,calc(100vw-2rem))] -translate-x-1/2 overflow-y-auto rounded-3xl border border-white/10 bg-night-800 p-4 shadow-layer">
                <div className="mb-3 flex items-end justify-between gap-4 px-1">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-yellow">
                      Herramientas
                    </p>
                    <p className="mt-1 font-display text-lg font-extrabold leading-tight text-white">
                      Herramientas gratis para hoy. Apps para operar.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-[1.15fr_1fr] gap-3">
                  <div className="flex flex-col rounded-2xl bg-white/5 p-4">
                    <div className="flex items-center gap-3">
                      <span className="grid h-10 w-10 place-items-center rounded-2xl bg-yellow/15 text-yellow">
                        <Icon name="calculator" className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="font-display text-base font-bold text-white">Herramientas gratis</p>
                        <p className="text-xs text-fog-400">
                          {toolbox.length} · muchas calculadoras
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-1">
                      {counts.map(({ key: familyKey, count }) => {
                        const meta = FAMILIES[familyKey];
                        return (
                          <Link
                            key={familyKey}
                            href={`/tools/free/#familia-${familyKey}`}
                            onClick={() => setMenu(null)}
                            className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-white/10"
                          >
                            <Icon name={meta.icon} className={`h-4 w-4 ${meta.darkIconClass}`} />
                            <span className="text-xs font-bold text-fog-200">
                              {meta.label}
                            </span>
                            <span className="ml-auto text-[11px] font-bold text-fog-300">{count}</span>
                          </Link>
                        );
                      })}
                    </div>
                    <div className="mb-3 mt-3 border-t border-white/10 pt-3">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-fog-400">
                        Destacadas
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {featuredTools.map((tool) => (
                          <Link
                            key={tool.slug}
                            href={`/tools/${tool.slug}/`}
                            onClick={() => setMenu(null)}
                            className="rounded-full bg-white/5 px-2.5 py-1 text-[11px] font-bold text-fog-200 hover:bg-white/10"
                          >
                            {tool.title}
                          </Link>
                        ))}
                      </div>
                    </div>
                    <div className="mt-auto pt-3">
                      <Link
                        href="/tools/free/"
                        onClick={() => setMenu(null)}
                        className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2.5 text-xs font-bold text-yellow hover:bg-white/10"
                      >
                        Ver las {toolbox.length} herramientas gratis
                        <span aria-hidden="true">→</span>
                      </Link>
                    </div>
                  </div>

                  <div className="flex flex-col rounded-2xl bg-white/5 p-4">
                    <div className="flex items-center gap-3">
                      <span className="grid h-10 w-10 place-items-center rounded-2xl bg-magenta/15 text-magenta-text">
                        <Icon name="receivables" className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="font-display text-base font-bold text-white">Apps</p>
                        <p className="text-xs text-fog-400">
                          {apps.length} · se quedan abiertas
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 space-y-1.5">
                      {apps.map((app) => (
                        <div
                          key={app.slug}
                          className="flex items-start gap-2.5 rounded-lg px-2.5 py-2.5 hover:bg-white/10"
                        >
                          <Link
                            href={toolHref(app.slug)}
                            onClick={() => setMenu(null)}
                            className="flex min-w-0 flex-1 items-start gap-2.5"
                          >
                            <Image
                              src={`/tools/${app.slug}/icons/icon-192.png`}
                              alt=""
                              width={36}
                              height={36}
                              className="mt-0.5 h-9 w-9 shrink-0 rounded-lg ring-1 ring-white/10"
                            />
                            <span className="min-w-0">
                              <span className="block text-xs font-bold text-white">
                                {app.title}
                              </span>
                              <span className="block text-[10px] font-bold uppercase tracking-[0.12em] text-fog-400">
                                {toolKindLabel(app.slug)}
                              </span>
                              <span className="mt-1 block text-[11px] leading-snug text-fog-300">
                                {app.promise}
                              </span>
                            </span>
                          </Link>
                          <Link
                            href={`/tools/${app.slug}/app.html`}
                            onClick={() => setMenu(null)}
                            className="mt-0.5 shrink-0 rounded-lg bg-magenta-600 px-2.5 py-1.5 text-[10px] font-bold text-white transition hover:brightness-110"
                          >
                            Entrar
                          </Link>
                        </div>
                      ))}
                    </div>
                    <div className="mb-3 mt-3 rounded-lg border border-white/10 bg-night/60 p-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-fog-400">
                        Hechas para el día a día
                      </p>
                      <p className="mt-1 text-[11px] leading-snug text-fog-300">
                        Sin cuenta · datos en tu teléfono · export
                      </p>
                    </div>
                    <div className="mb-3 rounded-lg border border-white/10 bg-night/60 p-2.5">
                      <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-fog-400">
                        El respaldo
                      </p>
                      <p className="mt-1 text-[11px] leading-snug text-fog-300">
                        El historial y el cierre del mes viven en Merez. Si el teléfono falla, el
                        registro no se va con él.
                      </p>
                    </div>
                    <Link
                      href="/contact/"
                      onClick={() => setMenu(null)}
                      className="mb-3 flex items-center gap-2 rounded-lg border border-dashed border-white/15 px-3 py-2.5 text-[11px] text-fog-300 transition-colors hover:border-magenta/50 hover:text-white"
                    >
                      <Icon name="sparkles" className="h-3.5 w-3.5 shrink-0 text-magenta-text" />
                      ¿Necesitas otra app? Te la construimos →
                    </Link>
                    <div className="mt-auto pt-3">
                      <Link
                        href="/apps/"
                        onClick={() => setMenu(null)}
                        className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2.5 text-xs font-bold text-human hover:bg-white/10 hover:text-white"
                      >
                        Ver las {apps.length} apps
                        <span aria-hidden="true">→</span>
                      </Link>
                    </div>
                  </div>

                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-night px-4 py-3">
                  <Link
                    href="/pricing/"
                    onClick={() => setMenu(null)}
                    className="text-[13px] font-bold text-fog-200 hover:text-white"
                  >
                    Precios <span className="text-fog-500">·</span>{" "}
                    <span className="font-normal text-fog-400">proyectos y planes</span>
                  </Link>
                  <Link
                    href="/contact/"
                    onClick={() => setMenu(null)}
                    className="text-[13px] font-bold text-white transition-colors hover:text-yellow"
                  >
                    ¿No sabes qué necesitas? Hablemos{" "}
                    <span aria-hidden="true">→</span>
                  </Link>
                  <a
                    href="https://www.merez.co/"
                    onClick={() => setMenu(null)}
                    className="inline-flex items-center gap-1 text-[13px] font-bold text-yellow hover:underline"
                  >
                    Merez, la plataforma <span aria-hidden="true">→</span>
                  </a>
                </div>

              </div>
            )}
          </div>

          <div
            className="relative"
            onMouseEnter={() => enter("services")}
            onMouseLeave={leave}
          >
            <button
              type="button"
              aria-expanded={menu === "services"}
              aria-haspopup="true"
              aria-current={current === "services" ? "page" : undefined}
              onClick={() => setMenu(menu === "services" ? null : "services")}
              className={`inline-flex items-center gap-1 ${linkBase} ${
                current === "services" || menu === "services" ? active : inactive
              }`}
            >
              Servicios
              <Icon
                name="chevron-down"
                className={`h-3.5 w-3.5 transition-transform motion-reduce:transition-none ${
                  menu === "services" ? "rotate-180" : ""
                }`}
              />
            </button>

            {menu === "services" && (
              <div className="fixed left-1/2 top-16 z-50 max-h-[calc(100vh-5rem)] w-[min(1120px,calc(100vw-2rem))] -translate-x-1/2 overflow-y-auto rounded-3xl border border-white/10 bg-night-800 p-4 shadow-layer">
                <div className="mb-3 flex items-end justify-between gap-4 px-1">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-yellow">
                      Servicios
                    </p>
                    <p className="mt-1 font-display text-lg font-extrabold leading-tight text-white">
                      Construimos a la medida y te decimos quién lo hace.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-[1.2fr_1fr_1fr] gap-3">
                  <div className="flex flex-col rounded-2xl bg-white/5 p-4">
                    <div className="flex items-center gap-3">
                      <span className="grid h-10 w-10 place-items-center rounded-2xl bg-orange/15 text-orange">
                        <Icon name="code" className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="font-display text-base font-bold text-white">Servicios</p>
                        <p className="text-xs text-fog-400">
                          {services.length} · a la medida
                        </p>
                      </div>
                    </div>
                    <div className="mt-3 space-y-0.5">
                      {services.map((service) => (
                        <Link
                          key={service.slug}
                          href={`/services/#${service.slug}`}
                          onClick={() => setMenu(null)}
                          className="block rounded-lg px-2.5 py-2 hover:bg-white/10"
                        >
                          <span className="block text-xs font-bold leading-tight text-white">
                            {service.tag}
                          </span>
                          <span className="block truncate text-[11px] text-fog-300">
                            {service.title}
                          </span>
                        </Link>
                      ))}
                    </div>
                    <div className="mt-auto pt-3">
                      <Link
                        href="/services/"
                        onClick={() => setMenu(null)}
                        className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2.5 text-xs font-bold text-orange hover:bg-white/10"
                      >
                        Ver los {services.length} servicios
                        <span aria-hidden="true">→</span>
                      </Link>
                    </div>
                  </div>
                  <div className="flex flex-col rounded-2xl bg-white/5 p-4">
                    <div className="flex items-center gap-3">
                      <span className="grid h-10 w-10 place-items-center rounded-2xl bg-yellow/15 text-yellow">
                        <Icon name="users" className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="font-display text-base font-bold text-white">Quién está detrás</p>
                        <p className="text-xs text-fog-400">El estudio y su trabajo</p>
                      </div>
                    </div>
                    <div className="mt-3 space-y-0.5">
                      <Link
                        href="/gigx/"
                        onClick={() => setMenu(null)}
                        className="flex items-start gap-2 rounded-lg px-2.5 py-2 hover:bg-white/10"
                      >
                        <Icon name="users" className="mt-0.5 h-4 w-4 shrink-0 text-yellow" />
                        <span>
                          <span className="block text-xs font-bold text-white">Gigx</span>
                          <span className="block text-[11px] leading-snug text-fog-300">El estudio detrás de Inflinds</span>
                        </span>
                      </Link>
                      <Link
                        href="/how-it-works/"
                        onClick={() => setMenu(null)}
                        className="flex items-start gap-2 rounded-lg px-2.5 py-2 hover:bg-white/10"
                      >
                        <Icon name="flag" className="mt-0.5 h-4 w-4 shrink-0 text-yellow" />
                        <span>
                          <span className="block text-xs font-bold text-white">Cómo funciona</span>
                          <span className="block text-[11px] leading-snug text-fog-300">Pasos, pagos y casos</span>
                        </span>
                      </Link>
                      <Link
                        href="/gigx/portfolio/"
                        onClick={() => setMenu(null)}
                        className="flex items-start gap-2 rounded-lg px-2.5 py-2 hover:bg-white/10"
                      >
                        <Icon name="briefcase" className="mt-0.5 h-4 w-4 shrink-0 text-yellow" />
                        <span>
                          <span className="block text-xs font-bold text-white">Portafolio</span>
                          <span className="block text-[11px] leading-snug text-fog-300">Casos con evidencia visual</span>
                        </span>
                      </Link>
                    </div>
                    <div className="mt-auto pt-3">
                      <Link
                        href="/gigx/"
                        onClick={() => setMenu(null)}
                        className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2.5 text-xs font-bold text-yellow hover:bg-white/10"
                      >
                        Conocer al estudio
                        <span aria-hidden="true">→</span>
                      </Link>
                    </div>
                  </div>
                  <div className="flex flex-col rounded-2xl bg-white/5 p-4">
                    <div className="flex items-center gap-3">
                      <span className="grid h-10 w-10 place-items-center rounded-2xl bg-magenta/15 text-magenta-300">
                        <Icon name="mail" className="h-5 w-5" />
                      </span>
                      <div>
                        <p className="font-display text-base font-bold text-white">Contacto</p>
                        <p className="text-xs text-fog-400">Hablemos de tu proyecto</p>
                      </div>
                    </div>
                    <div className="mt-3 space-y-0.5">
                      <Link
                        href="/contact/"
                        onClick={() => setMenu(null)}
                        className="flex items-start gap-2 rounded-lg px-2.5 py-2 hover:bg-white/10"
                      >
                        <Icon name="chat" className="mt-0.5 h-4 w-4 shrink-0 text-yellow" />
                        <span>
                          <span className="block text-xs font-bold text-white">Hablemos</span>
                          <span className="block text-[11px] leading-snug text-fog-300">Cuéntanos qué necesitas</span>
                        </span>
                      </Link>
                      <Link
                        href="/pricing/"
                        onClick={() => setMenu(null)}
                        className="flex items-start gap-2 rounded-lg px-2.5 py-2 hover:bg-white/10"
                      >
                        <Icon name="banknote" className="mt-0.5 h-4 w-4 shrink-0 text-yellow" />
                        <span>
                          <span className="block text-xs font-bold text-white">Precios</span>
                          <span className="block text-[11px] leading-snug text-fog-300">Proyectos y planes</span>
                        </span>
                      </Link>
                    </div>
                    <div className="mt-auto pt-3">
                      <Link
                        href="/contact/"
                        onClick={() => setMenu(null)}
                        className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2.5 text-xs font-bold text-human hover:bg-white/10"
                      >
                        Escríbenos
                        <span aria-hidden="true">→</span>
                      </Link>
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-night px-4 py-3">
                  <Link
                    href="/pricing/"
                    onClick={() => setMenu(null)}
                    className="text-[13px] font-bold text-fog-200 hover:text-white"
                  >
                    Precios <span className="text-fog-500">·</span>{" "}
                    <span className="font-normal text-fog-400">proyectos y planes</span>
                  </Link>
                  <Link
                    href="/contact/"
                    onClick={() => setMenu(null)}
                    className="text-[13px] font-bold text-white transition-colors hover:text-yellow"
                  >
                    ¿No sabes qué necesitas? Hablemos{" "}
                    <span aria-hidden="true">→</span>
                  </Link>
                  <a
                    href="https://www.merez.co/"
                    onClick={() => setMenu(null)}
                    className="inline-flex items-center gap-1 text-[13px] font-bold text-yellow hover:underline"
                  >
                    Merez, la plataforma <span aria-hidden="true">→</span>
                  </a>
                </div>

              </div>
            )}
          </div>

          <div
            className="relative"
            onMouseEnter={() => enter("resources")}
            onMouseLeave={leave}
          >
            <button
              type="button"
              aria-expanded={menu === "resources"}
              aria-haspopup="true"
              aria-current={current === "resources" ? "page" : undefined}
              onClick={() => setMenu(menu === "resources" ? null : "resources")}
              className={`inline-flex items-center gap-1 ${linkBase} ${
                current === "resources" || menu === "resources" ? active : inactive
              }`}
            >
              Recursos
              <Icon
                name="chevron-down"
                className={`h-3.5 w-3.5 transition-transform motion-reduce:transition-none ${
                  menu === "resources" ? "rotate-180" : ""
                }`}
              />
            </button>

            {menu === "resources" && (
              <div className="fixed left-1/2 top-16 z-50 max-h-[calc(100vh-5rem)] w-[min(1120px,calc(100vw-2rem))] -translate-x-1/2 overflow-y-auto rounded-3xl border border-white/10 bg-night-800 p-4 shadow-layer">
                <div className="mb-3 flex items-end justify-between gap-4 px-1">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-yellow">
                      Recursos
                    </p>
                    <p className="mt-1 font-display text-lg font-extrabold leading-tight text-white">
                      Lo que aprendemos, lo que construimos y cómo lo hacemos.
                    </p>
                  </div>
                </div>
                <div className="grid grid-cols-[1.2fr_1fr_1fr] gap-3">
                  {resourceGroups.map((group) => (
                    <div key={group.label} className="flex flex-col rounded-2xl bg-white/5 p-4">
                      <div className="flex items-center gap-3">
                        <span className="grid h-10 w-10 place-items-center rounded-2xl bg-yellow/15 text-yellow">
                          <Icon name={group.icon} className="h-5 w-5" />
                        </span>
                        <div>
                          <p className="font-display text-base font-bold text-white">{group.label}</p>
                          <p className="text-xs text-fog-400">{group.desc}</p>
                        </div>
                      </div>
                      <div className="mt-3 space-y-0.5">
                        {group.items.map((item) => (
                          <Link
                            key={item.href}
                            href={item.href}
                            onClick={() => setMenu(null)}
                            className="flex items-start gap-2 rounded-lg px-2.5 py-2 hover:bg-white/10"
                          >
                            <Icon name={item.icon} className="mt-0.5 h-4 w-4 shrink-0 text-yellow" />
                            <span>
                              <span className="block text-xs font-bold text-white">{item.label}</span>
                              <span className="block text-[11px] leading-snug text-fog-300">{item.desc}</span>
                            </span>
                          </Link>
                        ))}
                      </div>
                      <div className="mt-auto pt-3">
                        <Link
                          href={group.cta.href}
                          onClick={() => setMenu(null)}
                          className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2.5 text-xs font-bold text-yellow hover:bg-white/10"
                        >
                          {group.cta.label}
                          <span aria-hidden="true">→</span>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-night px-4 py-3">
                  <Link
                    href="/blog/#seccion-help"
                    onClick={() => setMenu(null)}
                    className="text-[13px] font-bold text-fog-200 hover:text-white"
                  >
                    Guías <span className="text-fog-500">·</span>{" "}
                    <span className="font-normal text-fog-400">respuestas claras para decidir</span>
                  </Link>
                  <Link
                    href="/blog/"
                    onClick={() => setMenu(null)}
                    className="inline-flex items-center gap-1 text-[13px] font-bold text-yellow hover:underline"
                  >
                    Ver el blog <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </div>
            )}
          </div>

          <Link
            href="/how-it-works/"
            aria-current={pathname.startsWith("/how-it-works") ? "page" : undefined}
            className={`${linkBase} ${pathname.startsWith("/how-it-works") ? active : inactive}`}
          >
            Cómo funciona
          </Link>

          <div className="ml-1 border-l border-white/10 pl-1">
            <ContactBar />
          </div>

          <PrimaryButton href="/login/" size="sm" className="header-cta ml-2">
            Cuenta
          </PrimaryButton>
        </nav>
      </div>
    </header>
  );
}
