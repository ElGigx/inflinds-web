"use client";

import { Fragment, useEffect, useRef } from "react";
import { clock } from "@/lib/client/assistant";
import { startsGroup } from "@/lib/client/composer";
import Bubble from "./Bubble";
import { Icon } from "./parts";
import type { Talk } from "./useAssistant";

export default function Conversation({ talk }: { talk: Talk }) {
  const end = useRef<HTMLLIElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "nearest" });
  }, [talk.said.length, talk.busy]);

  if (talk.said.length === 0 && !talk.busy) return null;

  const several = talk.said.flatMap((entry) => entry.turn?.proposals ?? []).filter((proposal) => proposal.status === "pending").length > 1;
  const name = talk.assistant?.name ?? "Merez";
  const sides = talk.said.map((entry) => entry.mine);

  return (
    <ul className="talk" aria-live="polite" aria-label={`Conversación con ${name}`}>
      {talk.said.map((entry, at) => {
        const starts = startsGroup(sides, at);
        const who = (first: boolean) => <span className={first ? undefined : "sr"}>{entry.mine ? "Tú" : name}</span>;
        const documents = entry.turn?.documents ?? [];
        const said = entry.seconds !== null || Boolean(entry.text) || documents.length > 0;
        const body = (
          <>
            {entry.seconds !== null ? (
              <span className="spoken">
                <Icon name="mic" />
                <span className="sr">Nota de voz</span>
                {clock(entry.seconds)}
              </span>
            ) : null}
            {entry.text ? <div>{entry.text}</div> : null}
            {documents.map((document) => (
              <button type="button" className="card-doc" key={document.id} onClick={() => talk.open(document.id)}>
                <Icon name="file" />
                <b>{document.title}</b>
                <span>Ver documento</span>
              </button>
            ))}
          </>
        );
        return (
          <Fragment key={entry.key}>
            {entry.mine ? (
              <Bubble id={-entry.key} className="bubble mine" note={who(starts)}>
                {body}
              </Bubble>
            ) : said ? (
              <li className="bubble">
                {body}
                {who(starts)}
              </li>
            ) : null}
            {entry.turn?.proposals.map((proposal, order) => (
              <li className="bubble proposal" key={proposal.id} aria-label={proposal.title}>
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
                {who(starts && !said && order === 0)}
              </li>
            ))}
          </Fragment>
        );
      })}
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
