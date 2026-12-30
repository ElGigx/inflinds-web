"use client";

import { useRef, useState, type KeyboardEvent } from "react";

const VIEWS = [
  { name: "Todos", count: 128 },
  { name: "Por firmar", count: 6 },
  { name: "Vencidos", count: 2 },
];

export function ListHeaderExample() {
  const [view, setView] = useState(0);
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLUListElement>(null);

  const focusItem = (index: number) => menu.current?.querySelectorAll<HTMLButtonElement>("button")[(index + VIEWS.length) % VIEWS.length]?.focus();
  const show = () => {
    setOpen(true);
    window.setTimeout(() => focusItem(view), 0);
  };
  const close = () => {
    setOpen(false);
    trigger.current?.focus();
  };
  const onKeyDown = (event: KeyboardEvent) => {
    const items = Array.from(menu.current?.querySelectorAll("button") ?? []);
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    if (event.key === "Escape" && open) close();
    else if (event.key === "ArrowDown") {
      event.preventDefault();
      if (open) focusItem(index + 1);
      else show();
    } else if (event.key === "ArrowUp" && open) {
      event.preventDefault();
      focusItem(index - 1);
    }
  };

  return (
    <div className="ds-stage h-64 rounded-2xl p-3">
      <div
        className="flex items-center gap-1"
        onKeyDown={onKeyDown}
        onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setOpen(false)}
      >
        <p className="truncate font-display text-lg font-extrabold text-ink">Certificados</p>
        <span className="relative flex-none">
          <button ref={trigger} type="button" className="flex min-h-11 items-center gap-1 rounded-xl px-2 text-sm font-bold text-ink" aria-haspopup="menu" aria-expanded={open} onClick={() => (open ? close() : show())}>
            {VIEWS[view].name} <span className="font-mono">{VIEWS[view].count}</span> <span aria-hidden="true">▾</span>
          </button>
          {open && (
            <ul ref={menu} role="menu" aria-label="Vista" className="absolute left-0 top-full z-10 w-48 rounded-2xl bg-paper p-1 shadow-2xl">
              {VIEWS.map((item, index) => (
                <li key={item.name} role="none">
                  <button type="button" role="menuitemradio" aria-checked={index === view} className={`flex min-h-11 w-full items-center justify-between rounded-xl px-3 text-sm text-ink ${index === view ? "bg-action/10 font-bold" : ""}`} onClick={() => { setView(index); close(); }}>
                    <span>{item.name}</span>
                    <span className="font-mono">{item.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </span>
        <span className="ml-auto flex flex-none">
          <button type="button" className="min-h-11 rounded-xl px-2 text-sm font-bold text-ink">Filtros</button>
          <button type="button" className="h-11 w-11 rounded-xl text-lg text-ink" aria-label="Más acciones">⋯</button>
        </span>
      </div>
    </div>
  );
}

export function QuickViewsExample() {
  const [current, setCurrent] = useState("Inicio");
  return (
    <nav aria-label="Miradas de muestra" className="ds-stage rounded-2xl p-4">
      <ul className="flex justify-center gap-5">
        {["Hoy", "Inicio", "Chat"].map((view) => (
          <li key={view}>
            <a
              href={`#${view}`}
              aria-current={current === view ? "page" : undefined}
              onClick={(event) => {
                event.preventDefault();
                setCurrent(view);
              }}
              className={`flex min-h-11 items-center rounded-xl px-4 text-sm font-bold ${current === view ? "bg-action text-on-action" : "text-ink"} ${view === "Inicio" ? "px-6" : ""}`}
            >
              {view}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
