"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { PanelTheme } from "@/lib/client/brand";
import type { AccountSection } from "@/lib/client/entry";
import { initials, type Product, type Service } from "@/lib/client/rules";
import { Icon } from "./parts";

export interface MenuData {
  name: string;
  products: Product[];
  services: Service[];
  home: boolean;
  section: AccountSection | null;
  accountSections: [AccountSection, string][];
  onHome: () => void;
  onService: (key: string) => void;
  onAccount: (section: AccountSection) => void;
  onLogout: () => void;
}

const WIDE = "(min-width: 900px)";

function Menu({ id, data, done }: { id: string; data: MenuData; done: () => void }) {
  const [open, setOpen] = useState(false);
  const run = (action: () => void) => () => {
    done();
    action();
  };

  return (
    <nav className="menu" aria-label="Accesos">
      <button type="button" className="item" aria-current={data.home ? "page" : undefined} onClick={run(data.onHome)}>
        <span className="mark">
          <Icon name="home" />
        </span>
        Inicio
      </button>
      {data.products.length > 0 ? (
        <>
          <h2>Tus productos</h2>
          {data.products.map((product) => (
            <a className="item" key={product.key} href={product.href}>
              <span className="mark">
                <img src={product.logo} alt="" />
              </span>
              {product.name}
            </a>
          ))}
        </>
      ) : null}
      {data.services.length > 0 ? (
        <>
          <h2>Tus servicios</h2>
          {data.services.map((service) => (
            <button type="button" className="item" key={service.key} onClick={run(() => data.onService(service.key))}>
              <span className="mark blue">
                <Icon name="service" />
              </span>
              <span className="clip">{service.name}</span>
            </button>
          ))}
        </>
      ) : null}
      <div className="account">
        <ul id={`${id}-account`} hidden={!open}>
          {data.accountSections.map(([key, label]) => (
            <li key={key}>
              <button type="button" className="item" aria-current={data.section === key ? "page" : undefined} onClick={run(() => data.onAccount(key))}>
                {label}
              </button>
            </li>
          ))}
          <li>
            <button type="button" className="item" onClick={run(data.onLogout)}>
              Cerrar sesión
            </button>
          </li>
        </ul>
        <button
          type="button"
          className="item"
          aria-expanded={open}
          aria-controls={`${id}-account`}
          onClick={(event) => {
            const button = event.currentTarget;
            setOpen((value) => !value);
            requestAnimationFrame(() => button.scrollIntoView({ block: "nearest" }));
          }}
        >
          <span className="avatar" aria-hidden="true">
            {initials(data.name)}
          </span>
          <span className="clip">{data.name || "Tu cuenta"}</span>
          <Icon name="chevron" className="chev" />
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

export default function Shell({ theme, menu, dock, children }: { theme: PanelTheme; menu: MenuData | null; dock?: ReactNode; children: ReactNode }) {
  const [side, setSide] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const burger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const wide = window.matchMedia(WIDE);
    const reset = () => {
      dialog.current?.close();
      setSide(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !wide.matches || !document.querySelector(".cp.side-open")) return;
      setSide(false);
      burger.current?.focus();
    };
    wide.addEventListener("change", reset);
    document.addEventListener("keydown", escape);
    return () => {
      wide.removeEventListener("change", reset);
      document.removeEventListener("keydown", escape);
    };
  }, []);

  function toggle() {
    if (window.matchMedia(WIDE).matches) return setSide((value) => !value);
    dialog.current?.showModal();
    setDrawer(true);
  }

  const open = side || drawer;

  return (
    <div className={side ? "cp side-open" : "cp"} style={theme.vars as CSSProperties}>
      <header className="top">
        {menu ? (
          <button ref={burger} type="button" className="icon-btn" aria-label={open ? "Cerrar menú" : "Abrir menú"} aria-expanded={open} onClick={toggle}>
            <Icon name="menu" />
          </button>
        ) : null}
        <Brand theme={theme} />
      </header>
      {menu ? (
        <>
          <aside className="side" aria-label="Menú" inert={!side}>
            <Menu id="side" data={menu} done={() => {}} />
          </aside>
          <dialog
            ref={dialog}
            className="drawer"
            aria-label="Menú"
            onClose={() => {
              setDrawer(false);
              burger.current?.focus();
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
            <Menu id="drawer" data={menu} done={() => dialog.current?.close()} />
          </dialog>
        </>
      ) : null}
      <div className="page">
        <div className={dock ? "wrap docked" : "wrap"}>{children}</div>
      </div>
      {dock ? <div className="dock">{dock}</div> : null}
    </div>
  );
}
