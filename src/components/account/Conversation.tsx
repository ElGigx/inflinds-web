"use client";

import { useEffect, useRef } from "react";
import { clock } from "@/lib/client/assistant";
import { Icon } from "./parts";
import type { Talk } from "./useAssistant";

export default function Conversation({ talk }: { talk: Talk }) {
  const end = useRef<HTMLLIElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [talk.said.length, talk.busy]);

  if (talk.said.length === 0 && !talk.busy) return null;

  return (
    <ul className="talk" aria-live="polite" aria-label={`Conversación con ${talk.assistant?.name ?? "Merez"}`}>
      {talk.said.map((entry) => (
        <li key={entry.key} className={entry.mine ? "bubble mine" : "bubble"}>
          {entry.seconds !== null ? (
            <span className="spoken">
              <Icon name="mic" />
              <span className="sr">Nota de voz</span>
              {clock(entry.seconds)}
            </span>
          ) : null}
          <div>{entry.text}</div>
          {entry.turn?.documents.map((document) => (
            <button type="button" className="card-doc" key={document.id} onClick={() => talk.open(document.id)}>
              <Icon name="file" />
              <b>{document.title}</b>
              <span>Ver documento</span>
            </button>
          ))}
          {entry.turn?.proposals.map((proposal) => (
            <div className="proposal" key={proposal.id} role="group" aria-label={proposal.title}>
              <b>{proposal.title}</b>
              {proposal.summary ? <p>{proposal.summary}</p> : null}
              {proposal.status === "pending" ? (
                <div className="acts">
                  <button type="button" className="link" disabled={talk.busy} onClick={() => talk.decide(proposal, false)}>
                    Cancelar
                  </button>
                  <button type="button" className="act" disabled={talk.busy} onClick={() => talk.decide(proposal, true)}>
                    Confirmar
                  </button>
                </div>
              ) : (
                <p className="strong">{proposal.status === "applied" ? "Hecho." : "No se hizo."}</p>
              )}
            </div>
          ))}
        </li>
      ))}
      <li ref={end} className="mute small" role="status">
        {talk.busy ? "Un momento…" : ""}
      </li>
    </ul>
  );
}
