"use client";

import { useState } from "react";
import Icon from "@/components/Icon";
import { Mark } from "@/components/ds/DsIsotypes";

type Art = { kind: "folder" | "element"; symbol: string };
type Group = { key: "sell" | "publish" | "run" | "service" | "assist"; name: string; art: Art | null; icon?: string; items: [string, string | null][] };

const GROUPS: Group[] = [
  { key: "sell", name: "Vender", art: { kind: "folder", symbol: "app-sales" }, items: [["Cotizaciones", "quotes"], ["Pedidos", "orders"], ["Envíos", "shipments"]] },
  { key: "publish", name: "Publicar", art: { kind: "element", symbol: "certificates" }, items: [["Certificados", "certificates"]] },
  { key: "run", name: "Operar", art: { kind: "folder", symbol: "app-agenda" }, items: [["Calendario", "calendar"], ["Citas", "appointments"]] },
  { key: "service", name: "Mi servicio", art: null, icon: "receipt", items: [["Mi servicio", null]] },
  { key: "assist", name: "Asistencia", art: { kind: "folder", symbol: "app-chat" }, items: [["Asistente", "agent"], ["Conversaciones", "conversations"]] },
];

export default function LauncherExample() {
  const [open, setOpen] = useState<string | null>(null);
  const group = GROUPS.find((item) => item.key === open);
  return (
    <div className="ds-stage rounded-2xl p-4" onKeyDown={(event) => event.key === "Escape" && setOpen(null)}>
      <ul className="ds-launch flex snap-x gap-3 overflow-x-auto pb-2" aria-label="Accesos de muestra">
        {GROUPS.map((item) => {
          const folder = item.items.length > 1;
          const label = folder ? item.name : item.items[0][0];
          return (
            <li key={item.key} className="snap-start">
              <button
                type="button"
                className="flex h-full w-full flex-col items-center gap-1 rounded-xl text-center text-sm text-ink"
                aria-expanded={folder ? open === item.key : undefined}
                aria-label={folder ? `${label}, carpeta de ${item.items.length}` : label}
                onClick={() => setOpen(folder && open !== item.key ? item.key : null)}
              >
                <span aria-hidden="true" className="grid h-16 w-16 place-items-center" data-tile={folder ? "folder" : "single"} data-isotype={item.art?.symbol ?? "none"}>
                  {item.art ? (
                    <Mark kind={item.art.kind} name={item.art.symbol} family={item.key} size={56} />
                  ) : (
                    <span className={`ds-tile ds-soft ds-cat-${item.key}`}>
                      <Icon name={item.icon ?? "info"} />
                    </span>
                  )}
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
            {group.items.map(([item, symbol]) => (
              <li key={item}>
                <button type="button" className="flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-ink hover:bg-action/10" onClick={() => setOpen(null)}>
                  {symbol && (
                    <span aria-hidden="true">
                      <Mark kind="element" name={symbol} family={group.key} size={32} />
                    </span>
                  )}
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
