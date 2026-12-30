"use client";

import { useState } from "react";
import { Measure, Segment, Stage, Toggle, blockLayout, showsList, useWidth } from "./stage";

type Grid = "page" | "work" | "content" | "reading";

const SPACE: [string, number, string][] = [
  ["space-1", 4, "Ícono y su texto"],
  ["space-2", 8, "Bloques y piezas hermanas"],
  ["space-3", 12, "Borde de la ventana"],
  ["space-4", 16, "Borde del teléfono"],
  ["space-5", 20, "Texto dentro de un bloque"],
  ["space-6", 24, "Entre grupos"],
  ["space-8", 32, "Entre secciones"],
  ["space-12", 48, "Aire del centro"],
  ["space-16", 64, "Alto de la barra"],
  ["space-20", 80, "Secciones del sitio"],
];

const box = "rounded-xl bg-paper";

function PageGrid({ phone, measures }: { phone: boolean; measures: boolean }) {
  const columns = phone ? 4 : 12;
  const gap = phone ? 8 : 24;
  const grid = { gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, columnGap: gap };
  const spans = phone ? [[4, 4], [4, 4, 4]] : [[7, 5], [4, 4, 4]];
  return (
    <div className="h-full" style={{ padding: phone ? 16 : 24 }}>
      <div className="relative h-full" data-measure="container">
        {measures && <Measure>{phone ? "4 columnas · canal 8 · borde 16" : "Contenedor 1152 · 12 columnas · canal 24"}</Measure>}
        <div className="absolute inset-0 grid" style={grid} aria-hidden="true">
          {Array.from({ length: columns }, (_, index) => (
            <span key={index} className="rounded-sm bg-action/5" />
          ))}
        </div>
        <div className="relative space-y-4 pt-12">
          {spans.map((row, line) => (
            <div key={line} className="grid gap-y-3" style={grid}>
              {row.map((span, index) => (
                <div key={index} className={`${box} flex h-24 items-center justify-center border border-line text-sm font-bold text-ink`} style={{ gridColumn: `span ${span}` }}>
                  {span} de {columns}
                </div>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function WorkGrid({ width, pin, right, measures }: { width: number; pin: boolean; right: boolean; measures: boolean }) {
  const left = showsList(width, pin, right);
  const { side, over, centre } = blockLayout(width, left, right);
  const block = "rounded-3xl bg-paper p-5 text-base font-bold text-ink";
  return (
    <div className="relative flex h-full pb-3">
      <div className="relative w-16 flex-none pt-20" data-measure="rail">
        {measures && <Measure place="rail">64</Measure>}
        {[1, 2, 3, 4].map((item) => (
          <span key={item} className="mx-auto mb-3 block h-10 w-10 rounded-xl bg-paper" />
        ))}
      </div>
      {left && (
        <div className={`${block} relative ml-2 mt-16 flex-none`} style={{ width: side }} data-measure="left">
          {measures && <Measure>{side}</Measure>}
          <p className="mt-5">Cambiar</p>
        </div>
      )}
      <div className="relative mx-2 min-w-0 flex-1 pt-16" data-measure="centre">
        {measures && <Measure>{centre}</Measure>}
        <div className="mx-auto flex h-full flex-col justify-between px-6 py-5" style={{ maxWidth: 896 + 48 }}>
          <p className="text-base font-bold text-ink">Hacer · hasta 896</p>
          <span className="mx-auto block h-14 w-full rounded-full bg-paper" style={{ maxWidth: 672 }} />
        </div>
      </div>
      {right && (
        <div className={`${block} ${over ? "absolute bottom-3 right-3 top-16 shadow-2xl" : "relative mr-3 mt-16 flex-none"}`} style={{ width: side }} data-measure="right">
          {measures && <Measure>{over ? `${side} encima` : side}</Measure>}
          <p className="mt-5">Trabajar</p>
        </div>
      )}
      {(!right || over) && <span className="mr-1 flex-none" />}
    </div>
  );
}

function ContentGrid({ phone, measures }: { phone: boolean; measures: boolean }) {
  const columns = phone ? 4 : 6;
  return (
    <div className="relative h-full space-y-5 p-5 pt-12">
      {measures && <Measure>{phone ? "4 accesos · fichas de 240 o más · filas 44 y 56" : "6 accesos · fichas de 240 o más, canal 12 · filas 44 y 56"}</Measure>}
      <div className="grid gap-3" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {Array.from({ length: columns }, (_, index) => (
          <span key={index} className={`${box} h-16`} />
        ))}
      </div>
      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" }}>
        {(phone ? [1] : [1, 2, 3]).map((item) => (
          <div key={item} className={`${box} h-24 p-4 text-sm font-bold text-ink`}>
            Ficha
          </div>
        ))}
      </div>
      <ul className={`${box} divide-y divide-line px-4 text-sm text-ink`}>
        <li className="flex min-h-11 items-center justify-between">
          <span>Fila de una línea</span>
          <span className="tabular-nums">128</span>
        </li>
        <li className="flex min-h-14 items-center justify-between">
          <span>
            Fila con segunda línea<span className="block text-slate">Detalle</span>
          </span>
          <span className="tabular-nums">42</span>
        </li>
      </ul>
    </div>
  );
}

function ReadingGrid({ phone, measures }: { phone: boolean; measures: boolean }) {
  return (
    <div className="relative mx-auto h-full px-4 pt-12" style={{ maxWidth: "68ch" }}>
      {measures && <Measure>{phone ? "16 · 32 · 12" : "65 a 75 letras · 16 entre párrafos · 32 y 12 en el título"}</Measure>}
      <p className="text-base leading-relaxed text-ink">Una sola columna para leer. La línea no es tan larga que el ojo se pierda ni tan corta que salte a cada rato.</p>
      <p className="mt-4 text-base leading-relaxed text-ink">Entre párrafos hay dieciséis píxeles, así se ven juntos y a la vez separados.</p>
      <p className="mt-8 font-display text-xl font-extrabold text-ink">Un título</p>
      <p className="mt-3 text-base leading-relaxed text-ink">El título queda más cerca de su texto que del texto anterior.</p>
    </div>
  );
}

export default function GridsExample() {
  const [grid, setGrid] = useState<Grid>("work");
  const [size, setSize] = useState(1280);
  const [pin, setPin] = useState(false);
  const [right, setRight] = useState(false);
  const [measures, setMeasures] = useState(true);
  const [ref, available] = useWidth();
  const phone = available > 0 && available < 600;
  const left = showsList(size, pin, right);
  const layout = blockLayout(size, left, right);
  const stage =
    grid === "work" ? { width: size, height: 560 } : phone ? { width: 343, height: 520 } : grid === "page" ? { width: 1200, height: 340 } : { width: 900, height: 420 };

  return (
    <div ref={ref} className="space-y-4">
      <Segment<Grid>
        label="Grilla"
        value={grid}
        onChange={setGrid}
        options={[
          { value: "page", label: "Página" },
          { value: "work", label: "Trabajo" },
          { value: "content", label: "Contenido" },
          { value: "reading", label: "Lectura" },
        ]}
      />
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        {grid === "work" && (
          <>
            <Segment label="Ancho de la ventana" value={size} onChange={setSize} options={[1024, 1280, 1440, 1920].map((value) => ({ value, label: String(value) }))} />
            <Toggle label="Pin en la lista" on={pin} onChange={setPin} />
            <Toggle label="Abrir la derecha" on={right} onChange={setRight} />
          </>
        )}
        <Toggle label="Mostrar medidas" on={measures} onChange={setMeasures} />
      </div>
      {grid === "work" && (
        <p aria-live="polite" className="rounded-xl bg-paper-soft px-4 py-3 text-sm text-ink" data-readout="">
          {`Ventana ${size}: riel 64, ${left ? `izquierda ${layout.side}, ` : ""}centro ${layout.centre}, ${right ? `derecha ${layout.side}${layout.over ? " encima" : ""}` : "sin derecha"}.`}
        </p>
      )}
      <Stage width={stage.width} height={stage.height} available={available}>
        {grid === "page" && <PageGrid phone={phone} measures={measures} />}
        {grid === "work" && <WorkGrid width={size} pin={pin} right={right} measures={measures} />}
        {grid === "content" && <ContentGrid phone={phone} measures={measures} />}
        {grid === "reading" && <ReadingGrid phone={phone} measures={measures} />}
      </Stage>
      <div>
        <h3 className="pt-2 font-display text-lg font-extrabold text-ink">Escala de espacio, a tamaño real</h3>
        <ul className="mt-2 space-y-2">
          {SPACE.map(([name, value, use]) => (
            <li key={name} className="grid grid-cols-[4.5rem_5rem_1fr] items-center gap-3 text-sm text-ink">
              <span className="font-mono text-xs">{name}</span>
              <span className="flex items-center">
                <span className="block h-3 bg-action" style={{ width: value }} data-space={value} />
              </span>
              <span>{`${value} px · ${use}`}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
