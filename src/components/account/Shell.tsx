"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { PanelTheme } from "@/lib/client/brand";
import type { AccountSection } from "@/lib/client/entry";
import { serviceLook, type NavEntry, type PanelTab } from "@/lib/client/panel";
import { initials, type Product, type Service } from "@/lib/client/rules";
import { Icon } from "./parts";

export interface MenuData {
  name: string;
  products: Product[];
  services: Service[];
  section: AccountSection | null;
  accountSections: [AccountSection, string][];
  businesses: { id: number; name: string }[];
  siteId: number | null;
  onBusiness: (id: number) => void;
  onAsk: (() => void) | null;
  onPayments: (() => void) | null;
  onWork: (() => void) | null;
  onService: (key: string) => void;
  onAccount: (section: AccountSection) => void;
  onLogout: () => void;
}

export interface NavData {
  entries: NavEntry[];
  current: PanelTab | null;
  onPick: (key: PanelTab) => void;
}

function Menu({ data, done }: { data: MenuData; done: () => void }) {
  const [open, setOpen] = useState(data.section !== null);
  const run = (action: () => void) => () => {
    done();
    action();
  };
  const merez = data.products.find((entry) => entry.key === "merez");
  const others = data.products.filter((entry) => entry.key !== "merez");
  const product = (entry: Product, label: string) => (
    <a className="item" key={entry.key} href={entry.href}>
      <span className="mark">
        <img src={entry.logo} alt="" />
      </span>
      {label}
    </a>
  );
  const row = (label: string, icon: "plus" | "card" | "work", action: () => void) => (
    <button type="button" className="item" onClick={run(action)}>
      <span className="mark">
        <Icon name={icon} />
      </span>
      {label}
    </button>
  );

  return (
    <nav className="menu" aria-label="Accesos">
      {data.businesses.length > 1 ? (
        <label className="business">
          <span>Negocio</span>
          <select
            value={data.siteId ?? undefined}
            onChange={(event) => {
              done();
              data.onBusiness(Number(event.target.value));
            }}
          >
            {data.businesses.map((business) => (
              <option key={business.id} value={business.id}>
                {business.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {data.onAsk ? row("Pedir algo", "plus", data.onAsk) : null}
      {data.onPayments ? row("Pagos", "card", data.onPayments) : null}
      {merez ? product(merez, "Abrir Merez") : null}
      {data.onWork ? row("Trabajo", "work", data.onWork) : null}
      <button type="button" className="item" aria-expanded={open} aria-controls="account-links" onClick={() => setOpen((value) => !value)}>
        <span className="avatar" aria-hidden="true">
          {initials(data.name)}
        </span>
        <span className="clip">{data.name ? `Mi cuenta · ${data.name}` : "Mi cuenta"}</span>
        <Icon name="chevron" className="chev" />
      </button>
      <ul id="account-links" className="sub" hidden={!open}>
        {data.accountSections.map(([key, label]) => (
          <li key={key}>
            <button type="button" className="item" aria-current={data.section === key ? "page" : undefined} onClick={run(() => data.onAccount(key))}>
              {label}
            </button>
          </li>
        ))}
      </ul>
      {others.length > 0 ? (
        <>
          <h2>Tus productos</h2>
          {others.map((entry) => product(entry, entry.name))}
        </>
      ) : null}
      {data.services.length > 0 ? (
        <>
          <h2>Tus servicios</h2>
          {data.services.map((service) => {
            const look = serviceLook(service);
            return (
              <button type="button" className="item" key={service.key} onClick={run(() => data.onService(service.key))}>
                <span className={`mark area-${look.area}`}>
                  <Icon name={look.icon} />
                </span>
                <span className="clip">{service.name}</span>
              </button>
            );
          })}
        </>
      ) : null}
      <div className="account">
        <button type="button" className="item" onClick={run(data.onLogout)}>
          Cerrar sesión
        </button>
      </div>
    </nav>
  );
}

function Brand({ theme }: { theme: PanelTheme }) {
  const [broken, setBroken] = useState("");
  const logo = theme.logo === broken ? null : theme.logo;
  return (
    <span className="brand">
      {logo ? <img className={theme.wordmark ? undefined : "logo"} src={logo} alt={theme.wordmark ? "" : theme.name} onError={() => setBroken(logo)} /> : null}
      {theme.wordmark || !logo ? theme.name : null}
    </span>
  );
}

export default function Shell({ theme, menu, nav, bell, dock, place, children }: { theme: PanelTheme; menu: MenuData | null; place?: string; nav?: NavData; bell?: ReactNode; dock?: ReactNode; children: ReactNode }) {
  const [drawer, setDrawer] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  const docked = Boolean(dock);
  const entries = nav?.entries ?? [];

  useEffect(() => {
    const back = () => dialog.current?.close();
    window.addEventListener("popstate", back);
    return () => window.removeEventListener("popstate", back);
  }, []);

  useEffect(() => {
    const node = foot.current;
    const page = root.current;
    if (!node || !page) return;
    const measure = () => {
      if (node.querySelector(".finder.open") && window.matchMedia("(max-width: 767px)").matches) return;
      page.style.setProperty("--dockh", `${node.offsetHeight}px`);
      document.documentElement.style.scrollPaddingBottom = `${window.innerHeight - node.getBoundingClientRect().top + 8}px`;
    };
    const watch = new ResizeObserver(measure);
    watch.observe(node);
    return () => {
      watch.disconnect();
      page.style.removeProperty("--dockh");
      document.documentElement.style.scrollPaddingBottom = "";
    };
  }, [docked]);

  return (
    <div ref={root} className={entries.length ? "cp with-nav" : "cp"} style={theme.vars as CSSProperties}>
      <header className="top">
        {menu ? (
          <button
            ref={burger}
            type="button"
            className="icon-btn"
            aria-label="Abrir menú"
            aria-haspopup="dialog"
            aria-expanded={drawer}
            onClick={() => {
              dialog.current?.showModal();
              setDrawer(true);
            }}
          >
            <Icon name="menu" />
          </button>
        ) : null}
        <Brand theme={theme} />
        {place ? <span className="where clip">{place}</span> : null}
        {bell ? <span className="top-end">{bell}</span> : null}
      </header>
      {menu ? (
        <dialog
          ref={dialog}
          className="drawer"
          aria-label="Menú"
          onClose={() => {
            setDrawer(false);
            if (document.activeElement === document.body) burger.current?.focus();
          }}
          onClick={(event) => {
            if (event.target === dialog.current || (event.target as HTMLElement).closest("a")) dialog.current?.close();
          }}
        >
          <div className="drawer-head">
            <Brand theme={theme} />
            <button type="button" className="icon-btn" aria-label="Cerrar menú" autoFocus onClick={() => dialog.current?.close()}>
              <Icon name="close" />
            </button>
          </div>
          <Menu data={menu} done={() => dialog.current?.close()} />
        </dialog>
      ) : null}
      <div className="page">
        <div className="wrap">{children}</div>
      </div>
      {dock ? (
        <div ref={foot} className="dock">
          {dock}
        </div>
      ) : null}
      {nav && entries.length ? (
        <nav className="main-nav" aria-label="Secciones">
          <ul>
            {entries.map((entry) => (
              <li key={entry.key}>
                <button type="button" data-tab={entry.key} aria-current={nav.current === entry.key ? "page" : undefined} onClick={() => nav.onPick(entry.key)}>
                  <Icon name={entry.icon} />
                  <span>{entry.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </div>
  );
}
