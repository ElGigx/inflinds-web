"use client";

import { useState } from "react";
import { Icon, Modal } from "./parts";
import { useFrame } from "./work-shared";

export interface Choice {
  key: string;
  label: string;
  count?: number;
}

function Choices({ title, options, value, onPick, onClose }: { title: string; options: Choice[]; value: string; onPick: (key: string) => void; onClose: () => void }) {
  return (
    <Modal title={title} anchored onClose={onClose}>
      <ul className="choose">
        {options.map((option) => (
          <li key={option.key}>
            <button
              type="button"
              aria-pressed={option.key === value}
              onClick={() => {
                onPick(option.key);
                onClose();
              }}
            >
              <span>{option.label}</span>
              {option.count === undefined ? null : <small>{option.count}</small>}
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

export default function ViewHead({ title, count, views = [], view = "", onView, onBack, backLabel = "Volver a Inicio", filters, filter = "", onFilter }: { title: string; count?: number; views?: Choice[]; view?: string; onView?: (key: string) => void; onBack?: () => void; backLabel?: string; filters?: Choice[]; filter?: string; onFilter?: (key: string) => void }) {
  const [open, setOpen] = useState<"view" | "filter" | null>(null);
  const current = views.find((option) => option.key === view) ?? views[0];
  const { pin, peek } = useFrame();
  const narrowed = filters?.find((option) => option.key === filter && option.key !== "");

  return (
    <>
      <div className="view-head">
        {onBack ? (
          <button type="button" className="icon-btn back-to" aria-label={backLabel} onClick={onBack}>
            <Icon name="back" />
          </button>
        ) : null}
        <h2>{title}</h2>
        {count === undefined ? null : <small className="mute">{count}</small>}
        {current ? (
          <button type="button" className="view-switch" aria-haspopup="dialog" onClick={() => setOpen("view")}>
            {current.label}
            {current.count === undefined ? null : <small>{current.count}</small>}
            <Icon name="chevron" />
          </button>
        ) : null}
        {filters && filters.length > 0 && onFilter ? (
          <button type="button" className="icon-btn filter" aria-haspopup="dialog" aria-label="Filtrar" onClick={() => setOpen("filter")}>
            <Icon name="filter" />
          </button>
        ) : null}
        {pin ? (
          <button type="button" className="icon-btn pin" aria-pressed={pin.on} aria-label="Fijar lista" title={pin.on ? "Soltar lista" : "Fijar lista"} onClick={pin.toggle}>
            <Icon name="pin" />
          </button>
        ) : null}
        {peek.on ? (
          <button type="button" className="icon-btn peek-close" aria-label="Cerrar lista" onClick={peek.close}>
            <Icon name="close" />
          </button>
        ) : null}
      </div>
      {narrowed && onFilter ? (
        <button type="button" className="chip-off" onClick={() => onFilter("")}>
          {narrowed.label}
          <Icon name="close" />
          <span className="sr">Quitar filtro</span>
        </button>
      ) : null}
      {open === "view" && onView ? <Choices title="Vista" options={views} value={view} onPick={onView} onClose={() => setOpen(null)} /> : null}
      {open === "filter" && filters && onFilter ? <Choices title="Filtrar" options={filters} value={filter} onPick={onFilter} onClose={() => setOpen(null)} /> : null}
    </>
  );
}
