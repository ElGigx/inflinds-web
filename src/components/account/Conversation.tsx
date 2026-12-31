"use client";

import { Fragment, useEffect, useRef } from "react";
import { clock } from "@/lib/client/assistant";
import { businessDay, cardLines, shelf } from "@/lib/client/documents";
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

  return (
    <ul className="talk" aria-live="polite" aria-label={`Conversación con ${name}`}>
      {talk.said.map((entry) => {
        const who = <span className="sr">{entry.mine ? "Tú" : name}</span>;
        const documents = entry.turn?.documents ?? [];
        const { shown, more, mixed } = shelf(documents);
        const repeat = { kind: documents.length === 1 || mixed.kind, status: documents.length === 1 || mixed.status };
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
            {shown.map((document) => {
              const card = cardLines(document, repeat, businessDay());
              const inside = (
                <>
                  <Icon name="file" />
                  <b>{card.title}</b>
                  {card.lines.map((line) => (
                    <small key={line}>{line}</small>
                  ))}
                </>
              );
              return document.key ? (
                <button type="button" className="card-doc" key={document.key} onClick={(event) => talk.open(document, event.currentTarget)}>
                  {inside}
                </button>
              ) : (
                <div className="card-doc" key={`${document.kind}-${document.id}`}>
                  {inside}
                </div>
              );
            })}
            {more && talk.seeAll ? (
              <button type="button" className="link doc-all" onClick={() => talk.seeAll?.(more.kind, more.state)}>
                {more.label}
              </button>
            ) : null}
          </>
        );
        return (
          <Fragment key={entry.key}>
            {entry.mine ? (
              <Bubble id={-entry.key} className="bubble mine" note={who}>
                {body}
              </Bubble>
            ) : said ? (
              <li className="bubble">
                {body}
                {who}
              </li>
            ) : null}
            {entry.turn?.proposals.map((proposal) => (
              <li className="bubble proposal" key={proposal.id} aria-label={proposal.title}>
                <b>{proposal.title}</b>
                {proposal.summary ? <p>{proposal.summary}</p> : null}
                {proposal.status === "pending" && proposal.credits ? <p className="mute small" data-cost="change">Confirmar gasta {proposal.credits} créditos del negocio.</p> : null}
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
                {who}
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
