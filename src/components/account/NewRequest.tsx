"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { fitFile, fittedText, openPicture, refusalText } from "@/lib/client/images";
import { askHint, askLimit, askText, beginTalk, EMPTY_TALK, giveAnswer, keepTalk, nextAsk, pickedType, reopen, rival, sayText, skip, started, swapTalk, talkBody, talkName, talkProblem, turns, type Ask, type Talk } from "@/lib/client/request-talk";
import { FILE_ACCEPT, loadRequestTypes, type RequestType, type TypeList } from "@/lib/client/request-types";
import { includedText, money, spendText, type Included, type RequestRow } from "@/lib/client/rules";
import { ApiError } from "@/lib/client/session";
import { errorText, Loading, type PanelAccess } from "./parts";

interface Held {
  base: string | null;
  talk: Talk;
  text: string;
  note: string;
  kept: string;
}

const CLEAN: Held = { base: null, talk: EMPTY_TALK, text: "", note: "", kept: "" };

export function useRequestTalk(access: PanelAccess, base: string | null, active: boolean, onCreated: (id: number) => void) {
  const [held, setHeld] = useState<Held>(CLEAN);
  const [loaded, setLoaded] = useState<{ base: string | null; list: TypeList | null }>({ base: null, list: null });
  const [attempt, setAttempt] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { client, authLost } = access;
  const place = useRef(base);
  const sending = useRef(false);
  const reading = useRef(0);

  useEffect(() => {
    place.current = base;
    reading.current += 1;
    return () => {
      place.current = null;
    };
  }, [base]);

  useEffect(() => {
    if (!active || base === null) return;
    let alive = true;
    loadRequestTypes((path) => client.portal(path), base).then(
      (list) => {
        if (alive) setLoaded({ base, list });
      },
      () => {
        if (alive) authLost();
      },
    );
    return () => {
      alive = false;
    };
  }, [active, client, authLost, base, attempt]);

  const own = held.base === base ? held : { ...CLEAN, base };
  const list = loaded.base === base ? loaded.list : null;
  const talk = own.talk;
  const ask: Ask | null = talk.rival ? { kind: "which" } : talk.undecided ? { kind: "where" } : list ? nextAsk(list, talk) : null;

  const move = useCallback(
    (next: Talk, text = "", note = "") => {
      reading.current += 1;
      setBusy(false);
      setError("");
      setHeld({ base, talk: next, text, note, kept: "" });
    },
    [base],
  );

  function say() {
    if (!ask || busy) return;
    const reply = sayText(list ?? { kind: "failed" }, talk, ask, own.text);
    if (reply.problem !== undefined) return setError(reply.problem);
    move(reply.talk);
  }

  async function attach(file: File) {
    if (ask?.kind !== "question" || busy) return;
    const turn = (reading.current += 1);
    setError("");
    setBusy(true);
    const fitted = await fitFile(file, openPicture);
    if (reading.current !== turn) return;
    setBusy(false);
    if (fitted.kind === "refused") return setError(refusalText(fitted.problem, fitted.linkable, true));
    move(giveAnswer(talk, ask.question, fitted.file), "", fitted.from === null ? "" : fittedText(fitted.from, fitted.file));
  }

  async function submit() {
    if (sending.current || !list || base === null) return;
    const problem = talkProblem(list, talk);
    if (problem) return setError(problem);
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      const reply = await client.portal<{ request: RequestRow }>(`${base}/requests`, "POST", talkBody(list, talk));
      if (place.current !== base) return;
      setHeld((current) => (current.base === base && current.talk.rival ? { ...CLEAN, base, talk: swapTalk(current.talk) } : CLEAN));
      onCreated(reply.request.id);
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) return authLost();
      if (place.current === base) setError(errorText(failure));
    } finally {
      sending.current = false;
      if (place.current === base) setBusy(false);
    }
  }

  return {
    ask,
    list,
    talk,
    text: own.text,
    note: own.note,
    busy,
    error,
    hint: ask ? askHint(ask) : "",
    limit: ask ? askLimit(ask) : 4000,
    started: started(talk) || own.text.trim() !== "",
    meet: (text: string) => {
      reading.current += 1;
      setError("");
      if (!sending.current) setBusy(false);
      setHeld(talk.rival ? { ...own, talk: rival(talk, `${talk.rival}\n${text}`) } : { ...own, kept: own.text, text: "", talk: rival(talk, text) });
    },
    keep: () => {
      setError("");
      setHeld({ ...own, talk: keepTalk(talk), text: own.kept, kept: "" });
    },
    swap: () => move(swapTalk(talk)),
    write: (text: string) => setHeld({ ...own, text }),
    begin: (text: string, undecided: boolean) => move(beginTalk(text, undecided)),
    reset: () => move(EMPTY_TALK),
    move,
    say,
    attach,
    submit,
    retry: () => {
      setLoaded({ base: null, list: null });
      setAttempt((value) => value + 1);
    },
  };
}

