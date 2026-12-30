"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Icon from "@/components/Icon";
import { Measure, Segment, Stage, Toggle, blockLayout, showsList, useWidth } from "./stage";

type Mode = "menu" | "app";

const SECTIONS = [
  { key: "clients", name: "Clientes", icon: "users", parts: ["Compradores", "Embudo", "Seguimientos"] },
  { key: "sales", name: "Ventas", icon: "banknote", parts: ["Cotizaciones", "Pedidos", "Por cobrar", "Gastos"] },
  { key: "chat", name: "Chat", icon: "chat", parts: ["Bandeja", "Agentes"] },
  { key: "studio", name: "Estudio", icon: "pen", parts: ["Piezas", "Calendario"] },
];

const PEOPLE = [
  ["Ferretería", "¿Me cotizas?"],
  ["Ana Prueba", "Gracias"],
  ["Luis Prueba", "¿A qué hora?"],
  ["Rosa Prueba", "Listo"],
];

const DATA = [
  ["Etapa", "Cotizando"],
  ["Pedidos", "3"],
  ["Última cotización", "$ 850.000"],
];

const iconButton = "grid h-11 w-11 flex-none place-items-center rounded-xl text-ink hover:bg-action/10";

function Glyph({ kind }: { kind: "panel" | "close" | "pin" }) {
  const paths = {
    panel: "M4 5h16v14H4zM9 5v14",
    close: "M6 6l12 12M18 6L6 18",
    pin: "M9 4h6l-1 6 3 3H7l3-3zM12 13v7",
  };
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[kind]} />
    </svg>
  );
}

function Bubbles() {
  return (
    <div className="space-y-2 text-base">
      <p className="ds-say ds-say-other">¿Me cotizas 3 galones?</p>
      <p className="ds-say ds-say-me ml-auto">Claro, ya te la envío</p>
      <p className="ds-say ds-say-other">Quedo atento</p>
    </div>
  );
}

function People() {
  return (
    <ul className="space-y-1">
      {PEOPLE.map(([name, line], index) => (
        <li key={name} className={`rounded-xl px-3 py-2 text-sm text-ink ${index === 0 ? "bg-action/10" : ""}`}>
          <span className="block font-bold">{name}</span>
          <span className="block">{line}</span>
        </li>
      ))}
    </ul>
  );
}

