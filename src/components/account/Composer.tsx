"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { clock, dictationNote } from "@/lib/client/assistant";
import type { Found } from "@/lib/client/panel";
import Conversation from "./Conversation";
import { useFrame } from "./work-shared";
import { Icon, More } from "./parts";
import type { Talk } from "./useAssistant";
import { useSheet } from "./useSheet";
import { underDocument } from "@/lib/client/documents";

interface Props {
  noticed?: boolean;
  value: string;
  found: Found[];
  canAsk: boolean;
  filtering: string;
  mode: "ask" | "search";
  summoned: boolean;
  plus: ReactNode;
  provider: string;
  talk: Talk;
  onChange: (value: string) => void;
  onOpen: (target: Found["target"]) => void;
  onAsk: (text: string) => void;
  onChat: (text: string) => void;
  onRecharge: () => void;
  onMode: (mode: "ask" | "search") => void;
  onClosed?: () => void;
}

export function FoundList({ found, empty, onOpen }: { found: Found[]; empty: boolean; onOpen: (target: Found["target"]) => void }) {
  if (found.length === 0 && !empty) return null;
  return (
    <ul className="found" aria-label="Resultados">
      {found.map((row) => (
        <li key={row.key}>
          <button type="button" onClick={() => onOpen(row.target)}>
            <b>{row.title}</b>
            <span className="mute small">{row.where}</span>
          </button>
        </li>
      ))}
      {found.length === 0 ? <li className="mute small none">Sin resultados.</li> : null}
    </ul>
  );
}

export function NoBalance({ talk, noticed, onRecharge }: { talk: Talk; noticed?: boolean; onRecharge: () => void }) {
  const assistant = talk.mode === "empty" ? talk.assistant : null;
  if (!assistant) return null;
  return (
    <p className="topup strip">
      <span>Sin saldo para {assistant.name}: solo buscar</span>
      {noticed ? null : assistant.recharge ? (
        <button type="button" className="link" onClick={onRecharge}>
          Recargar
        </button>
      ) : (
        <span className="small">Pídele la recarga al dueño</span>
      )}
    </p>
  );
}