export type RequestTalk = ReturnType<typeof useRequestTalk>;

function price(type: RequestType, included: Included | null): string {
  if (type.priceCop !== null) return money(type.priceCop);
  if (!covered(type, included)) return "Te cotizamos";
  return included?.unit && typeof type.includedUnits === "number" ? `De tu plan, usa ${type.includedUnits}` : "De tu plan";
}

function covered(type: RequestType, included: Included | null): boolean {
  return type.category === "adjustment" && included !== null && type.includedUnits !== null;
}

function costText(type: RequestType | null, included: Included | null): string {
  if (type && included && covered(type, included)) {
    if (included.state === "overdue" || !included.remaining) return includedText(included, true);
    return `${includedText(included, true)} ${spendText(included, type.includedUnits) || "Si no alcanza, te damos el valor antes de hacerlo."}`;
  }
  if (type && type.priceCop !== null) return `Vale ${money(type.priceCop)}. Al enviarla ves la propuesta y decides si la aceptas.`;
  return "Si tiene costo, te damos el valor antes de hacerlo y tú decides.";
}

export default function NewRequest({ flow, included, provider, onChat, onKeep, onCancel }: { flow: RequestTalk; included: Included | null; provider: string; onChat: (text: string) => void; onKeep: (text: string) => void; onCancel: () => void }) {
  const { ask, list, talk, busy, error } = flow;
  const [fixing, setFixing] = useState(false);
  const question = useRef<HTMLDivElement>(null);
  const seen = useRef("");
  const step = ask ? (ask.kind === "question" ? `${talk.picked}.${ask.question.key}` : ask.kind) : "";
  const typed = ask?.kind === "note" || (ask?.kind === "question" && ["text", "url"].includes(ask.question.kind));

  useEffect(() => {
    if (!step || seen.current === step) return;
    seen.current = step;
    const target = typed ? document.getElementById("msg") : question.current;
    target?.focus({ preventScroll: true });
    question.current?.scrollIntoView({ block: "center" });
  }, [step, typed]);

  if (!ask) return <Loading />;

  const type = list ? pickedType(list, talk) : null;
  const rows = list ? turns(list, talk) : [];
  const early = talk.message !== "" && ask.kind !== "review" && ask.kind !== "which";
  const optional = (ask.kind === "question" && !ask.question.required) || (ask.kind === "note" && !ask.required);
  const fix = (id: string) => {
    const back = reopen(talk, id);
    setFixing(false);
    flow.move(back.talk, back.text);
  };

  return (
    <div className="list ask">
      <div className="section-head">
        <h2>Nueva solicitud</h2>
        {ask.kind === "which" ? null : (
          <button type="button" className="link" onClick={onCancel}>
            Cancelar
          </button>
        )}
      </div>
      <ul className="thread">
        {early ? <li className="bubble mine">{talk.message}</li> : null}
        {ask.kind === "review" || ask.kind === "which"
          ? null
          : rows
              .filter((row) => row.id !== "note")
              .map((row) => (
                <li className="said" key={row.id}>
                  <div className="bubble">{row.asked}</div>
                  <div className="bubble mine">{row.answer}</div>
                </li>
              ))}
      </ul>
      <div className="turn" ref={question} tabIndex={-1} role="group" aria-labelledby="asked">
        {list?.kind === "failed" && ask.kind !== "where" && ask.kind !== "which" ? (
          <div className="note">
            <p>No pudimos cargar los tipos de trabajo. Puedes escribirnos aquí mismo.</p>
            <button type="button" className="link" onClick={flow.retry}>
              Intentar de nuevo
            </button>
          </div>
        ) : null}
        {ask.kind !== "review" ? (
          <div className="bubble" id="asked">
            {askText(ask)}
            {ask.kind === "where" ? <span>Todavía no se ha enviado.</span> : null}
            {ask.kind === "which" ? <span>Si sigues la de antes, lo nuevo te espera en Inicio. Si empiezas la nueva, la de antes se borra.</span> : null}
            {ask.kind === "question" && ask.question.kind === "file" ? <span>PDF o foto. Si la foto pesa mucho, le bajamos el peso.</span> : null}
          </div>
        ) : null}
        {ask.kind === "which" ? (
          <div className="replies">
            <button
              type="button"
              className="reply"
              onClick={() => {
                onKeep(talk.rival);
                flow.keep();
              }}
            >
              <b>Seguir la de antes</b>
              <small className="clip">{talkName(list, talk)}</small>
            </button>
            <button type="button" className="reply" onClick={flow.swap}>
              <b>Empezar la nueva</b>
              <small className="clip">{talk.rival}</small>
            </button>
          </div>
        ) : null}
        {ask.kind === "where" ? (
          <div className="replies">
            <button type="button" className="reply" onClick={() => flow.move({ ...talk, undecided: false })}>
              <b>Pedir un trabajo</b>
              <small>Un cambio, un arreglo o algo nuevo</small>
            </button>
            <button type="button" className="reply" onClick={() => onChat(talk.message)}>
              <b>Preguntar por el chat</b>
              <small>Te responde una persona de {provider}</small>
            </button>
          </div>
        ) : null}
        {ask.kind === "type" && list?.kind === "types" ? (
          <div className="replies">
            {list.types.map((option) => (
              <button type="button" className="reply" key={option.key} onClick={() => flow.move({ ...talk, picked: option.key })}>
                <b>{option.name}</b>
                <small>{[price(option, included), option.summary].filter(Boolean).join(" · ")}</small>
              </button>
            ))}
          </div>
        ) : null}
        {ask.kind === "question" || optional ? (
          <div className="replies">
            {ask.kind === "question" && ask.question.kind === "choice"
              ? ask.question.options.map((option) => (
                  <button type="button" className="reply" key={option} onClick={() => flow.move(giveAnswer(talk, ask.question, option))}>
                    <b>{option}</b>
                  </button>
                ))
              : null}
            {ask.kind === "question" && ask.question.kind === "file" ? (
              <label className="reply file">
                <b>{busy ? "Preparando" : "Subir archivo"}</b>
                <input
                  type="file"
                  accept={FILE_ACCEPT}
                  aria-label={`Subir archivo: ${ask.question.label}`}
                  disabled={busy}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    if (file) void flow.attach(file);
                  }}
                />
              </label>
            ) : null}
            {optional ? (
              <button type="button" className="reply" onClick={() => flow.move(skip(talk, ask))}>
                <b>{ask.kind === "note" ? "Nada más" : "Saltar"}</b>
              </button>
            ) : null}
          </div>
        ) : null}
        {ask.kind === "review" ? (
          <section className="next review" aria-labelledby="asked">
            <h2 id="asked">¿La enviamos?</h2>
            <dl className="answers">
              {rows.map((row) => (
                <div key={row.id}>
                  <dt>{row.label}</dt>
                  <dd className={row.id === "note" ? "pre" : undefined}>{row.answer}</dd>
                </div>
              ))}
            </dl>
            <p className="mute">{costText(type, included)}</p>
            {fixing ? (
              <>
                <p>¿Qué corregimos?</p>
                <div className="replies">
                  {rows.map((row) => (
                    <button type="button" className="reply" key={row.id} onClick={() => fix(row.id)}>
                      <b>{row.label}</b>
                    </button>
                  ))}
                </div>
              </>
            ) : null}
            <div className="foot">
              <button type="button" className="soft" aria-expanded={fixing} disabled={busy} onClick={() => setFixing(!fixing)}>
                Corregir
              </button>
              <button type="button" className="act" disabled={busy} onClick={() => void flow.submit()}>
                {busy ? "Enviando" : "Enviar"}
              </button>
            </div>
          </section>
        ) : null}
        {flow.note ? (
          <p className="mute small" role="status">
            {flow.note}
          </p>
        ) : null}
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
    </div>
  );
}
