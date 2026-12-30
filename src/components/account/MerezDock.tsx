"use client";

import { useState, type FormEvent } from "react";
import { clock } from "@/lib/client/assistant";
import type { Found } from "@/lib/client/panel";
import { FoundList } from "./Composer";
import { Icon } from "./parts";
import type { Talk } from "./useAssistant";

export default function MerezDock({ talk, value, found, onOpen, onChange }: { talk: Talk; value: string; found: Found[]; onOpen: (target: Found["target"]) => void; onChange: (value: string) => void }) {
  const [sending, setSending] = useState(false);
  const name = talk.assistant?.name ?? "Merez";
  const text = value.trim();

  const say = async (event?: FormEvent) => {
    event?.preventDefault();
    if (!text || talk.busy) return;
    setSending(true);
    onChange("");
    if (!(await talk.send(text))) onChange(text);
    setSending(false);
  };

  return (
    <div className="composer">
      {text ? <FoundList found={found} empty={false} onOpen={onOpen} /> : null}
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
        <form className="write" onSubmit={(event) => void say(event)}>
          <textarea
            id="msg"
            rows={1}
            maxLength={4000}
            aria-label={`Habla con ${name}`}
            placeholder={`Habla con ${name}`}
            value={value}
            onChange={(event) => onChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing || event.keyCode === 229) return;
              event.preventDefault();
              void say();
            }}
          />
          {text || sending || !talk.assistant?.voice ? (
            <button type="submit" className="send go" aria-label="Enviar" disabled={!text || talk.busy}>
              <Icon name="send" />
            </button>
          ) : (
            <button type="button" className="send go" aria-label="Grabar nota de voz" disabled={talk.busy} onClick={talk.record}>
              <Icon name="mic" />
            </button>
          )}
        </form>
      )}
    </div>
  );
}
