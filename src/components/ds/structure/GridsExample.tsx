"use client";

import { Fragment, useState, type CSSProperties } from "react";
import Icon from "@/components/Icon";
import { BlockHead, Bubbles, Composer, Facts, Glyph, People } from "./pieces";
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

function Gap({ on, size, down = false }: { on: boolean; size: number; down?: boolean }) {
  return <span aria-hidden="true" data-gap={size} className={`block flex-none ${on ? "ds-gap" : ""}`} style={down ? { height: size, width: "100%" } : { width: size, alignSelf: "stretch" }} />;
}

function Strip({ on, style }: { on: boolean; style: CSSProperties }) {
  return on ? <span aria-hidden="true" className="ds-gap pointer-events-none absolute z-20" style={style} /> : null;
}

function Tag({ x, at = x, row, text }: { x: number; at?: number; row: 0 | 1; text: string }) {
  return (
    <>
      <span aria-hidden="true" className="absolute z-20 w-px bg-action" style={{ left: at, top: row ? 46 : 16, height: row ? 20 : 50 }} />
      <span aria-hidden="true" data-tag="" className="absolute z-30 -translate-x-1/2 whitespace-nowrap rounded-md bg-action px-1.5 font-mono font-bold leading-snug text-on-action" style={{ left: x, top: row ? 34 : 4, fontSize: "min(var(--measure, 14px), 19px)" }}>
        {text}
      </span>
    </>
  );
}

