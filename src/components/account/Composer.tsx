"use client";

import { useEffect, useRef, useState } from "react";
import { clock } from "@/lib/client/assistant";
import type { Found } from "@/lib/client/panel";
import Conversation from "./Conversation";
import { Icon } from "./parts";
import type { Talk } from "./useAssistant";
import { useSheet } from "./useSheet";

interface Props {
  value: string;
  found: Found[];
  canAsk: boolean;
  filtering: string;
  provider: string;
  talk: Talk;
  onChange: (value: string) => void;
  onOpen: (target: Found["target"]) => void;
  onAsk: (text: string) => void;
  onChat: (text: string) => void;
  onRecharge: () => void;
}

export function NoBalance({ talk, onRecharge }: { talk: Talk; onRecharge: () => void }) {
  const assistant = talk.mode === "empty" ? talk.assistant : null;
  if (!assistant) return null;
  return (
    <p className="topup strip">
      <span>Sin saldo para {assistant.name}</span>
      {assistant.recharge ? (
        <button type="button" className="link" onClick={onRecharge}>
          Recargar
        </button>
      ) : (
        <span className="small">Pídele la recarga al dueño</span>
      )}
    </p>
  );
}

export default function Composer({ value, found, canAsk, filtering, provider, talk, onChange, onOpen, onAsk, onChat, onRecharge }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const restore = useRef(false);
  const text = value.trim();
  const talking = talk.mode === "talk" && talk.assistant !== null;
  const asks = canAsk && !filtering;
  const empty = talk.mode === "empty" && talk.assistant !== null;
  const title = talking ? `Pedirle algo a ${talk.assistant?.name}` : filtering ? filtering : asks && !empty ? "Buscar o pedir algo" : "Buscar";

  const close = (back: boolean) => {
    restore.current = back;
    setOpen(false);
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
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const back = () => setOpen(false);
    document.addEventListener("pointerdown", outside);
    window.addEventListener("popstate", back);
    return () => {
      document.removeEventListener("pointerdown", outside);
      window.removeEventListener("popstate", back);
    };
  }, [open]);

  useSheet(root, open);

  const silence = useRef(talk.cancel);
  useEffect(() => {
    silence.current = talk.cancel;
  });
  useEffect(() => {
    if (!open) silence.current();
    return () => silence.current();
  }, [open]);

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

  if (!open) {
    return (
      <search className="finder">
        <NoBalance talk={talk} onRecharge={onRecharge} />
        <div className="seek">
          <button ref={trigger} id="find-open" type="button" className="find" aria-expanded={false} onClick={() => setOpen(true)}>
            <Icon name={talking ? "chat" : "search"} />
            {text ? (
              <span className="clip draft">{text}</span>
            ) : talking ? (
              <span className="clip">{title}</span>
            ) : asks && !empty ? (
              <span className="clip">
                <span className="wide">{title}</span>
                <span className="narrow">Buscar o pedir</span>
              </span>
            ) : (
              <span className="clip">{title}</span>
            )}
          </button>
        </div>
      </search>
    );
  }

  return (
    <search
      ref={root}
      className="finder open"
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.preventDefault();
        if (talk.recording) return talk.cancel();
        close(true);
      }}
    >
      <div className="veil" aria-hidden="true" onClick={() => dismiss(true)} />
      <div className="sheet">
        <div className="sheet-head">
          <label htmlFor="find">{title}</label>
          <button type="button" className="icon-btn" aria-label="Cerrar" onClick={() => dismiss(true)}>
            <Icon name="close" />
          </button>
        </div>
        {text && !(talking && talk.said.length > 0) && !filtering && (found.length > 0 || (!talking && !value.includes("\n"))) ? (
          <ul className="found" aria-label="Resultados">
            {found.map((row) => (
              <li key={row.key}>
                <button
                  type="button"
                  onClick={() => {
                    close(false);
                    onOpen(row.target);
                  }}
                >
                  <b>{row.title}</b>
                  <span className="mute small">{row.where}</span>
                </button>
              </li>
            ))}
            {found.length === 0 ? <li className="mute small none">Sin resultados.</li> : null}
          </ul>
        ) : null}
        {talk.mode !== "off" ? <Conversation talk={talk} /> : null}
        {talk.error && talk.mode !== "off" ? (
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
          onRecharge={() => {
            close(false);
            onRecharge();
          }}
        />
        <div className="opts">
          {text ? (
            <button
              type="button"
              className="link"
              onClick={() => {
                onChange("");
                field.current?.focus();
              }}
            >
              Borrar
            </button>
          ) : null}
          {canAsk ? (
            <button
              type="button"
              className="link"
              onClick={() => {
                close(false);
                onChat(text);
              }}
            >
              Ir al chat
            </button>
          ) : null}
          {canAsk && talking && text ? (
            <button type="button" className="link" onClick={ask}>
              Pedirlo a {provider}
            </button>
          ) : null}
        </div>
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
          <div className="write">
            <textarea
              ref={field}
              id="find"
              rows={2}
              maxLength={4000}
              autoComplete="off"
              aria-label={talking ? title : undefined}
              placeholder={talking ? title : asks && !empty ? "Busca o escribe tu pedido" : "Escribe lo que buscas"}
              value={value}
              onChange={(event) => onChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
                if (talking) {
                  event.preventDefault();
                  return void say();
                }
                if (filtering) {
                  event.preventDefault();
                  return close(true);
                }
                if (!text || found.length > 0 || !asks || value.includes("\n")) return;
                event.preventDefault();
                ask();
              }}
            />
            {talking ? (
              text || !talk.assistant?.voice ? (
                <button type="button" className="send go" aria-label="Enviar" disabled={!text || talk.busy} onClick={() => void say()}>
                  <Icon name="send" />
                </button>
              ) : (
                <button type="button" className="send go" aria-label="Grabar nota de voz" disabled={talk.busy} onClick={talk.record}>
                  <Icon name="mic" />
                </button>
              )
            ) : null}
          </div>
        )}
        {asks && !talking && text ? (
          <button type="button" className="soft ask-provider" onClick={ask}>
            Pedirlo a {provider}
          </button>
        ) : null}
      </div>
    </search>
  );
}
