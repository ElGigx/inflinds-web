"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import { Glyph, iconButton, roundButton } from "./pieces";
import { Segment, Toggle } from "./stage";

type Menu = "tools" | "plus" | null;

const ITEMS = {
  tools: ["Buscar en esta lista", "Cambiar precios", "Exportar"],
  plus: ["Crear", "Adjuntar", "Herramientas"],
};

export default function ComposerExample() {
  const [open, setOpen] = useState(false);
  const [empty, setEmpty] = useState(false);
  const [note, setNote] = useState(false);
  const [text, setText] = useState("");
  const [menu, setMenu] = useState<Menu>(null);
  const [mode, setMode] = useState<"search" | "ask">("ask");
  const [status, setStatus] = useState("");
  const field = useRef<HTMLButtonElement>(null);
  const restore = useRef(false);
  const current = empty ? "search" : mode;

  const expand = (first = "") => {
    setText((value) => value + first);
    setMenu(null);
    setStatus("");
    setOpen(true);
  };
  const collapse = () => {
    restore.current = true;
    setMenu(null);
    setOpen(false);
  };
  const send = () => {
    if (!text.trim()) return;
    setStatus(note ? "Nota guardada: no sale al cliente" : current === "search" ? `Buscando «${text.trim()}»` : `Enviado: «${text.trim()}»`);
    setText("");
  };
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.preventDefault();
    if (menu) setMenu(null);
    else if (open) collapse();
  };

  const list = (kind: "tools" | "plus") =>
    menu === kind && (
      <ul className={`absolute bottom-full z-10 mb-2 w-56 rounded-2xl bg-paper p-1 shadow-2xl ${kind === "tools" ? "left-0" : open ? "left-0" : "right-0"}`} data-menu={kind}>
        {ITEMS[kind].map((item) => (
          <li key={item}>
            <button type="button" className="flex min-h-11 w-full items-center rounded-xl px-3 text-sm text-ink hover:bg-action/10" onClick={() => { setStatus(`${item}: aquí se abre`); setMenu(null); }}>
              {item}
            </button>
          </li>
        ))}
      </ul>
    );

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-x-5">
        <Toggle label="Sin saldo" on={empty} onChange={setEmpty} />
        <Toggle label="Nota interna" on={note} onChange={(on) => { setNote(on); setText(""); setMenu(null); setStatus(""); setOpen(on); }} />
      </div>
      <div className="ds-stage flex h-80 flex-col justify-end rounded-2xl p-3" onKeyDown={onKeyDown}>
        <p aria-live="polite" className="mb-auto text-center text-sm font-bold text-ink">
          {status || (open ? "Abierto" : "Contraído: así descansa en todas las pantallas")}
        </p>
        {open ? (
          <div className={`rounded-3xl p-2 ${note ? "ds-say-note border-2" : "bg-paper"}`} data-composer="open" data-note={note || undefined}>
            {note && <p className="px-3 pt-1 text-xs font-bold text-ink">Nota · solo tu equipo</p>}
            <textarea
              autoFocus
              rows={2}
              value={text}
              aria-label={note ? "Nota para tu equipo" : current === "search" ? "Buscar" : "Escribe o pregunta"}
              placeholder={note ? "Escribe la nota" : current === "search" ? "Buscar" : "Escribe o pregunta"}
              className="block w-full resize-none rounded-2xl bg-transparent px-3 py-2 text-base text-ink"
              onFocus={(event) => event.target.setSelectionRange(event.target.value.length, event.target.value.length)}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  send();
                }
              }}
            />
            {empty && (
              <p className="flex flex-wrap items-center gap-2 px-3 text-sm text-ink">
                Sin saldo solo busca.
                <button type="button" className="min-h-11 rounded-xl bg-action px-4 font-bold text-on-action" onClick={() => setStatus("Recargar: aquí se abre el pago")}>
                  Recargar
                </button>
              </p>
            )}
            <div className="flex items-center gap-1">
              <span className="relative">
                <button type="button" className={iconButton} aria-label="Agregar" aria-expanded={menu === "plus"} onClick={() => setMenu(menu === "plus" ? null : "plus")}>
                  <Glyph kind="plus" />
                </button>
                {list("plus")}
              </span>
              {!empty && !note && (
                <Segment<"search" | "ask">
                  label="Modo"
                  value={mode}
                  onChange={setMode}
                  options={[
                    { value: "search", label: "Buscar" },
                    { value: "ask", label: "Asistente" },
                  ]}
                />
              )}
              <span className="ml-auto flex gap-1">
                <button type="button" className={iconButton} aria-label="Cerrar el compositor" onClick={collapse}>
                  <Glyph kind="close" />
                </button>
                {text.trim() ? (
                  <button type="button" className="grid h-11 w-11 place-items-center rounded-full bg-action text-on-action" aria-label={current === "search" ? "Buscar" : "Enviar"} onClick={send}>
                    <Glyph kind="send" />
                  </button>
                ) : (
                  !empty && (
                    <button type="button" className="grid h-11 w-11 place-items-center rounded-full bg-action text-on-action" aria-label="Dictar" onClick={() => setStatus("Dictar: aquí empieza la grabación")}>
                      <Glyph kind="mic" />
                    </button>
                  )
                )}
              </span>
            </div>
          </div>
        ) : (
          <div className="mx-auto flex w-full gap-2" style={{ maxWidth: 672 }} data-composer="rest">
            <span className="relative">
              <button type="button" className={roundButton} aria-label="Herramientas" aria-expanded={menu === "tools"} onClick={() => setMenu(menu === "tools" ? null : "tools")}>
                <Glyph kind="tools" />
              </button>
              {list("tools")}
            </span>
            <span className="flex h-12 min-w-0 flex-1 items-center rounded-full bg-paper">
            <button
              data-field=""
              ref={(node) => {
                field.current = node;
                if (node && restore.current) {
                  restore.current = false;
                  node.focus();
                }
              }}
              type="button"
              className="flex h-12 min-w-0 flex-1 items-center truncate rounded-full pl-5 text-left text-sm text-ink"
              onClick={() => expand()}
              onKeyDown={(event) => {
                if (event.key.length === 1 && event.key !== " " && !event.ctrlKey && !event.metaKey && !event.altKey) {
                  event.preventDefault();
                  expand(event.key);
                }
              }}
            >
              <span className="truncate">{text || (empty ? "Buscar" : "Escribe o pregunta")}</span>
            </button>
              {!empty && (
                <button type="button" className={`${roundButton} bg-transparent`} aria-label="Dictar" onClick={() => setStatus("Dictar: aquí empieza la grabación")}>
                  <Glyph kind="mic" />
                </button>
              )}
            </span>
            <span className="relative">
              <button type="button" className={roundButton} aria-label="Agregar" aria-expanded={menu === "plus"} onClick={() => setMenu(menu === "plus" ? null : "plus")}>
                <Glyph kind="plus" />
              </button>
              {list("plus")}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
