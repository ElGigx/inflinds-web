"use client";

import { useState, type CSSProperties } from "react";
import { Segment } from "./stage";

const BRANDS = {
  orange: {
    name: "Taller Naranjo",
    mark: "TN",
    style: { "--brand": "#9a3412", "--brand-on": "#ffffff", "--brand-bg": "#fff7ed", "--brand-radius": "6px", "--brand-font": "Georgia, serif" },
  },
  breeze: {
    name: "Clínica Brisa",
    mark: "CB",
    style: { "--brand": "#155e75", "--brand-on": "#ffffff", "--brand-bg": "#f0f9ff", "--brand-radius": "22px", "--brand-font": "var(--font-display)" },
  },
};

type Brand = keyof typeof BRANDS;

export default function BrandExample() {
  const [key, setKey] = useState<Brand>("orange");
  const brand = BRANDS[key];
  return (
    <div className="space-y-3">
      <Segment<Brand>
        label="Marca del cliente"
        value={key}
        onChange={setKey}
        options={[
          { value: "orange", label: BRANDS.orange.name },
          { value: "breeze", label: BRANDS.breeze.name },
        ]}
      />
      <div className="ds-brand mx-auto max-w-md p-4" style={brand.style as CSSProperties} data-brand={key}>
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="ds-brand-mark">
            {brand.mark}
          </span>
          <p className="ds-brand-title">{brand.name}</p>
        </div>
        <ul className="mt-4 space-y-2">
          <li className="ds-brand-card flex items-center justify-between gap-3">
            <span>Cotización 104</span>
            <span className="ds-chip ds-chip-wait">Por enviar</span>
          </li>
          <li className="ds-brand-card flex items-center justify-between gap-3">
            <span>Factura 88</span>
            <span className="ds-chip ds-chip-late">Vencida</span>
          </li>
        </ul>
        <button type="button" className="ds-brand-button mt-4 w-full">
          Nueva cotización
        </button>
        <nav aria-label="Accesos del panel de muestra" className="mt-4 grid grid-cols-3 gap-1 text-center text-sm">
          {["Hoy", "Inicio", "Chat"].map((view) => (
            <span key={view} className={`ds-brand-view ${view === "Inicio" ? "ds-brand-view-on" : ""}`}>
              {view}
            </span>
          ))}
        </nav>
      </div>
      <p className="text-center text-sm text-ink">Cambian logo, letra, colores y esquinas. No cambian la estructura ni el rojo de lo vencido.</p>
    </div>
  );
}
