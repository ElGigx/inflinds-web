import type { ReactNode } from "react";

export const iconButton = "grid h-11 w-11 flex-none place-items-center rounded-xl text-ink hover:bg-action/10";

const GLYPHS = {
  panel: "M4 5h16v14H4zM9 5v14",
  close: "M6 6l12 12M18 6L6 18",
  pin: "M9 4h6l-1 6 3 3H7l3-3zM12 13v7",
  back: "M19 12H5M11 6l-6 6 6 6",
  summary: "M4 4h7v7H4zM13 4h7v4h-7zM13 11h7v9h-7zM4 14h7v6H4z",
  record: "M5 3h14v18H5zM9 8h6M9 12h6M9 16h3",
  mic: "M9 6a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0zM6 11a6 6 0 0 0 12 0M12 17v4",
  send: "M4 12l16-8-6 16-3-6z",
  plus: "M12 5v14M5 12h14",
  tools: "M4 7h16M4 12h16M4 17h16M9 5v4M15 10v4M8 15v4",
  settings: "M4 8h10M18 8h2M4 16h2M10 16h10M14 6v4M6 14v4",
};

export function Glyph({ kind }: { kind: keyof typeof GLYPHS }) {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 flex-none" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={GLYPHS[kind]} />
    </svg>
  );
}

export const PEOPLE = [
  ["Ferretería", "¿Me cotizas?"],
  ["Ana Prueba", "Gracias"],
  ["Luis Prueba", "¿A qué hora?"],
  ["Rosa Prueba", "Listo"],
];

export const FACTS = [
  ["Etapa", "Cotizando"],
  ["Pedidos", "3"],
  ["Última cotización", "$ 850.000"],
];

export function Bubbles() {
  return (
    <div className="space-y-2 text-base">
      <p className="ds-say ds-say-other">¿Me cotizas 3 galones?</p>
      <p className="ds-say ds-say-me ml-auto">Claro, ya te la envío</p>
      <p className="ds-say ds-say-other">Quedo atento</p>
    </div>
  );
}

export function People() {
  return (
    <ul className="space-y-1">
      {PEOPLE.map(([name, line], index) => (
        <li key={name} className={`rounded-xl px-2 py-2 text-sm text-ink ${index === 0 ? "bg-action/10" : ""}`}>
          <span className="block font-bold">{name}</span>
          <span className="block">{line}</span>
        </li>
      ))}
    </ul>
  );
}

export function Facts() {
  return (
    <dl className="space-y-3 text-sm text-ink">
      {FACTS.map(([name, value]) => (
        <div key={name}>
          <dt className="text-slate">{name}</dt>
          <dd className="font-bold">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function BlockHead({ name, children }: { name: string; children?: ReactNode }) {
  return (
    <div className="flex h-14 flex-none items-center justify-between pl-5 pr-1.5">
      <p className="truncate text-base font-bold text-ink">{name}</p>
      <span className="flex">{children}</span>
    </div>
  );
}

export const roundButton = "grid h-12 w-12 flex-none place-items-center rounded-full bg-paper text-ink";

export function Composer() {
  return (
    <div className="mx-auto flex w-full gap-2" style={{ maxWidth: 672 }} data-measure="composer">
      <span className={roundButton} data-part="tools">
        <Glyph kind="tools" />
      </span>
      <span className="flex h-12 min-w-0 flex-1 items-center gap-2 rounded-full bg-paper pl-5 pr-4 text-sm text-ink" data-part="field">
        <span className="min-w-0 flex-1 truncate">Escribir</span>
        <Glyph kind="mic" />
      </span>
      <span className={roundButton} data-part="plus">
        <Glyph kind="plus" />
      </span>
    </div>
  );
}
