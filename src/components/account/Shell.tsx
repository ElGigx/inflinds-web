"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode } from "react";
import type { PanelTheme } from "@/lib/client/brand";
import type { AccountSection } from "@/lib/client/entry";
import { serviceLook, type NavEntry, type PanelTab } from "@/lib/client/panel";
import type { Layout } from "@/lib/client/layout";
import { initials, type Product, type Service } from "@/lib/client/rules";
import { Icon } from "./parts";
import { Fly, RailHead, type RailGroup } from "./Rail";

export interface MenuData {
  name: string;
  products: Product[];
  section: AccountSection | null;
  accountSections: [AccountSection, string][];
  businesses: { id: number; name: string }[];
  siteId: number | null;
  onBusiness: (id: number) => void;
  parts: NavEntry[];
  onPart: (key: PanelTab) => void;
  chosen: Service[];
  choices: { key: string; label: string; on: boolean }[];
  onToggle: (key: string) => void;
  onThird: (() => void) | null;
  onService: (key: string) => void;
  onAccount: (section: AccountSection) => void;
  onLogout: () => void;
}

export interface NavData {
  entries: NavEntry[];
  current: PanelTab | null;
  onPick: (key: PanelTab) => void;
  third?: { key: PanelTab; onHold: () => void; tip: boolean; onSeen: () => void };
  rail?: { open: boolean; listed: boolean | null; onSave: (open: boolean) => void; extras: { key: string; label: string; icon: Parameters<typeof Icon>[0]["name"]; current: boolean; run: () => void }[] };
  groups?: RailGroup[];
  peek?: { on: boolean; show: () => void; hide: () => void; close: () => void };
  counts?: Partial<Record<PanelTab, { value: number; label: string; late: boolean }>>;
}

