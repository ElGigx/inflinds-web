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
  askLabel: string | null;
  create?: { label: string; run: () => void } | null;
  provider: string;
  talk: Talk;
  onChange: (value: string) => void;
  onOpen: (target: Found["target"]) => void;
  onAsk: (text: string) => void;
  onChat: (text: string) => void;
}

export default function Composer({ value, found, askLabel, create = null, provider, talk, onChange, onOpen, onAsk, onChat }: Props) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const restore = useRef(false);
  const text = value.trim();
  const talking = talk.mode === "talk" && talk.assistant !== null;
  const asks = Boolean(askLabel) && !create;
  const title = talking ? `Habla con ${talk.assistant?.name}` : asks ? "Buscar o pedir algo" : "Buscar";
  const topup = talk.mode === "empty" ? talk.assistant : null;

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
        <div className="seek">
          <button ref={trigger} id="find-open" type="button" className="find" aria-expanded={false} onClick={() => setOpen(true)}>
            <Icon name={talking ? "chat" : "search"} />
            {text ? (
              <span className="clip draft">{text}</span>
            ) : talking ? (
              <span className="clip">{title}</span>
            ) : asks ? (
              <span className="clip">
                <span className="wide">{title}</span>
                <span className="narrow">Buscar o pedir</span>
              </span>
            ) : (
              <span className="clip">{title}</span>
            )}
          </button>
          {create ? (
            <button type="button" className="ask-new" onClick={create.run}>
              <Icon name="plus" />
              {create.label}
            </button>
          ) : askLabel ? (
            <button type="button" className="ask-new" onClick={ask}>
              <Icon name="plus" />
              {askLabel}
            </button>
          ) : null}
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
        {text && !(talking && talk.said.length > 0) && (found.length > 0 || (!talking && !value.includes("\n"))) ? (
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
        {topup ? (
          <p className="topup">
            <span>Sin saldo para hablar con {topup.name}. Puedes buscar y pedir como siempre.</span>
            {topup.topup ? (
              <a className="link" href={topup.topup}>
                Recargar
              </a>
            ) : (
              <button
                type="button"
                className="link"
                onClick={() => {
                  close(false);
                  onChat("Quiero recargar mi saldo.");
                }}
              >
                Recargar
              </button>
            )}
          </p>
        ) : null}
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
          {askLabel ? (
            <>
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
              {talking || create ? (
                <button type="button" className="link" onClick={ask}>
                  {askLabel}
                </button>
              ) : null}
            </>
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
              aria-describedby={asks && !talking ? "find-to" : undefined}
              placeholder={talking ? title : asks ? "Escribe tu pedido" : "Escribe lo que buscas"}
              value={value}
              onChange={(event) => onChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
                if (talking) {
                  event.preventDefault();
                  return void say();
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
            ) : create ? (
              <button
                type="button"
                className="ask-new"
                onClick={() => {
                  close(false);
                  create.run();
                }}
              >
                <Icon name="plus" />
                {create.label}
              </button>
            ) : askLabel ? (
              <button type="button" className="ask-new" onClick={ask}>
                <Icon name="plus" />
                {askLabel}
              </button>
            ) : null}
          </div>
        )}
        {asks && !talking ? (
          <p id="find-to" className="to mute small">
            Lo que pidas le llega a {provider}.
          </p>
        ) : null}
      </div>
    </search>
  );
}
