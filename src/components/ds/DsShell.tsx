"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import Icon from "@/components/Icon";
import Image from "next/image";

export type ShellSection = { key: string; label: string; href: string; pages: { title: string; href: string }[] };
type Entry = { title: string; kind: string; url: string; text: string };

const THEME_NAME = "inflinds.ds-theme";
const THEME_EVENT = "inflinds:ds-theme";

function readTheme(): "light" | "dark" {
  try {
    return window.localStorage.getItem(THEME_NAME) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function subscribeTheme(onChange: () => void) {
  window.addEventListener(THEME_EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(THEME_EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}
const PHONE_BAR = [
  { key: "foundations", label: "Fundamentos", href: "/design-system/foundations/", icon: "layers" },
  { key: "components", label: "Componentes", href: "/design-system/components/", icon: "grid" },
  { key: "patterns", label: "Patrones", href: "/design-system/panel-patterns/", icon: "briefcase" },
];

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

function matches(entry: Entry, terms: string[]): number {
  const title = entry.title.toLowerCase();
  const text = entry.text.toLowerCase();
  let score = 0;
  for (const term of terms) {
    if (title.includes(term)) score += title.startsWith(term) ? 6 : 4;
    else if (text.includes(term)) score += 1;
    else return 0;
  }
  return score;
}

export default function DsShell({ sections, children }: { sections: ShellSection[]; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => "light" as const);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState<Entry[] | null>(null);
  const [active, setActive] = useState(0);
  const searchRef = useRef<HTMLDialogElement>(null);
  const moreRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const flip = useCallback(() => {
    try {
      window.localStorage.setItem(THEME_NAME, readTheme() === "dark" ? "light" : "dark");
    } catch {
      return;
    }
    window.dispatchEvent(new Event(THEME_EVENT));
  }, []);

  const openSearch = useCallback(() => {
    moreRef.current?.close();
    searchRef.current?.showModal();
    setQuery("");
    setActive(0);
    window.setTimeout(() => inputRef.current?.focus(), 0);
    if (!index) {
      fetch("/design-system/search-index.json")
        .then((response) => response.json())
        .then((data: Entry[]) => setIndex(data))
        .catch(() => setIndex([]));
    }
  }, [index]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const mod = event.ctrlKey || event.metaKey;
      if (mod && event.key.toLowerCase() === "k") {
        event.preventDefault();
        openSearch();
        return;
      }
      if (event.key === "/" && !mod && !event.altKey && !isTyping(event.target)) {
        event.preventDefault();
        openSearch();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openSearch]);

  useEffect(() => {
    moreRef.current?.close();
    searchRef.current?.close();
  }, [pathname]);

  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const results = (index ?? [])
    .map((entry) => ({ entry, score: terms.length > 0 ? matches(entry, terms) : 0 }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 24)
    .map((item) => item.entry);

  function go(entry: Entry) {
    searchRef.current?.close();
    router.push(entry.url);
  }

  function onSearchKey(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((value) => Math.min(value + 1, results.length - 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((value) => Math.max(value - 1, 0));
    } else if (event.key === "Enter" && results[active]) {
      event.preventDefault();
      go(results[active]);
    }
  }

  // El logo de Inflinds tiene dos assets en /public/brand: el de color y el
  // blanco, que es el que se usa sobre fondo oscuro (encabezado y pie del sitio).
  const logo = theme === "dark" ? "/brand/logo-blanco.svg" : "/brand/logo.svg";

  const here = (href: string) => pathname === href || (href !== "/design-system/" && pathname.startsWith(href));
  const patternsActive = pathname.startsWith("/design-system/panel-patterns/") || pathname.startsWith("/design-system/site-patterns/");
  const mod = useSyncExternalStore(
    () => () => undefined,
    () => (/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘" : "Ctrl"),
    () => "Ctrl",
  );

  return (
    <div data-ds-app data-theme={theme} className="ds-app min-h-screen bg-surface text-ink">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col overflow-y-auto border-r border-line bg-paper px-4 py-5 lg:flex" aria-label="Sistema de diseño">
        <Link href="/design-system/" className="flex items-center gap-2 px-2" aria-label="Sistema de diseño, empezar">
          <Image src={logo} alt="" width={430} height={108} className="h-7 w-auto" />
          <span className="font-display text-sm font-extrabold text-ink">Sistema de diseño</span>
        </Link>
        <button
          type="button"
          onClick={openSearch}
          className="mt-5 flex min-h-11 items-center gap-2 rounded-xl border border-field-border px-3 text-left text-sm text-slate hover:border-action"
        >
          <Icon name="search" className="h-4 w-4" />
          <span className="flex-1">Buscar</span>
          <kbd className="rounded border border-line px-1.5 text-xs">/</kbd>
        </button>
        <nav aria-label="Secciones" className="mt-5 flex-1 space-y-1">
          {sections.map((section) => {
            const open = section.href === "/design-system/" ? pathname === "/design-system/" || pathname.startsWith("/design-system/news/") : pathname.startsWith(section.href);
            return (
              <div key={section.key}>
                <Link
                  href={section.href}
                  aria-current={open ? "page" : undefined}
                  className={`flex min-h-11 items-center rounded-xl px-3 text-sm font-bold ${open ? "bg-paper-soft text-ink" : "text-slate hover:text-ink hover:underline"}`}
                >
                  {section.label}
                </Link>
                {open && section.pages.length > 0 && (
                  <ul className="mb-2 ml-3 border-l border-line pl-2">
                    {section.pages.map((page) => (
                      <li key={page.href}>
                        <Link
                          href={page.href}
                          aria-current={pathname === page.href ? "page" : undefined}
                          className={`flex min-h-9 items-center rounded-lg px-2 text-sm ${pathname === page.href ? "font-bold text-ink" : "text-slate hover:text-ink hover:underline"}`}
                        >
                          {page.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>
        <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm">
          <button type="button" onClick={flip} className="min-h-11 rounded-xl px-2 font-bold text-ink hover:underline" aria-pressed={theme === "dark"}>
            Tema: {theme === "dark" ? "oscuro" : "claro"}
          </button>
          <Link href="/" className="min-h-11 content-center rounded-xl px-2 font-bold text-ink hover:underline">
            inflinds.com
          </Link>
        </div>
      </aside>

      <header className="sticky top-0 z-20 flex items-center justify-between border-b border-line bg-paper px-4 py-2 lg:hidden">
        <Link href="/design-system/" className="flex min-h-11 items-center gap-2" aria-label="Sistema de diseño, empezar">
          <Image src={logo} alt="" width={430} height={108} className="h-7 w-auto" />
          <span className="font-display text-sm font-extrabold">Sistema de diseño</span>
        </Link>
      </header>

      <div className="lg:pl-72">
        <div className="mx-auto max-w-4xl px-5 pb-28 pt-8 lg:pb-16 lg:pt-12">{children}</div>
      </div>

      <nav aria-label="Navegación del sistema de diseño" className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-paper pb-[env(safe-area-inset-bottom)] lg:hidden">
        <ul className="grid grid-cols-5">
          {PHONE_BAR.map((item) => {
            const current = item.key === "patterns" ? patternsActive : here(item.href);
            return (
              <li key={item.key}>
                <Link href={item.href} aria-current={current ? "page" : undefined} className="ds-tab">
                  <Icon name={item.icon} className="h-5 w-5" />
                  <span>{item.label}</span>
                </Link>
              </li>
            );
          })}
          <li>
            <button type="button" onClick={openSearch} className="ds-tab w-full">
              <Icon name="search" className="h-5 w-5" />
              <span>Buscar</span>
            </button>
          </li>
          <li>
            <button type="button" onClick={() => moreRef.current?.showModal()} className="ds-tab w-full">
              <Icon name="bars" className="h-5 w-5" />
              <span>Más</span>
            </button>
          </li>
        </ul>
      </nav>

      <dialog ref={moreRef} className="ds-sheet" aria-label="Más">
        <div className="p-5">
          <p className="font-display text-lg font-extrabold">Más</p>
          <ul className="mt-3 divide-y divide-line">
            {["start", "identity", "method", "products", "resources"].map((key) => {
              const section = sections.find((item) => item.key === key);
              if (!section) return null;
              return (
                <li key={key}>
                  <Link href={section.href} className="flex min-h-12 items-center text-base font-bold text-ink">
                    {section.label}
                  </Link>
                </li>
              );
            })}
            <li>
              <Link href="/design-system/news/" className="flex min-h-12 items-center text-base font-bold text-ink">
                Novedades
              </Link>
            </li>
            <li>
              <button type="button" onClick={flip} className="flex min-h-12 w-full items-center justify-between text-base font-bold text-ink" aria-pressed={theme === "dark"}>
                Tema <span className="text-sm font-normal text-slate">{theme === "dark" ? "oscuro" : "claro"}</span>
              </button>
            </li>
            <li>
              <Link href="/" className="flex min-h-12 items-center text-base font-bold text-ink">
                Volver a inflinds.com
              </Link>
            </li>
          </ul>
          <button type="button" onClick={() => moreRef.current?.close()} className="mt-4 min-h-11 w-full rounded-xl border-2 border-action font-bold text-action">
            Cerrar
          </button>
        </div>
      </dialog>

      <dialog ref={searchRef} className="ds-search" aria-label="Buscar en el sistema de diseño" onClick={(event) => event.target === searchRef.current && searchRef.current?.close()}>
        <div className="p-4" onKeyDown={onSearchKey}>
          <label className="sr-only" htmlFor="ds-search-input">
            Buscar componentes, tokens y reglas
          </label>
          <input
            id="ds-search-input"
            ref={inputRef}
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            placeholder="Buscar componentes, tokens y reglas"
            autoComplete="off"
            className="field"
          />
          <p className="mt-2 text-xs text-slate">
            Atajo: / o {mod} K. Flechas para moverte, Enter para abrir, Esc para cerrar.
          </p>
          <ul className="mt-3 max-h-[50vh] overflow-y-auto" role="listbox" aria-label="Resultados">
            {terms.length > 0 && results.length === 0 && index && <li className="px-2 py-3 text-sm text-slate">Sin resultados para «{query}».</li>}
            {results.map((entry, position) => (
              <li key={entry.url + entry.title} role="option" aria-selected={position === active}>
                <button
                  type="button"
                  onClick={() => go(entry)}
                  onMouseMove={() => setActive(position)}
                  className={`flex w-full min-h-11 items-baseline gap-3 rounded-lg px-3 py-2 text-left ${position === active ? "bg-paper-soft" : ""}`}
                >
                  <span className="shrink-0 font-mono text-[11px] uppercase text-slate">{entry.kind}</span>
                  <span className="min-w-0">
                    <span className="block text-sm font-bold text-ink">{entry.title}</span>
                    <span className="block truncate text-xs text-slate">{entry.text}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </div>
  );
}
