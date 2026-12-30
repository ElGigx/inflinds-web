"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { clock } from "@/lib/client/assistant";
import Bubble from "./Bubble";
import { Icon } from "./parts";
import type { Talk } from "./useAssistant";

function Said({ entry, name, children }: { entry: Talk["said"][number]; name: string; children: ReactNode }) {
  if (entry.mine)
    return (
      <Bubble id={-entry.key} className="bubble mine" note="Tú">
        {children}
      </Bubble>
    );
  return (
    <li className="bubble">
      {children}
      <span>{name}</span>
    </li>
  );
}

export default function Conversation({ talk }: { talk: Talk }) {
  const end = useRef<HTMLLIElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [talk.said.length, talk.busy]);

  if (talk.said.length === 0 && !talk.busy) return null;

  const several = talk.said.flatMap((entry) => entry.turn?.proposals ?? []).filter((proposal) => proposal.status === "pending").length > 1;

  return (
    <ul className="talk" aria-live="polite" aria-label={`Conversación con ${talk.assistant?.name ?? "Merez"}`}>
      {talk.said.map((entry) => (
        <Said key={entry.key} entry={entry} name={talk.assistant?.name ?? "Merez"}>
          {entry.seconds !== null ? (
            <span className="spoken">
              <Icon name="mic" />
              <span className="sr">Nota de voz</span>
              {clock(entry.seconds)}
            </span>
          ) : null}
          {entry.text ? <div>{entry.text}</div> : null}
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
                    Descartar
                  </button>
                  <button type="button" className={several ? "soft" : "act"} disabled={talk.busy} onClick={() => talk.decide(proposal, true)}>
                    Confirmar
                  </button>
                </div>
              ) : proposal.status === "unconfirmed" ? (
                <div className="acts">
                  <span>Por confirmar.</span>
                  <button type="button" className="link" disabled={talk.busy} onClick={talk.check}>
                    Comprobar
                  </button>
                </div>
              ) : (
                <p className="strong">{proposal.status === "applied" ? "Hecho." : "No se hizo."}</p>
              )}
            </div>
          ))}
        </Said>
      ))}
      {talk.mode === "talk" && !talk.busy && talk.said.at(-1)?.turn?.options.length ? (
        <li className="suggested">
          {talk.said.at(-1)?.turn?.options.map((option) => (
            <button type="button" key={option} onClick={() => void talk.send(option)}>
              {option}
            </button>
          ))}
        </li>
      ) : null}
      <li ref={end} className="mute small" role="status">
        {talk.busy ? "Un momento…" : ""}
      </li>
    </ul>
  );
}