function Facts() {
  return (
    <dl className="space-y-3 text-sm text-ink">
      {DATA.map(([name, value]) => (
        <div key={name}>
          <dt className="text-slate">{name}</dt>
          <dd className="font-bold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

function BlockHead({ name, children }: { name: string; children: ReactNode }) {
  return (
    <div className="flex h-14 flex-none items-center justify-between pl-5 pr-1.5">
      <p className="text-base font-bold text-ink">{name}</p>
      <span className="flex">{children}</span>
    </div>
  );
}

function Composer() {
  return (
    <div className="mx-auto flex w-full gap-2" style={{ maxWidth: 672 }} data-measure="composer">
      <span className="grid h-12 flex-none place-items-center rounded-full bg-paper px-4 text-sm font-bold text-ink">Herramientas</span>
      <span className="flex h-12 min-w-0 flex-1 items-center rounded-full bg-paper px-5 text-sm text-ink">Escribir</span>
      <span className="grid h-12 w-12 flex-none place-items-center rounded-full bg-paper text-xl text-ink">+</span>
    </div>
  );
}

function Desktop({ mode, width, measures }: { mode: Mode; width: number; measures: boolean }) {
  const [expanded, setExpanded] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [choice, setChoice] = useState<boolean | null>(null);
  const [record, setRecord] = useState(false);
  const [left, setLeft] = useState(false);
  const timer = useRef<number | null>(null);
  const quiet = useRef(false);
  const before = useRef<{ open: string | null; touch: boolean }>({ open: null, touch: false });
  const refocus = useRef<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const app = mode === "app";
  const pinned = app && (choice ?? true);
  const rail = !app && expanded ? 264 : 64;
  const listed = app && showsList(width, pinned, record);
  const layout = blockLayout(width, listed, record);

  const keep = () => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  };
  const leave = () => {
    keep();
    timer.current = window.setTimeout(() => setOpen(null), 180);
  };
  const show = (key: string) => {
    keep();
    setOpen(key);
  };
  useEffect(() => keep, []);
  useEffect(() => {
    if (!refocus.current) return;
    root.current?.querySelector<HTMLElement>(`[data-focus="${refocus.current}"]`)?.focus();
    refocus.current = null;
  });

  const back = (key: string) => {
    keep();
    setOpen(null);
    const trigger = root.current?.querySelector<HTMLButtonElement>(`[data-access="${key}"]`);
    if (trigger && trigger !== document.activeElement) {
      quiet.current = true;
      trigger.focus();
    }
  };
  useEffect(() => {
    if (!open) return;
    const escape = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      if (root.current?.contains(document.activeElement)) back(open);
      else setOpen(null);
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  });

  const pin = (
    <button
      type="button"
      data-focus="pin"
      className={`${iconButton} ${pinned ? "bg-action/10" : ""}`}
      aria-pressed={pinned}
      aria-label={pinned ? "Soltar lista" : "Fijar lista"}
      onClick={() => {
        refocus.current = "pin";
        setChoice(!pinned);
        setOpen(pinned && !showsList(width, false, record) ? "chat" : null);
      }}
    >
      <Glyph kind="pin" />
    </button>
  );

  if (app && left) {
    return (
      <div ref={root} className="grid h-full place-items-center">
        <button type="button" data-focus="enter" className="btn-ink" onClick={() => { refocus.current = "exit"; setLeft(false); }}>
          Volver a entrar a la aplicación
        </button>
      </div>
    );
  }

  return (
    <div ref={root} className="relative flex h-full pb-3">
      <div className="relative flex-none" style={{ width: rail }} data-measure="rail">
        {measures && <Measure place="rail">{rail}</Measure>}
        <div className="flex h-16 items-center gap-2 px-2.5 pt-2">
          {app ? (
            <button type="button" data-focus="exit" className={iconButton} aria-label="Salir de Chat" onClick={() => { refocus.current = "enter"; setOpen(null); setLeft(true); }}>
              <Glyph kind="close" />
            </button>
          ) : expanded ? (
            <>
              <span className="grid h-11 w-11 flex-none place-items-center rounded-xl bg-action font-display font-extrabold text-on-action">M</span>
              <span className="flex-1 font-display text-lg font-extrabold text-ink">Panel</span>
              <button type="button" data-focus="brand" className={iconButton} aria-label="Contraer menú" aria-expanded="true" onClick={() => { refocus.current = "brand"; setExpanded(false); }}>
                <Glyph kind="panel" />
              </button>
            </>
          ) : (
            <button type="button" data-focus="brand" className="group grid h-11 w-11 place-items-center rounded-xl" aria-label="Expandir menú" aria-expanded="false" onClick={() => { refocus.current = "brand"; setExpanded(true); }}>
              <span className="col-start-1 row-start-1 grid h-11 w-11 place-items-center rounded-xl bg-action font-display font-extrabold text-on-action group-hover:opacity-0 group-focus-visible:opacity-0">M</span>
              <span className="col-start-1 row-start-1 text-ink opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100">
                <Glyph kind="panel" />
              </span>
            </button>
          )}
        </div>
        <nav aria-label={app ? "Secciones de la aplicación" : "Menú de muestra"}>
          <ul className="space-y-1 px-2.5 pt-2">
            {SECTIONS.map((section) => {
              const inbox = app && section.key === "chat";
              return (
                <li key={section.key}>
                  <button
                    type="button"
                    data-access={section.key}
                    aria-label={section.name}
                    aria-expanded={open === section.key && !(listed && inbox)}
                    className={`flex h-11 w-full items-center gap-3 rounded-xl px-2.5 text-sm font-bold text-ink hover:bg-action/10 ${open === section.key || inbox ? "bg-action/10" : ""}`}
                    onPointerEnter={(event) => event.pointerType === "mouse" && show(section.key)}
                    onPointerLeave={(event) => event.pointerType === "mouse" && leave()}
                    onPointerDown={(event) => (before.current = { open, touch: event.pointerType !== "mouse" })}
                    onFocus={(event) => {
                      if (quiet.current) quiet.current = false;
                      else if (event.currentTarget.matches(":focus-visible")) show(section.key);
                    }}
                    onClick={(event) => {
                      const again = event.detail > 0 && before.current.touch && before.current.open === section.key;
                      if (again) setOpen(null);
                      else show(section.key);
                    }}
                  >
                    <span aria-hidden="true" className="grid h-6 w-6 flex-none place-items-center">
                      <Icon name={section.icon} />
                    </span>
                    {rail > 64 && <span aria-hidden="true">{section.name}</span>}
                  </button>
                  {open === section.key && !(listed && inbox) && (
                    <div
                      className="absolute bottom-0 top-16 z-20 flex w-64 flex-col overflow-hidden rounded-3xl bg-paper shadow-2xl"
                      style={{ left: rail }}
                      role="group"
                      aria-label={inbox ? "Bandeja" : section.name}
                      data-flyout=""
                      onPointerEnter={keep}
                      onPointerLeave={(event) => event.pointerType === "mouse" && leave()}
                      onFocus={keep}
                      onBlur={(event) => !event.currentTarget.parentElement?.contains(event.relatedTarget) && leave()}
                    >
                      <BlockHead name={inbox ? "Bandeja" : section.name}>
                        {inbox && pin}
                        <button type="button" className={iconButton} aria-label="Cerrar" onClick={() => back(section.key)}>
                          <Glyph kind="close" />
                        </button>
                      </BlockHead>
                      <div className="overflow-y-auto px-3">
                        {inbox ? (
                          <People />
                        ) : (
                          <ul>
                            {section.parts.map((part) => (
                              <li key={part}>
                                <button type="button" className="flex h-11 w-full items-center rounded-xl px-2 text-sm text-ink hover:bg-action/10" onClick={() => back(section.key)}>
                                  {part}
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
      {listed && (
        <section aria-label="Bandeja" className="relative ml-2 mt-16 flex flex-none flex-col overflow-hidden rounded-3xl bg-paper" style={{ width: layout.side }} data-measure="left">
          {measures && <Measure>{layout.side}</Measure>}
          <BlockHead name="Bandeja">{pin}</BlockHead>
          <div className="px-3">
            <People />
          </div>
        </section>
      )}
      <div className="relative mx-2 flex min-w-0 flex-1 flex-col pt-16" data-measure="centre">
        {measures && <Measure>{app ? layout.centre : width - rail - 16}</Measure>}
        <div aria-hidden="true" className="absolute inset-x-0 top-7 flex justify-center gap-1 text-sm font-bold text-ink">
          {["Hoy", "Inicio", "Chat"].map((view) => (
            <span key={view} className={`rounded-xl px-4 py-2 ${view === (app ? "Chat" : "Inicio") ? "bg-action text-on-action" : ""}`}>
              {view}
            </span>
          ))}
        </div>
        <div className="mx-auto flex min-h-0 w-full flex-1 flex-col justify-between gap-3 px-6 pt-3" style={{ maxWidth: 896 + 48 }}>
          {app ? (
            <>
              <div className="flex h-11 items-center justify-between">
                <p className="text-base font-bold text-ink">Ferretería</p>
                {!record && (
                  <button type="button" data-focus="record" className="min-h-11 rounded-xl bg-paper px-4 text-sm font-bold text-ink" onClick={() => { refocus.current = "close-record"; setRecord(true); }}>
                    Ver ficha
                  </button>
                )}
              </div>
              <div className="flex-1">
                <Bubbles />
              </div>
            </>
          ) : (
            <div className="grid flex-1 grid-cols-4 content-start gap-4">
              {["Sitio", "Catálogo", "Clientes", "Estudio", "Chat", "Ventas", "Agenda", "Caja"].map((name) => (
                <span key={name} className="text-center text-sm text-ink">
                  <span className="mx-auto mb-2 block h-16 w-16 rounded-2xl bg-paper" />
                  {name}
                </span>
              ))}
            </div>
          )}
          <Composer />
        </div>
      </div>
      {app && (!record || layout.over) && <span className="mr-1 flex-none" />}
      {app && record && (
        <section
          aria-label="Ficha"
          className={`flex flex-col overflow-hidden rounded-3xl bg-paper ${layout.over ? "absolute bottom-3 right-3 top-16 z-10 shadow-2xl" : "relative mr-3 mt-16 flex-none"}`}
          style={{ width: layout.side }}
          data-measure="right"
        >
          {measures && <Measure>{layout.side}</Measure>}
          <BlockHead name="Ficha">
            <button type="button" data-focus="close-record" className={iconButton} aria-label="Cerrar ficha" onClick={() => { refocus.current = "record"; setRecord(false); }}>
              <Glyph kind="close" />
            </button>
          </BlockHead>
          <div className="px-5">
            <Facts />
          </div>
        </section>
      )}
    </div>
  );
}

function Phone({ mode }: { mode: Mode }) {
  const [screen, setScreen] = useState<"home" | "list" | "work" | "record">(mode === "app" ? "list" : "home");
  const [drawer, setDrawer] = useState(false);
  const [section, setSection] = useState<string | null>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const step = (to: "list" | "work" | "record" | "home", label: string) => (
    <button type="button" className="min-h-11 rounded-xl px-2 text-sm font-bold text-ink underline" onClick={() => setScreen(to)}>
      {label}
    </button>
  );
  const close = () => {
    setDrawer(false);
    toggle.current?.focus();
  };
  return (
    <div className="ds-stage relative mx-auto h-[34rem] max-w-sm overflow-hidden rounded-3xl p-4" onKeyDown={(event) => event.key === "Escape" && drawer && close()}>
      {mode === "menu" ? (
        <>
          <div className="flex items-center gap-2">
            <button ref={toggle} type="button" className={iconButton} aria-label="Abrir menú" aria-expanded={drawer} onClick={() => setDrawer(true)}>
              ☰
            </button>
            <p className="font-display text-lg font-extrabold text-ink">Inicio</p>
          </div>
          {drawer && (
            <nav aria-label="Menú de muestra en teléfono" className="absolute inset-y-0 left-0 z-10 w-72 overflow-y-auto bg-paper p-3 shadow-2xl">
              <button type="button" autoFocus className={iconButton} aria-label="Cerrar menú" onClick={close}>
                <Glyph kind="close" />
              </button>
              {SECTIONS.map((item) => (
                <div key={item.key}>
                  <button type="button" className="flex min-h-11 w-full items-center text-sm font-bold text-ink" aria-expanded={section === item.key} onClick={() => setSection(section === item.key ? null : item.key)}>
                    {item.name}
                  </button>
                  {section === item.key &&
                    item.parts.map((part) => (
                      <p key={part} className="flex min-h-11 items-center pl-4 text-sm text-ink">
                        {part}
                      </p>
                    ))}
                </div>
              ))}
            </nav>
          )}
        </>
      ) : screen === "list" || screen === "home" ? (
        <>
          <p className="flex min-h-11 items-center font-display text-lg font-extrabold text-ink">Bandeja</p>
          <button type="button" className="mt-2 block w-full rounded-2xl bg-paper p-2 text-left" aria-label="Abrir la conversación con Ferretería" onClick={() => setScreen("work")}>
            <People />
          </button>
        </>
      ) : screen === "work" ? (
        <>
          <div className="mb-3 flex items-center justify-between">
            {step("list", "Volver")}
            {step("record", "Ver ficha")}
          </div>
          <Bubbles />
        </>
      ) : (
        <>
          {step("work", "Volver")}
          <div className="mt-2 rounded-2xl bg-paper p-5">
            <Facts />
          </div>
        </>
      )}
    </div>
  );
}

export default function ShellExample({ mode }: { mode: Mode }) {
  const [width, setWidth] = useState(mode === "app" ? 1280 : 1024);
  const [measures, setMeasures] = useState(false);
  const [ref, available] = useWidth();
  const phone = available > 0 && available < 600;
  return (
    <div ref={ref} className="space-y-3">
      {!phone && (
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Segment label="Ancho de la ventana" value={width} onChange={setWidth} options={[1024, 1280, 1440].map((value) => ({ value, label: String(value) }))} />
          <Toggle label="Mostrar medidas" on={measures} onChange={setMeasures} />
        </div>
      )}
      <p className="text-sm text-ink">
        {phone
          ? mode === "menu"
            ? "En teléfono: toca ☰."
            : "En teléfono: una pantalla a la vez, con Volver."
          : mode === "menu"
            ? "Apunta a la marca y expande. Apunta, enfoca o toca un acceso para ver sus partes."
            : "Toca el pin, abre la ficha, ciérrala con su X y sal con la X de arriba."}
      </p>
      {phone ? (
        <Phone mode={mode} />
      ) : (
        <Stage width={width} height={620} available={available}>
          <Desktop mode={mode} width={width} measures={measures} />
        </Stage>
      )}
    </div>
  );
}
