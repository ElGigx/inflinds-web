"use client";

import { useRef, useState } from "react";
import Choice from "@/components/Choice";

const MODULES = [
  { key: "site", name: "Sitio", note: "Que te encuentren" },
  { key: "orders", name: "Pedidos", note: "Del sí al pago" },
  { key: "bookings", name: "Agenda", note: "Cumplir lo prometido" },
];

export function BuildSample() {
  const [picked, setPicked] = useState<string[]>(["site"]);
  const [open, setOpen] = useState(false);
  const names = MODULES.filter((item) => picked.includes(item.key)).map((item) => item.name);
  const plan = names.length === 0 ? "Aún vacío" : names.length === MODULES.length ? "Completo" : "Inicial";
  const value = `$ ${(names.length * 20000).toLocaleString("es-CO")} al mes`;
  return (
    <div className="grid gap-6 sm:grid-cols-[1fr_15rem]">
      <ul className="divide-y divide-line rounded-2xl border border-line bg-paper px-4">
        {MODULES.map((item) => {
          const on = picked.includes(item.key);
          return (
            <li key={item.key}>
              <button
                type="button"
                aria-pressed={on}
                className="flex min-h-14 w-full items-center gap-3 text-left"
                onClick={() => setPicked(on ? picked.filter((key) => key !== item.key) : [...picked, item.key])}
              >
                <span aria-hidden="true" className={`grid h-6 w-6 shrink-0 place-items-center rounded-md border-[1.5px] text-sm font-bold ${on ? "border-action bg-action text-on-action" : "border-field-border"}`}>
                  {on ? "✓" : ""}
                </span>
                <span>
                  <span className="block font-bold text-ink">{item.name}</span>
                  <span className="block text-sm text-slate">{item.note}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="ds-night flex flex-col rounded-2xl p-4" role="group" aria-label="Resumen">
        <button type="button" aria-expanded={open} className="flex min-h-11 w-full items-center justify-between gap-3 text-left sm:hidden" onClick={() => setOpen(!open)}>
          <span>
            <span className="block font-bold">Tu plan: {plan}</span>
            <span className="block text-sm tabular-nums opacity-80">{value}</span>
          </span>
          <span className="text-sm underline underline-offset-4">{open ? "Ocultar" : "Ver resumen"}</span>
        </button>
        <div className={`${open ? "flex" : "hidden"} flex-col pt-3 sm:flex sm:h-full sm:pt-0`}>
          <p className="hidden text-sm font-bold opacity-80 sm:block">Tu plan</p>
          <p className="hidden font-display text-2xl font-extrabold sm:block">{plan}</p>
          <p className="mt-1 text-sm opacity-80">{names.length ? names.join(", ") : "Marca lo que necesitas."}</p>
          <p className="mt-3 hidden font-display text-xl font-extrabold tabular-nums sm:block">{value}</p>
          <p className="text-xs opacity-70 sm:mb-4">Valor de muestra.</p>
          <button type="button" className="mt-4 min-h-11 rounded-2xl bg-white px-4 text-sm font-bold text-night-800 sm:mt-auto">
            Armar mi plan
          </button>
        </div>
      </div>
    </div>
  );
}

export function ChoiceSample() {
  const [value, setValue] = useState("two");
  return (
    <div>
      <Choice
        label="Cuántas marcas"
        value={value}
        onChange={setValue}
        options={[
          { value: "one", label: "1 marca", detail: "Incluida" },
          { value: "two", label: "2 marcas", detail: "$ 20.000 al mes" },
        ]}
      />
      <p className="mt-2 text-xs text-slate">Valores de muestra.</p>
    </div>
  );
}

const TERMS = [
  { value: "half", label: "6 meses", date: "24 jun 2027" },
  { value: "year", label: "1 año", date: "24 dic 2027" },
];

export function TimelineSample() {
  const [term, setTerm] = useState("year");
  const group = useRef<HTMLDivElement>(null);
  const move = (next: number) => {
    setTerm(TERMS[next].value);
    group.current?.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  };
  return (
    <div>
      <p className="mb-2 font-display text-2xl font-extrabold text-ink">{term === "year" ? "$ 100.000" : "$ 60.000"}</p>
      <div
        ref={group}
        role="radiogroup"
        aria-label="Plazo"
        className="ds-timeline"
        data-end={term}
        onKeyDown={(event) => {
          const step = event.key === "ArrowRight" || event.key === "ArrowDown" ? 1 : event.key === "ArrowLeft" || event.key === "ArrowUp" ? -1 : 0;
          if (!step) return;
          event.preventDefault();
          move((TERMS.findIndex((item) => item.value === term) + step + TERMS.length) % TERMS.length);
        }}
      >
        <div className="ds-stop" data-reached="true" aria-hidden="true">
          <i />
          <b>Hoy</b>
          <span>24 dic 2026</span>
        </div>
        {TERMS.map((item, index) => (
          <button
            key={item.value}
            type="button"
            role="radio"
            aria-checked={term === item.value}
            tabIndex={term === item.value ? 0 : -1}
            data-reached={term === "year" || item.value === "half"}
            className="ds-stop"
            onClick={() => move(index)}
          >
            <i />
            <b>{item.label}</b>
            <span>{item.date}</span>
          </button>
        ))}
      </div>
      <p className="mt-2 text-xs text-slate">Fechas si pagas hoy. Valores de muestra.</p>
    </div>
  );
}

const SIBLINGS = [
  { key: "a", label: "Inicial", text: "Para empezar a vender." },
  { key: "b", label: "Medio", text: "Para atender sin dejar a nadie." },
  { key: "c", label: "Completo", text: "Para crecer con todo." },
];

export function SwipeSample() {
  const [at, setAt] = useState(0);
  const deck = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const go = (next: number) => {
    const node = deck.current;
    if (!node) return;
    setAt(next);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollTo({ left: next * node.clientWidth, behavior: calm ? "auto" : "smooth" });
  };
  return (
    <div>
      <div
        ref={tabs}
        role="tablist"
        aria-label="Plan"
        className="underline-tabs sm:hidden"
        onKeyDown={(event) => {
          const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
          if (!step) return;
          event.preventDefault();
          const next = (at + step + SIBLINGS.length) % SIBLINGS.length;
          go(next);
          tabs.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
        }}
      >
        {SIBLINGS.map((item, index) => (
          <button key={item.key} type="button" role="tab" aria-selected={at === index} tabIndex={at === index ? 0 : -1} className="underline-tab" onClick={() => go(index)}>
            {item.label}
          </button>
        ))}
      </div>
      <div
        ref={deck}
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] sm:grid sm:grid-cols-3 sm:gap-3 sm:overflow-visible"
        onScroll={(event) => {
          const node = event.currentTarget;
          if (node.clientWidth && node.scrollWidth > node.clientWidth) setAt(Math.round(node.scrollLeft / node.clientWidth));
        }}
      >
        {SIBLINGS.map((item) => (
          <div key={item.key} className="w-full shrink-0 snap-center py-3 sm:rounded-2xl sm:border sm:border-line sm:p-4">
            <p className="font-display text-lg font-extrabold text-ink">{item.label}</p>
            <p className="text-sm text-slate">{item.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ActionSample() {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
      <button type="button" className="btn-ink">
        Armar mi plan
      </button>
      <button type="button" className="link-text">
        Ver qué incluye
      </button>
    </div>
  );
}

const SECTION_TABS = [
  ["what", "Qué hace"],
  ["price", "Precio"],
  ["guide", "Guía"],
];

export function WhichPiece() {
  const [tab, setTab] = useState("what");
  const rows = [
    {
      need: "Cambiar la información",
      sample: (
        <div
          className="underline-tabs"
          role="tablist"
          aria-label="Secciones de muestra"
          onKeyDown={(event) => {
            const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
            if (!step) return;
            event.preventDefault();
            const next = (SECTION_TABS.findIndex(([key]) => key === tab) + step + SECTION_TABS.length) % SECTION_TABS.length;
            setTab(SECTION_TABS[next][0]);
            event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
          }}
        >
          {SECTION_TABS.map(([key, label]) => (
            <button key={key} type="button" role="tab" aria-selected={tab === key} tabIndex={tab === key ? 0 : -1} className="underline-tab" onClick={() => setTab(key)}>
              {label}
            </button>
          ))}
        </div>
      ),
    },
    { need: "Escoger un valor", sample: <ChoiceSample /> },
    { need: "Escoger un plazo", sample: <TimelineSample /> },
    { need: "Actuar", sample: <ActionSample /> },
    {
      need: "Informar",
      sample: (
        <ul className="grid gap-x-6 sm:grid-cols-2">
          {["Diseño", "Desarrollo"].map((item) => (
            <li key={item} className="border-b border-line py-2 text-sm font-bold text-ink">
              {item}
            </li>
          ))}
        </ul>
      ),
    },
  ];
  return (
    <dl className="grid gap-4">
      {rows.map((row) => (
        <div key={row.need} className="grid gap-2 border-b border-line pb-4 sm:grid-cols-[12rem_1fr] sm:items-center">
          <dt className="text-sm font-bold text-slate">{row.need}</dt>
          <dd className="min-w-0">{row.sample}</dd>
        </div>
      ))}
    </dl>
  );
}