export default function Composer({ value, found, canAsk, filtering, mode, summoned, plus, provider, talk, onChange, onOpen, onAsk, onChat, onRecharge, onMode, onClosed, noticed }: Props) {
  const [open, setOpen] = useState(summoned);
  const searching = mode === "search";
  const dictate = useRef(false);
  const root = useRef<HTMLElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const restore = useRef(false);
  const text = value.trim();
  const talking = talk.mode === "talk" && talk.assistant !== null && !searching;
  const narrowing = Boolean(filtering) && !talking;
  const asks = canAsk && !narrowing;
  const empty = talk.mode === "empty" && talk.assistant !== null;
  const title = talking ? `Pedirle a ${talk.assistant?.name}` : narrowing ? filtering : asks && !empty ? "Buscar o pedir algo" : "Buscar";

  const close = (back: boolean) => {
    restore.current = back;
    setOpen(false);
    onClosed?.();
  };

  useEffect(() => {
    if (open) {
      const node = field.current;
      node?.focus();
      node?.setSelectionRange(node.value.length, node.value.length);
    } else if (restore.current) {
      restore.current = false;
      trigger.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      if (talking && root.current?.closest(".cp[data-desk]")) return;
      if (!underDocument() && !root.current?.contains(event.target as Node)) setOpen(false);
    };
    const back = () => {
      if (!underDocument()) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    window.addEventListener("popstate", back);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("popstate", back);
    };
  }, [open, talking]);

  useSheet(root, open);

  const frame = useFrame();
  const { setTalking } = frame;
  useEffect(() => {
    setTalking(open && talking);
    return () => setTalking(false);
  }, [open, talking, setTalking]);

  const silence = useRef(talk.cancel);
  useEffect(() => {
    silence.current = talk.cancel;
  });
  useEffect(() => {
    if (!open) silence.current();
    return () => silence.current();
  }, [open]);

  useEffect(() => {
    if (!open || !dictate.current) return;
    dictate.current = false;
    talk.record();
  });

  const typed = useRef(value);
  useEffect(() => {
    typed.current = value;
  });

  const say = async () => {
    if (!text || talk.busy) return;
    const sent = text;
    typed.current = "";
    onChange("");
    if (!(await talk.send(sent)) && !typed.current) onChange(sent);
  };

  const dismiss = (back: boolean) => {
    talk.cancel();
    close(back);
  };

  const ask = () => {
    close(false);
    onAsk(text);
  };

  const voiced = talking && Boolean(talk.assistant?.voice);

  if (!open) {
    return (
      <search className="finder">
        <NoBalance talk={talk} noticed={noticed} onRecharge={onRecharge} />
        <div className="seek">
          <button ref={trigger} id="find-open" type="button" className="find" aria-expanded={false} onClick={() => setOpen(true)}>
            <Icon name={talking ? "chat" : "search"} />
            {text ? (
              <span className="clip draft">{text}</span>
            ) : talking ? (
              <span className="clip">{title}</span>
            ) : (
              <span className="clip">{filtering && narrowing ? title : "Buscar"}</span>
            )}
          </button>
          {voiced ? (
            <button
              type="button"
              className="icon-btn dictate"
              aria-label="Grabar nota de voz"
              disabled={talk.busy}
              onClick={() => {
                dictate.current = true;
                setOpen(true);
              }}
            >
              <Icon name="mic" />
            </button>
          ) : null}
        </div>
      </search>
    );
  }

  return (
    <search
      ref={root}
      className={talking ? "finder open talking" : "finder open"}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || (event.target as HTMLElement).closest("dialog")) return;
        event.preventDefault();
        if (talk.recording) return talk.cancel();
        close(true);
      }}
    >
      <div className="veil" aria-hidden="true" onClick={() => dismiss(true)} />
      <div className="sheet">
        <div className="sheet-head">
          <label htmlFor="find">{title}</label>
          {text || (canAsk && !searching) ? (
            <More label="Más de este mensaje">
              {(done) => (
                <ul className="choose">
                  {text ? (
                    <li>
                      <button
                        type="button"
                        onClick={() => {
                          done();
                          onChange("");
                          window.requestAnimationFrame(() => field.current?.focus());
                        }}
                      >
                        Borrar
                      </button>
                    </li>
                  ) : null}
                  {canAsk && !searching ? (
                    <li>
                      <button
                        type="button"
                        onClick={() => {
                          done();
                          close(false);
                          onChat(text);
                        }}
                      >
                        Ir al chat
                      </button>
                    </li>
                  ) : null}
                  {canAsk && talking && text ? (
                    <li>
                      <button
                        type="button"
                        onClick={() => {
                          done();
                          ask();
                        }}
                      >
                        Pedirlo a {provider}
                      </button>
                    </li>
                  ) : null}
                </ul>
              )}
            </More>
          ) : null}
          <button type="button" className="icon-btn" aria-label="Cerrar" onClick={() => dismiss(true)}>
            <Icon name="close" />
          </button>
        </div>
        {talking ? <Conversation talk={talk} /> : null}
        {talk.error && talking ? (
          <p className="error" role="alert">
            {talk.error}
          </p>
        ) : null}
        {talk.unsent && talk.mode === "talk" ? (
          <p className="topup">
            <span>Tu nota de voz no se envió.</span>
            <button type="button" className="link" disabled={talk.busy} onClick={talk.discard}>
              Descartar
            </button>
            <button type="button" className="link" disabled={talk.busy} onClick={talk.retry}>
              Reintentar
            </button>
          </p>
        ) : null}
        <NoBalance
          talk={talk}
          noticed={noticed}
          onRecharge={() => {
            close(false);
            onRecharge();
          }}
        />
        {text ? (
          <FoundList
            found={found}
            empty={!talking && !value.includes("\n")}
            onOpen={(target) => {
              close(false);
              onOpen(target);
            }}
          />
        ) : null}
        {voiced && talk.assistant?.dictation ? (
          <p className="mute small" data-cost="dictation">
            {dictationNote(talk.assistant.dictation)}
          </p>
        ) : null}
        {talk.recording && talking ? (
          <div className="write recording">
            <button type="button" className="icon-btn" aria-label="Cancelar audio" onClick={talk.cancel}>
              <Icon name="close" />
            </button>
            <span className="grow" role="status">
              Grabando · {clock(talk.seconds)}
            </span>
            <button type="button" className="send go" aria-label="Detener y enviar" onClick={talk.stop}>
              <Icon name="stop" />
            </button>
          </div>
        ) : (
          <div className="write stacked">
            <textarea
              ref={field}
              id="find"
              rows={2}
              maxLength={4000}
              autoComplete="off"
              aria-label={talking ? title : undefined}
              placeholder={talking ? title : asks && !empty && !searching ? "Busca o escribe tu pedido" : "Escribe lo que buscas"}
              value={value}
              onChange={(event) => onChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
                if (talking) {
                  event.preventDefault();
                  return void say();
                }
                if (narrowing) {
                  event.preventDefault();
                  return close(true);
                }
                if (searching) return event.preventDefault();
                if (!text || found.length > 0 || !asks || value.includes("\n")) return;
                event.preventDefault();
                ask();
              }}
            />
            <div className="write-row">
              {plus}
              {talk.assistant && talk.mode === "talk" ? (
                <fieldset className="mode">
                  <legend className="sr">Qué hace este campo</legend>
                  {(
                    [
                      ["ask", talk.assistant.name],
                      ["search", "Buscar"],
                    ] as const
                  ).map(([key, label]) => (
                    <label key={key}>
                      <input type="radio" name="compose-mode" value={key} checked={mode === key} onChange={() => onMode(key)} />
                      <span>{label}</span>
                    </label>
                  ))}
                </fieldset>
              ) : (
                <span className="mode still">Buscar</span>
              )}
              <span className="space" />
              {voiced && !text ? (
                <button type="button" className="icon-btn" aria-label="Grabar nota de voz" disabled={talk.busy} onClick={talk.record}>
                  <Icon name="mic" />
                </button>
              ) : null}
              {talking ? (
                <button type="button" className="send go" aria-label="Enviar" disabled={!text || talk.busy} onClick={() => void say()}>
                  <Icon name="send" />
                </button>
              ) : null}
            </div>
          </div>
        )}
        {asks && !talking && !searching && text ? (
          <button type="button" className="soft ask-provider" onClick={ask}>
            Pedirlo a {provider}
          </button>
        ) : null}
      </div>
    </search>
  );
}