function Menu({ data, railed, nav, done, expanded }: { data: MenuData; railed: Set<string>; nav: NavData | null; done: () => void; expanded?: boolean }) {
  const [open, setOpen] = useState(expanded === true || data.section !== null);
  const [editing, setEditing] = useState(false);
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
      {nav?.entries.map((entry) => (
        <button type="button" className="item hidden-nav" data-nav={entry.key} key={entry.key} aria-current={nav.current === entry.key ? "page" : undefined} onClick={run(() => nav.onPick(entry.key))}>
          <span className="mark">
            <Icon name={entry.icon} />
          </span>
          {entry.label}
        </button>
      ))}
      {data.parts.map((part) => (
        <button type="button" className={railed.has(part.key) ? "item in-rail" : "item"} data-part={part.key} key={part.key} onClick={run(() => data.onPart(part.key))}>
          <span className="mark">
            <Icon name={part.icon} />
          </span>
          {part.label}
        </button>
      ))}
      {merez ? product(merez, "Abrir Merez") : null}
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
        {data.onThird ? (
          <li>
            <button type="button" className="item" onClick={run(data.onThird)}>
              Acceso de abajo
            </button>
          </li>
        ) : null}
      </ul>
      {others.length > 0 ? (
        <>
          <h2>Tus productos</h2>
          {others.map((entry) => product(entry, entry.name))}
        </>
      ) : null}
      {data.chosen.length > 0 ? (
        <>
          <h2>Tus servicios</h2>
          {data.chosen.map((service) => {
            const look = serviceLook(service);
            return (
              <button type="button" className={railed.has(service.key) ? "item in-rail" : "item"} key={service.key} onClick={run(() => data.onService(service.key))}>
                <span className={`mark area-${look.area}`}>
                  <Icon name={look.icon} />
                </span>
                <span className="clip">{service.name}</span>
              </button>
            );
          })}
        </>
      ) : null}
      {data.choices.length > 0 ? (
        <>
          <button type="button" className="item edit-menu" aria-expanded={editing} onClick={() => setEditing((value) => !value)}>
            {editing ? "Listo" : "Editar menú"}
          </button>
          {editing ? (
            <ul className="sub choices-menu">
              {data.choices.map((choice) => (
                <li key={choice.key}>
                  <label className="check item">
                    <input type="checkbox" checked={choice.on} onChange={() => data.onToggle(choice.key)} />
                    <span className="clip">{choice.label}</span>
                  </label>
                </li>
              ))}
            </ul>
          ) : null}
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
    <span className={theme.wordmark ? "brand" : "brand own"}>
      {logo ? <img key={logo} className={theme.wordmark ? undefined : "logo"} src={logo} alt={theme.wordmark ? "" : theme.name} onError={() => setBroken(logo)} /> : null}
      {theme.wordmark ? theme.name : logo || !theme.name ? null : <span className="clip">{theme.name}</span>}
    </span>
  );
}

const FINE = "(hover: hover) and (pointer: fine)";

function watchPointer(changed: () => void) {
  const query = window.matchMedia(FINE);
  query.addEventListener("change", changed);
  return () => query.removeEventListener("change", changed);
}

function Bar({ nav, open, onToggle, theme, menu }: { nav: NavData; open: boolean; onToggle: () => void; theme: PanelTheme; menu: MenuData | null }) {
  const mouse = useSyncExternalStore(watchPointer, () => window.matchMedia(FINE).matches, () => false);
  const gesture = mouse ? "Haz clic derecho para cambiarlo" : "Déjalo presionado para cambiarlo";
  const timer = useRef(0);
  const held = useRef(false);
  const from = useRef({ x: 0, y: 0 });
  const stop = () => window.clearTimeout(timer.current);
  useEffect(() => stop, []);
  const third = nav.third;
  const peek = nav.peek;
  const saved = (current: boolean) =>
    current && peek
      ? {
          onMouseEnter: peek.show,
          onMouseLeave: peek.hide,
          onFocus: peek.show,
          onKeyDownCapture: (event: { key: string }) => {
            if (event.key === "Escape") peek.close();
          },
        }
      : {};

  const tipped = Boolean(third?.tip);
  const seen = useRef(third?.onSeen);
  useEffect(() => {
    seen.current = third?.onSeen;
  });
  useEffect(() => {
    if (!tipped) return;
    const gone = () => seen.current?.();
    document.addEventListener("pointerdown", gone, { capture: true, once: true });
    return () => document.removeEventListener("pointerdown", gone, { capture: true });
  }, [tipped]);

  const hold = (target: HTMLElement) => {
    stop();
    if (!third || held.current) return;
    held.current = true;
    target.focus();
    third.onHold();
  };

  return (
    <nav className="main-nav" aria-label="Secciones">
      {third?.tip ? (
        <div className="tip" role="status">
          <p>
            <b>Este acceso lo eliges tú.</b> {gesture}.
          </p>
          <button type="button" className="link" onClick={third.onSeen}>
            Entendido
          </button>
        </div>
      ) : null}
      {nav.rail ? <RailHead theme={theme} open={open} onToggle={onToggle} /> : null}
      <span id="third-hint" hidden>
        {gesture}
      </span>
      <ul>
        {nav.entries.map((entry) => {
          const own = third?.key === entry.key;
          const count = nav.counts?.[entry.key];
          return (
            <li key={entry.key}>
              <button
                type="button"
                data-tab={entry.key}
                {...saved(nav.current === entry.key)}
                data-hold={own || undefined}
                aria-current={nav.current === entry.key ? "page" : undefined}
                aria-expanded={nav.current === entry.key ? (nav.rail?.listed ?? undefined) : undefined}
                aria-describedby={own ? "third-hint" : undefined}
                onPointerDown={(event) => {
                  held.current = false;
                  if (!own || event.button !== 0) return;
                  const target = event.currentTarget;
                  from.current = { x: event.clientX, y: event.clientY };
                  stop();
                  timer.current = window.setTimeout(() => hold(target), 500);
                }}
                onPointerMove={(event) => {
                  if (Math.hypot(event.clientX - from.current.x, event.clientY - from.current.y) > 10) stop();
                }}
                onPointerUp={stop}
                onPointerCancel={stop}
                onContextMenu={(event) => {
                  if (!own) return;
                  event.preventDefault();
                  hold(event.currentTarget);
                }}
                onKeyDown={(event) => {
                  held.current = false;
                  if (own && event.shiftKey && event.key === "F10") {
                    event.preventDefault();
                    hold(event.currentTarget);
                  }
                }}
                onClick={() => {
                  stop();
                  if (held.current) {
                    held.current = false;
                    return;
                  }
                  nav.onPick(entry.key);
                }}
              >
                <span className="nav-icon">
                  <Icon name={entry.icon} />
                  {count && count.value > 0 ? (
                    <span className={count.late ? "nav-count late" : "nav-count"} aria-hidden="true">
                      {count.value > 99 ? "99+" : count.value}
                    </span>
                  ) : null}
                </span>
                <span className="nav-label">{entry.label}</span>
                {count && count.value > 0 ? <span className="sr">{`${count.value} ${count.label}`}</span> : null}
              </button>
            </li>
          );
        })}
        {(nav.rail?.extras ?? []).map((extra) => (
          <li className="rail-extra" key={extra.key}>
            <button type="button" data-rail={extra.key} {...saved(extra.current)} aria-current={extra.current ? "page" : undefined} aria-expanded={extra.current ? (nav.rail?.listed ?? undefined) : undefined} onClick={extra.run}>
              <span className="nav-icon">
                <Icon name={extra.icon} />
              </span>
              <span className="nav-label">{extra.label}</span>
            </button>
          </li>
        ))}
      </ul>
      {menu ? (
        <div className="rail-more">
          {(nav.groups ?? []).map((group) => group.items.length === 1 ? (
            <button key={group.key} type="button" className="fly-direct" data-group={group.key} data-fly={group.items[0].key} aria-current={!menu.section && group.items[0].current ? "page" : undefined} onClick={group.items[0].run}>
              <span className="nav-icon">
                <Icon name={group.items[0].icon} />
              </span>
              <span className="nav-label">{group.items[0].label}</span>
            </button>
          ) : (
            <Fly key={group.key} saved={peek && !menu.section && group.items.some((item) => item.current) ? peek : null} id={group.key} label={group.label} icon={<Icon name={group.icon} />} current={!menu.section && !(nav.rail?.extras ?? []).some((extra) => extra.current) && group.items.some((item) => item.current)}>
              {(close) => (
                <ul className="choose">
                  {group.items.map((item) => (
                    <li key={item.key}>
                      <button
                        type="button"
                        data-fly={item.key}
                        aria-current={item.current ? "page" : undefined}
                        onClick={() => {
                          close();
                          item.run();
                        }}
                      >
                        <Icon name={item.icon} />
                        <span>{item.label}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </Fly>
          ))}
          <div className="rail-foot">
            <Fly
              id="account"
              label="Mi cuenta"
              current={menu.section !== null}
              icon={
                <span className="avatar" aria-hidden="true">
                  {initials(menu.name)}
                </span>
              }
            >
              {(close) => <Menu data={{ ...menu, parts: [], chosen: [], choices: [] }} railed={new Set()} nav={null} done={close} expanded />}
            </Fly>
            {menu.choices.length > 0 ? (
              <Fly id="edit" label="Editar menú" icon={<Icon name="sliders" />}>
                {() => (
                  <div className="menu">
                    <ul className="sub choices-menu">
                      {menu.choices.map((choice) => (
                        <li key={choice.key}>
                          <label className="check item">
                            <input type="checkbox" checked={choice.on} onChange={() => menu.onToggle(choice.key)} />
                            <span className="clip">{choice.label}</span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </Fly>
            ) : null}
          </div>
        </div>
      ) : null}
    </nav>
  );
}

export default function Shell({ theme, menu, nav, bell, dock, place, frame, children }: { theme: PanelTheme; menu: MenuData | null; place?: string; frame?: (Layout & { talking: boolean }) | null; nav?: NavData; bell?: ReactNode; dock?: ReactNode; children: ReactNode }) {
  const [drawer, setDrawer] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const foot = useRef<HTMLDivElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const burger = useRef<HTMLButtonElement>(null);
  const docked = Boolean(dock);
  const entries = nav?.entries ?? [];
  const open = frame ? frame.railOpen : (nav?.rail?.open ?? false);
  const toggle = () => nav?.rail?.onSave(!open);
  const railed = new Set((nav?.rail?.extras ?? []).map((extra) => extra.key));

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
      if (node.querySelector(".finder.open.talking") && page.matches("[data-desk]")) return;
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
    <div ref={root} className={entries.length ? (open ? "cp with-nav rail-open" : "cp with-nav") : "cp"} style={{ ...theme.vars, ...(frame ? { "--listw": `${frame.listWidth}px`, "--rightw": `${frame.rightWidth}px`, "--blockw": `${frame.block}px`, "--pad": `${frame.pad}px`, "--cl": `${frame.insetLeft}px`, "--cr": `${frame.insetRight}px` } : {}) } as CSSProperties} data-desk={frame ? "" : undefined} data-list={frame ? (frame.list ? "on" : "off") : undefined} data-right={frame?.right} data-peek={frame && !frame.list && nav?.peek?.on ? "" : undefined} data-talk={frame?.talking ? "" : undefined}>
      <header className="top">
        {menu ? (
          <button
            ref={burger}
            type="button"
            className="icon-btn burger"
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
          <Menu data={menu} railed={railed} nav={nav ?? null} done={() => dialog.current?.close()} />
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
      {nav && entries.length ? <Bar nav={nav} open={open} onToggle={toggle} theme={theme} menu={menu} /> : null}
    </div>
  );
}
