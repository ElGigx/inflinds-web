"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { clock } from "@/lib/client/assistant";
import type { Found } from "@/lib/client/panel";
import { FoundList } from "./Composer";
import { Icon } from "./parts";
import type { Talk } from "./useAssistant";

export default function MerezDock({ talk, value, found, plus, onSearch, onOpen, onChange }: { talk: Talk; plus: ReactNode; onSearch: () => void; value: string; found: Found[]; onOpen: (target: Found["target"]) => void; onChange: (value: string) => void }) {
  const [sending, setSending] = useState(false);
  const name = talk.assistant?.name ?? "Merez";
  const text = value.trim();
  const [focused, setFocused] = useState(false);
  const open = focused || talk.recording;
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!focused) return;
    const outside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setFocused(false);
    };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [focused]);

  const say = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!text || talk.busy) return;
    setSending(true);
    onChange("");
    if (!(await talk.send(text))) onChange(text);
    setSending(false);
  };

  return (
    <div
      ref={root}
      className={open ? "composer open" : "composer"}
      onFocus={() => setFocused(true)}
      onBlur={(event) => {
        const next = event.relatedTarget as Node | null;
        if (next && !event.currentTarget.contains(next)) setFocused(false);
      }}
    >
      {text && open ? <FoundList found={found} empty={false} onOpen={onOpen} /> : null}
      {talk.error ? (
        <p className="error" role="alert">
          {talk.error}
        </p>
      ) : null}
      {talk.unsent ? (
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
      {open && talk.assistant?.change ? (
        <p className="mute small" data-cost="talk">
          Cada consulta o cambio que {name} prepara o confirma gasta {talk.assistant.change} créditos.
        </p>
      ) : null}
      {talk.assistant?.voice && talk.assistant.dictation ? (
        <p className="mute small" data-cost="dictation">
          Dictar gasta {talk.assistant.dictation} {talk.assistant.dictation === 1 ? "crédito" : "créditos"} por minuto.
        </p>
      ) : null}
      {talk.recording ? (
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
        <form className={open ? "write stacked" : "write"} onSubmit={(event) => void say(event)}>
          <textarea
            id="msg"
            rows={1}
            maxLength={4000}
            aria-label={`Habla con ${name}`}
            placeholder={`Pedirle a ${name}`}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
              event.preventDefault();
              void say();
            }}
          />
          <div className="write-row">
            {open ? plus : null}
            {open ? (
              <fieldset className="mode">
                <legend className="sr">Qué hace este campo</legend>
                <label>
                  <input type="radio" name="dock-mode" value="ask" checked onChange={() => {}} />
                  <span>{name}</span>
                </label>
                <label>
                  <input type="radio" name="dock-mode" value="search" checked={false} onChange={onSearch} />
                  <span>Buscar</span>
                </label>
              </fieldset>
            ) : null}
            <span className="space" />
            {talk.assistant?.voice && !sending && !(open && text) ? (
              <button type="button" className="icon-btn" aria-label="Grabar nota de voz" disabled={talk.busy} onClick={talk.record}>
                <Icon name="mic" />
              </button>
            ) : null}
            {open ? (
              <button type="submit" className="send go" aria-label="Enviar" disabled={!text || talk.busy}>
                <Icon name="send" />
              </button>
            ) : null}
          </div>
        </form>
      )}
    </div>
  );
}
