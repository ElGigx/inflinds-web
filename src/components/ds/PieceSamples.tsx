"use client";

import { useState } from "react";
import Choice from "@/components/Choice";
import PanelTabs from "@/components/PanelTabs";

export function ChoiceSample() {
  const [value, setValue] = useState<"month" | "year">("year");
  return (
    <Choice
      label="Cada cuánto se paga"
      value={value}
      onChange={setValue}
      options={[
        { value: "month", label: "Mes a mes", detail: "12 pagos" },
        { value: "year", label: "Un año", detail: "Pagas 11 meses" },
      ]}
    />
  );
}

export function WhichPiece() {
  const [tab, setTab] = useState("what");
  const rows = [
    {
      need: "Cambiar la información",
      sample: (
        <PanelTabs
          label="Secciones de muestra"
          active={tab}
          onPick={setTab}
          tabs={[
            { key: "what", label: "Qué hace" },
            { key: "price", label: "Precio" },
            { key: "guide", label: "Guía" },
          ]}
        />
      ),
    },
    { need: "Escoger un valor", sample: <ChoiceSample /> },
    { need: "Acción principal", sample: <button type="button" className="btn-ink">Pedir cotización</button> },
    { need: "Acción secundaria", sample: <button type="button" className="link-text">Ver el detalle</button> },
    {
      need: "Etiqueta informativa",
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
