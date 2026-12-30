"use client";

import { useEffect, useRef, useState } from "react";
import Icon from "@/components/Icon";
import { BlockHead, Glyph, People, iconButton, roundButton } from "./pieces";
import { Measure, Segment, Stage, sideWidth, useWidth } from "./stage";

export default function DocumentsExample() {
  const [ref, available] = useWidth();
  const [size, setSize] = useState(1440);
  const [open, setOpen] = useState(false);
  const [more, setMore] = useState(false);
  const [approved, setApproved] = useState(false);
  const [changing, setChanging] = useState(false);
  const card = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const restore = useRef(false);
  const phone = available > 0 && available < 600;
  const sheet = Math.max(360, sideWidth(size));
  const room = (list: number) => size - 64 - list - sheet - 36;
  const full = sideWidth(size);
  const narrowed = open && room(full) < 600 && room(256) >= 600;
  const beside = !phone && room(256) >= 600;
  const list = narrowed ? 256 : full;
  const state = approved ? "Aprobado" : "Borrador";
  const talk = size - 92 - list - (open && beside ? sheet + 8 : 0);
  const labels = [
    { x: 72 + list / 2, text: `Lista ${list}` },
    { x: 80 + list + talk / 2, text: `Conversación ${talk}` },
    ...(open ? [{ x: size - 12 - sheet / 2, text: `Documento ${sheet}` }] : []),
  ];

  const close = () => {
    restore.current = true;
    setMore(false);
    setOpen(false);
  };
  useEffect(() => {
    if (!restore.current || open) return;
    restore.current = false;
    card.current?.focus();
  }, [open]);

  const view = (
      <div
        className={`ds-stage relative flex gap-2 overflow-hidden p-3 ${phone ? "h-[30rem] rounded-2xl" : "h-full pt-12"}`}
        onKeyDown={(event) => {
          if (event.key !== "Escape" || !open) return;
          event.preventDefault();
          if (more) setMore(false);
          else close();
        }}
      >
        {!phone && (
          <>
            {labels.map((label) => (
              <span key={label.text.split(" ")[0]} className="absolute top-1 h-10 w-0" style={{ left: label.x }}>
                <Measure>{label.text}</Measure>
              </span>
            ))}
            <div className="flex w-[52px] flex-none flex-col items-center gap-3 pt-2">
              {["users", "banknote", "chat", "calendar"].map((icon) => (
                <span key={icon} aria-hidden="true" className="grid h-10 w-10 place-items-center rounded-xl bg-paper text-ink">
                  <Icon name={icon} />
                </span>
              ))}
            </div>
            <section aria-label="Lista fija" className="flex flex-none flex-col overflow-hidden rounded-3xl bg-paper" style={{ width: list }} data-measure="list">
              <BlockHead name="Lista fija">
                <span className="grid h-11 w-11 place-items-center text-ink">
                  <Glyph kind="pin" />
                </span>
              </BlockHead>
              <div className="px-3">
                <People />
              </div>
            </section>
          </>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-2 px-3" data-measure="talk">
          <div className="space-y-2" inert={phone && open}>
            <p className="ds-say ds-say-me ml-auto">Escribe el artículo sobre cómo pintar un muro</p>
            <p className="ds-say ds-say-ai ml-auto">Listo, revísalo antes de publicar.</p>
            <button ref={card} type="button" className="block w-full max-w-xs rounded-2xl bg-paper p-4 text-left text-ink" aria-expanded={open} onClick={() => setOpen(true)}>
              <span className="block text-xs font-bold">{`Artículo · ${state}`}</span>
              <span className="block font-bold">Cómo pintar un muro</span>
              <span className="block text-sm underline">Abrir para leer</span>
            </button>
          </div>
          <div className="mt-auto flex w-full gap-2" inert={phone && open && !changing}>
            <button type="button" className={roundButton} aria-label="Herramientas">
              <Glyph kind="tools" />
            </button>
            <span className="flex h-12 min-w-0 flex-1 items-center rounded-full bg-paper">
              <input ref={field} aria-label="Escribe o pregunta" placeholder={changing ? "¿Qué cambias?" : "Escribe o pregunta"} className="h-12 w-full min-w-0 rounded-full bg-transparent pl-5 text-base text-ink" />
              <button type="button" className={`${roundButton} bg-transparent`} aria-label="Dictar">
                <Glyph kind="mic" />
              </button>
            </span>
            <button type="button" className={roundButton} aria-label="Agregar">
              <Glyph kind="plus" />
            </button>
          </div>
        </div>
        {open && (
          <section
            aria-label="Documento"
            data-document={beside ? "beside" : "over"}
            className={`flex flex-col rounded-3xl bg-paper ${beside ? "flex-none" : phone ? "absolute inset-x-0 top-0 z-10" : "absolute right-3 top-12 z-10 shadow-2xl"}`}
            style={phone ? { bottom: changing ? 72 : 0 } : beside ? { width: sheet } : { width: sheet, bottom: 72 }}
          >
            <div className="flex items-center justify-between gap-2 px-2 pt-2">
              {phone ? (
                <button type="button" autoFocus className="flex min-h-11 items-center gap-2 rounded-xl px-2 text-sm font-bold text-ink" onClick={close}>
                  <Glyph kind="back" />
                  Volver
                </button>
              ) : (
                <p className="px-3 text-xs font-bold text-ink">{`Artículo · ${state}`}</p>
              )}
              <span className="relative flex">
                <button type="button" className={iconButton} aria-label="Más acciones" aria-expanded={more} onClick={() => setMore(!more)}>
                  ⋯
                </button>
                {!phone && (
                  <button type="button" autoFocus className={iconButton} aria-label="Cerrar el documento" onClick={close}>
                    <Glyph kind="close" />
                  </button>
                )}
                {more && (
                  <ul className="absolute right-0 top-full z-10 w-48 rounded-2xl bg-paper p-1 shadow-2xl">
                    {["Editar", "Abrir en su pantalla"].map((item) => (
                      <li key={item}>
                        <button type="button" className="flex min-h-11 w-full items-center rounded-xl px-3 text-sm text-ink hover:bg-action/10" onClick={() => setMore(false)}>
                          {item}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </span>
            </div>
            <article className="min-h-0 flex-1 overflow-y-auto px-5 py-2 text-base leading-relaxed text-ink" tabIndex={0} aria-label="Texto del artículo">
              <p className="font-display text-xl font-extrabold">Cómo pintar un muro</p>
              <p className="mt-3">Limpia el muro y tapa los huecos con masilla. Espera a que seque antes de lijar.</p>
              <p className="mt-4">Aplica la primera mano en tiras verticales, sin dejar secar los bordes. La segunda va cuando la primera ya no se pega.</p>
            </article>
            <div className="flex flex-wrap items-center gap-2 p-3" role="status">
              {approved ? (
                <>
                  <span className="px-2 text-sm font-bold text-ink">Aprobado</span>
                  <button type="button" className="min-h-11 rounded-xl px-4 text-sm font-bold text-ink underline" onClick={() => setApproved(false)}>
                    Deshacer
                  </button>
                </>
              ) : (
                <>
                  <button type="button" className="min-h-11 rounded-xl bg-action px-5 text-sm font-bold text-on-action" onClick={() => { setApproved(true); setChanging(false); }}>
                    Aprobar
                  </button>
                  <button
                    type="button"
                    className="min-h-11 rounded-xl border border-line px-4 text-sm font-bold text-ink"
                    onClick={() => {
                      setChanging(true);
                      window.setTimeout(() => field.current?.focus(), 0);
                    }}
                  >
                    Pedir cambios
                  </button>
                </>
              )}
            </div>
          </section>
        )}
      </div>
  );

  return (
    <div ref={ref} className="space-y-3">
      {phone ? (
        view
      ) : (
        <>
          <Segment label="Ancho de la ventana" value={size} onChange={setSize} options={[1280, 1440].map((value) => ({ value, label: String(value) }))} />
          <p className="text-sm text-ink" aria-live="polite">
            {`Ventana ${size}, lista fija: documento ${sheet}, ${beside ? "al lado" : "encima de la conversación; el pin no se apaga"}.`}
          </p>
          <Stage width={size} height={620} available={available}>
            {view}
          </Stage>
        </>
      )}
    </div>
  );
}
