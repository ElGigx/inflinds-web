"use client";

import { useState } from "react";

const GROUPS = [
  { key: "sell", name: "Vender", items: ["Clientes", "Cotizaciones", "Correo"] },
  { key: "publish", name: "Publicar", items: ["Certificados"] },
  { key: "run", name: "Operar", items: ["Proyectos", "Agenda"] },
  { key: "service", name: "Mi servicio", items: ["Mi servicio"] },
  { key: "assist", name: "Asistencia", items: ["Asistente", "Ayuda"] },
];

export default function LauncherExample() {
  const [open, setOpen] = useState<string | null>(null);
  const group = GROUPS.find((item) => item.key === open);
  return (
    <div className="ds-stage rounded-2xl p-4" onKeyDown={(event) => event.key === "Escape" && setOpen(null)}>
      <ul className="ds-launch flex snap-x gap-3 overflow-x-auto pb-2" aria-label="Accesos de muestra">
        {GROUPS.map((item) => {
          const folder = item.items.length > 1;
          const label = folder ? item.name : item.items[0];
          return (
            <li key={item.key} className="snap-start">
              <button
                type="button"
                className="flex h-full w-full flex-col items-center gap-1 rounded-xl text-center text-sm text-ink"
                aria-expanded={folder ? open === item.key : undefined}
                aria-label={folder ? `${label}, carpeta de ${item.items.length}` : label}
                onClick={() => setOpen(folder && open !== item.key ? item.key : null)}
              >
                <span aria-hidden="true" className={`ds-tile ds-cat-${item.key} ${folder ? "ds-tile-folder" : ""}`} data-tile={folder ? "folder" : "single"}>
                  {label[0]}
                </span>
                <span className="leading-tight">{label}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <div className="mt-3 min-h-14" aria-live="polite">
        {group && (
          <ul className="flex flex-wrap gap-2 rounded-2xl bg-paper p-2" aria-label={group.name}>
            {group.items.map((item) => (
              <li key={item}>
                <button type="button" className={`ds-soft ds-cat-${group.key} min-h-11 rounded-xl px-4 text-sm font-bold`} onClick={() => setOpen(null)}>
                  {item}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