function PageGrid({ phone, measures }: { phone: boolean; measures: boolean }) {
  const columns = phone ? 4 : 12;
  const gutter = phone ? 8 : 24;
  const margin = phone ? 16 : 24;
  const width = phone ? 343 : 1200;
  const column = (width - 2 * margin - (columns - 1) * gutter) / columns;
  const box = "relative flex flex-none flex-col justify-center rounded-2xl bg-paper p-4";
  const span = (count: number) => count * column + (count - 1) * gutter;
  return (
    <div className="relative h-full overflow-hidden">
      <div className="absolute inset-0 flex" aria-hidden="true">
        <Gap on={measures} size={margin} />
        {Array.from({ length: columns }, (_, index) => (
          <Fragment key={index}>
            {index > 0 && <Gap on={measures} size={gutter} />}
            <span className={`flex-1 ${measures ? "bg-action/5" : ""}`} />
          </Fragment>
        ))}
        <Gap on={measures} size={margin} />
      </div>
      {measures && !phone && (
        <>
          <Tag x={margin / 2 + 46} at={margin / 2} row={1} text="borde 24" />
          <Tag x={margin + 2 * column + 1.5 * gutter} row={1} text="canal 24" />
          <Tag x={width / 2} row={0} text="Contenedor 1152 · 12 columnas" />
          <Tag x={width - margin / 2 - 46} at={width - margin / 2} row={1} text="borde 24" />
        </>
      )}
      <div className="relative space-y-6 pt-20" style={{ paddingLeft: margin, paddingRight: margin }}>
        <div className="flex" style={{ gap: gutter }}>
          <div className={box} style={{ width: span(phone ? 4 : 7), height: 150 }}>
            <p className="font-display text-xl font-extrabold text-ink">Tu negocio, al día</p>
            <p className="mt-2 text-sm text-ink">{phone ? "Una columna en teléfono." : "Texto de 7 columnas, hasta 65 letras por línea."}</p>
          </div>
          {!phone && (
            <div className={box} style={{ width: span(5), height: 150 }}>
              <p className="text-sm font-bold text-ink">Imagen · 5 columnas</p>
              <span className="mt-2 block h-20 rounded-xl bg-paper-soft" />
            </div>
          )}
        </div>
        <div className="flex" style={{ gap: gutter }}>
          {(phone ? ["Sitio", "Cotizaciones"] : ["Sitio", "Cotizaciones", "Agenda"]).map((name) => (
            <div key={name} className={box} style={{ width: phone ? 264 : span(4), height: 100 }}>
              <p className="text-sm font-bold text-ink">{name}</p>
              <p className="text-sm text-slate">{phone ? "Se desliza" : "4 columnas"}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function WorkGrid({ width, pin, right, measures, phone }: { width: number; pin: boolean; right: boolean; measures: boolean; phone: boolean }) {
  const left = showsList(width, pin, right);
  const { side, over, centre } = blockLayout(width, left, right);
  const air = Math.max(centre >= 700 ? 48 : 24, (centre - 896) / 2);
  const block = "flex flex-none flex-col overflow-hidden rounded-3xl bg-paper";
  const centreStart = 64 + 8 + (left ? side + 8 : 0);
  const rightStart = width - 12 - side;
  const tags = measures && !phone;
  const inside = (
    <>
      <Strip on={measures} style={{ left: 0, top: 56, bottom: 0, width: 12 }} />
      <Strip on={measures} style={{ left: 12, top: 56, bottom: 0, width: 8 }} />
    </>
  );
  return (
    <div className="relative flex h-full flex-col">
      <div className="relative h-16 flex-none">
        {tags && (
          <>
            <Tag x={54} at={32} row={0} text="riel 64" />
            <Tag x={68} row={1} text="8" />
            {left && <Tag x={72 + side / 2} row={0} text={`${side}`} />}
            {left && <Tag x={76 + side} row={1} text="8" />}
            <Tag x={centreStart + centre / 2} row={0} text={`centro ${centre}`} />
            <Tag x={centreStart + air / 2 + 40} at={centreStart + air / 2} row={1} text={`aire ${Math.round(air)}`} />
            {right && !over && <Tag x={rightStart - 4} row={1} text="8" />}
            {right && <Tag x={rightStart + side / 2} row={0} text={over ? `${side} encima` : `${side}`} />}
            <Tag x={width - 52} at={width - 6} row={1} text="borde 12" />
          </>
        )}
      </div>
      <div className="relative flex min-h-0 flex-1">
        <div className="w-16 flex-none pt-2" data-measure="rail">
          {["users", "banknote", "chat", "calendar"].map((icon) => (
            <span key={icon} aria-hidden="true" className="mx-auto mb-3 grid h-10 w-10 place-items-center rounded-xl bg-paper text-ink">
              <Icon name={icon} />
            </span>
          ))}
        </div>
        <Gap on={measures} size={8} />
        {left && (
          <>
            <div className={`relative ${block}`} style={{ width: side }} data-measure="left">
              <BlockHead name="Lista" />
              <div className="px-3">
                <People />
              </div>
              {inside}
              {tags && <Measure place="foot">texto a 20</Measure>}
            </div>
            <Gap on={measures} size={8} />
          </>
        )}
        <div className="relative flex min-w-0 flex-1 flex-col justify-between py-3" style={{ paddingLeft: air, paddingRight: air }} data-measure="centre">
          <Strip on={measures} style={{ left: 0, top: 0, bottom: 0, width: air }} />
          <Strip on={measures} style={{ right: 0, top: 0, bottom: 0, width: air }} />
          <div>
            <p className="mb-3 text-base font-bold text-ink">Conversación</p>
            <Bubbles />
          </div>
          <Composer />
        </div>
        {right && (
          <>
            {!over && <Gap on={measures} size={8} />}
            <div className={`${block} ${over ? "absolute bottom-0 right-3 top-0 z-10 shadow-2xl" : "relative"}`} style={{ width: side }} data-measure="right">
              <BlockHead name="Ficha">
                <span className="grid h-11 w-11 place-items-center text-ink">
                  <Glyph kind="close" />
                </span>
              </BlockHead>
              <div className="px-5">
                <Facts />
              </div>
              {inside}
            </div>
          </>
        )}
        <Gap on={measures} size={12} />
      </div>
      <Gap on={measures} size={12} down />
    </div>
  );
}

function Note({ on, children }: { on: boolean; children: string }) {
  return on ? (
    <p className="mb-2 font-mono font-bold text-ink" style={{ fontSize: "var(--measure)" }}>
      {children}
    </p>
  ) : null;
}

function ContentGrid({ phone, measures }: { phone: boolean; measures: boolean }) {
  const columns = phone ? 4 : 6;
  const gap = measures ? "ds-gap" : "";
  const names = [
    ["Sitio", "layout"],
    ["Catálogo", "grid"],
    ["Clientes", "users"],
    ["Ventas", "banknote"],
    ["Agenda", "calendar"],
    ["Caja", "receipt"],
  ].slice(0, columns);
  return (
    <div className="space-y-6 p-4">
      <div>
        <Note on={measures}>{`Accesos: ${columns} columnas · 12 entre ellos`}</Note>
        <div className={`grid gap-3 ${gap}`} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {names.map(([name, icon]) => (
            <span key={name} className="ds-stage block pb-1 text-center text-sm text-ink">
              <span aria-hidden="true" className="mx-auto mb-1 grid h-14 w-14 place-items-center rounded-2xl bg-paper">
                <Icon name={icon} />
              </span>
              {name}
            </span>
          ))}
        </div>
      </div>
      <div>
        <Note on={measures}>Fichas de 240 o más · 12 entre ellas</Note>
        <div className={`grid gap-3 ${gap}`} style={{ gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" }}>
          {[["Cotización 104", "Por enviar"], ["Pedido 88", "En preparación"], ["Visita", "Mañana, 9:00"]].slice(0, phone ? 1 : 3).map(([name, line]) => (
            <div key={name} className="rounded-2xl bg-paper p-4 text-sm text-ink">
              <p className="font-bold">{name}</p>
              <p className="mt-1">{line}</p>
            </div>
          ))}
        </div>
      </div>
      <div>
        <Note on={measures}>Filas 44 y 56 · texto a 16</Note>
        <ul className="relative rounded-2xl bg-paper text-sm text-ink">
          <Strip on={measures} style={{ left: 0, top: 0, bottom: 0, width: 16 }} />
          <Strip on={measures} style={{ right: 0, top: 0, bottom: 0, width: 16 }} />
          <li className="flex h-11 items-center justify-between border-b border-line px-4" data-row="44">
            <span>Galón de pintura blanca</span>
            <span className="tabular-nums">128</span>
          </li>
          <li className="flex h-14 items-center justify-between px-4" data-row="56">
            <span>
              Rodillo de 9 pulgadas<span className="block text-slate">Repisa 2</span>
            </span>
            <span className="tabular-nums">42</span>
          </li>
        </ul>
      </div>
    </div>
  );
}

function ReadingGrid({ phone, measures }: { phone: boolean; measures: boolean }) {
  const space = (size: number) => (
    <div aria-hidden="true" data-gap={size} className={`relative ${measures ? "ds-gap" : ""}`} style={{ height: size }}>
      {measures && <Measure place="end">{size}</Measure>}
    </div>
  );
  const text = "text-base leading-relaxed text-ink";
  return (
    <div className="mx-auto h-full px-4 pt-3" style={{ maxWidth: "68ch" }}>
      <Note on={measures}>{phone ? "Borde 16" : "Una columna de 65 a 75 letras"}</Note>
      <p className={text}>Una sola columna para leer. La línea no es tan larga que el ojo se pierda ni tan corta que salte a cada rato.</p>
      {space(16)}
      <p className={text}>Entre párrafos hay dieciséis píxeles, así se ven juntos y a la vez separados.</p>
      {space(32)}
      <p className="font-display text-xl font-extrabold text-ink">Un título</p>
      {space(12)}
      <p className={text}>El título queda más cerca de su texto que del texto anterior.</p>
    </div>
  );
}

export default function GridsExample() {
  const [grid, setGrid] = useState<Grid>("work");
  const [size, setSize] = useState(1280);
  const [pin, setPin] = useState(true);
  const [right, setRight] = useState(true);
  const [measures, setMeasures] = useState(true);
  const [ref, available] = useWidth();
  const phone = available > 0 && available < 600;
  const left = showsList(size, pin, right);
  const layout = blockLayout(size, left, right);
  const stages = {
    work: { width: size, height: 620 },
    page: phone ? { width: 343, height: 380 } : { width: 1200, height: 380 },
    content: phone ? { width: 343, height: 450 } : { width: 900, height: 440 },
    reading: phone ? { width: 343, height: 470 } : { width: 760, height: 320 },
  };
  const stage = stages[grid];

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
          {`Ventana ${size}: riel 64, ${left ? `izquierda ${layout.side}, ` : ""}centro ${layout.centre}, ${right ? `derecha ${layout.side}${layout.over ? " encima" : ""}` : "sin derecha"}. Borde 12, entre bloques 8, texto del bloque a 20.`}
        </p>
      )}
      <Stage width={stage.width} height={stage.height} available={available}>
        {grid === "page" && <PageGrid phone={phone} measures={measures} />}
        {grid === "work" && <WorkGrid width={size} pin={pin} right={right} measures={measures} phone={phone} />}
        {grid === "content" && <ContentGrid phone={phone} measures={measures} />}
        {grid === "reading" && <ReadingGrid phone={phone} measures={measures} />}
      </Stage>
      {grid === "page" && measures && <p className="text-sm text-ink">{phone ? "Franjas: borde 16 y canal 8, en 4 columnas." : "Franjas: borde 24 y canal 24, en 12 columnas."}</p>}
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
