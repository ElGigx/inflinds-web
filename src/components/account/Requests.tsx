"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { money, quoteChanged, REQUEST_STATUS, termLines, type RequestRow, type StartTerms } from "@/lib/client/rules";
import { loadRequestTypes, missingAnswer, typedRequest, type Answers, type RequestType } from "@/lib/client/request-types";
import { ApiError } from "@/lib/client/session";
import { actionError, errorText, Icon, Loading, Modal, openFile, Problem, type PanelAccess } from "./parts";
import Thread from "./Thread";

export type RequestView = { kind: "list" } | { kind: "open"; id: number } | { kind: "new"; draft: string };

function NewRequest({ access, base, draft, provider, onCreated, onCancel }: { access: PanelAccess; base: string; draft: string; provider: string; onCreated: (id: number) => void; onCancel: () => void }) {
  const [types, setTypes] = useState<RequestType[] | null>(null);
  const [type, setType] = useState<RequestType | null>(null);
  const [answers, setAnswers] = useState<Answers>({});
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState(draft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { client } = access;
  const open = useRef(true);

  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    void loadRequestTypes((path) => client.portal(path), base).then((found) => {
      if (alive) setTypes(found);
    });
    return () => {
      alive = false;
    };
  }, [client, base]);

  const answer = (key: string, value: string | File | undefined) =>
    setAnswers((previous) => {
      const next = { ...previous };
      if (value === undefined) delete next[key];
      else next[key] = value;
      return next;
    });

  async function submit(event: FormEvent) {
    event.preventDefault();
    let body: unknown;
    if (type) {
      const missing = missingAnswer(type, answers);
      if (missing) return setError(`Falta responder: ${missing.label}`);
      body = typedRequest(type, answers, message);
    } else {
      if (!title.trim() || !message.trim()) return setError("Escribe qué necesitas y el detalle.");
      body = { title: title.trim(), message: message.trim() };
    }
    setBusy(true);
    setError("");
    try {
      const reply = await client.portal<{ request: RequestRow }>(`${base}/requests`, "POST", body);
      if (open.current) onCreated(reply.request.id);
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) return access.authLost();
      setError(errorText(failure));
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={(event) => void submit(event)} noValidate>
      <h2>Nueva solicitud</h2>
      {types ? (
        <fieldset>
          <legend>¿Qué tipo de trabajo es?</legend>
          <div className="choices">
            {types.map((option) => (
              <label key={option.key} className="choice">
                <input
                  type="radio"
                  name="type"
                  checked={type?.key === option.key}
                  onChange={() => {
                    setType(option);
                    setAnswers({});
                    setError("");
                  }}
                />
                <span>
                  {option.name}
                  {option.priceLabel ? <small>{option.priceLabel}</small> : null}
                </span>
              </label>
            ))}
            <label className="choice">
              <input type="radio" name="type" checked={type === null} onChange={() => setType(null)} />
              <span>Otra cosa</span>
            </label>
          </div>
        </fieldset>
      ) : null}
      {type ? (
        type.questions.map((question) =>
          question.kind === "choice" ? (
            <label key={`${type.key}-${question.key}`}>
              {question.label}
              <select required={question.required} value={String(answers[question.key] ?? "")} onChange={(event) => answer(question.key, event.target.value)}>
                <option value="">Escoge una</option>
                {question.options.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            </label>
          ) : (
            <label key={`${type.key}-${question.key}`}>
              {question.label}
              {question.kind === "file" ? (
                <input type="file" required={question.required} onChange={(event) => answer(question.key, event.target.files?.[0])} />
              ) : (
                <input type={question.kind === "url" ? "url" : "text"} inputMode={question.kind === "url" ? "url" : undefined} required={question.required} maxLength={500} onChange={(event) => answer(question.key, event.target.value)} />
              )}
            </label>
          ),
        )
      ) : (
        <label>
          Qué necesitas, en pocas palabras
          <input value={title} maxLength={160} onChange={(event) => setTitle(event.target.value)} autoFocus />
        </label>
      )}
      <label>
        {type ? "Algo más que debamos saber (opcional)" : "El detalle"}
        <textarea value={message} maxLength={4000} rows={5} onChange={(event) => setMessage(event.target.value)} />
      </label>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="acts">
        <button type="button" className="link" onClick={onCancel}>
          Cancelar
        </button>
        <button type="submit" className="act" disabled={busy}>
          Enviar a {provider}
        </button>
      </div>
    </form>
  );
}

function Detail({ access, base, id, provider, version, onBack, onChange }: { access: PanelAccess; base: string; id: number; provider: string; version: number; onBack: () => void; onChange: () => void }) {
  const [request, setRequest] = useState<RequestRow | null>(null);
  const [terms, setTerms] = useState<StartTerms | null>(null);
  const [confirm, setConfirm] = useState<"accept" | "reject" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const { client, authLost } = access;

  useEffect(() => {
    let alive = true;
    client
      .portal<{ request: RequestRow }>(`${base}/requests/${id}/messages`)
      .then((reply) => {
        if (!alive) return;
        setRequest(reply.request);
        setTerms(reply.request.start_terms ?? null);
      })
      .catch((failure: unknown) => {
        if (!alive) return;
        if (failure instanceof ApiError && failure.status === 401) return authLost();
        setError(errorText(failure));
      });
    return () => {
      alive = false;
    };
  }, [client, authLost, base, id, attempt]);

  async function decide(decision: "accept" | "reject") {
    setBusy(true);
    setError("");
    try {
      if (decision === "accept" && request) {
        const fresh = (await client.portal<{ request: RequestRow }>(`${base}/requests/${id}/messages`)).request;
        if (quoteChanged({ ...request, start_terms: terms }, fresh)) {
          setRequest(fresh);
          setTerms(fresh.start_terms ?? null);
          setConfirm(null);
          setError("La propuesta cambió. Revisa lo nuevo antes de aceptar.");
          return;
        }
      }
      const body = decision === "accept" && terms ? { start_version: terms.version } : undefined;
      await client.portal(`${base}/requests/${id}/${decision}`, "POST", body);
      setConfirm(null);
      setAttempt((value) => value + 1);
      onChange();
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) return authLost();
      const fresh = failure instanceof ApiError ? (failure.data.start_terms as StartTerms | undefined) : undefined;
      if (fresh) setTerms(fresh);
      setConfirm(null);
      setError(errorText(failure));
    } finally {
      setBusy(false);
    }
  }

  async function pdf() {
    setError("");
    try {
      await openFile(await client.portalFile(`${base}/requests/${id}/quote-pdf`), "cotizacion.pdf");
    } catch (failure) {
      setError(actionError(access, failure));
    }
  }

  return (
    <div className="list">
      <button type="button" className="back" onClick={onBack}>
        <Icon name="back" />
        Solicitudes
      </button>
      {request === null ? (
        error ? (
          <Problem message={error} retry={() => setAttempt((value) => value + 1)} />
        ) : (
          <Loading />
        )
      ) : (
        <>
          <section className="next quote">
            <div className="mute strong">{REQUEST_STATUS[request.status] ?? request.status}</div>
            <h2>{request.title}</h2>
            {request.quoted_price_cop != null ? <div className="num price">{money(request.quoted_price_cop)}</div> : null}
            {request.quote_detail ? <p className="pre">{request.quote_detail}</p> : null}
            {terms ? (
              <ul className="terms">
                {termLines(terms).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            ) : null}
            {request.has_quote_document ? (
              <button type="button" className="link" onClick={() => void pdf()}>
                Ver la cotización (PDF)
              </button>
            ) : null}
            {request.status === "quoted" ? (
              <div className="foot">
                <button type="button" className="link" onClick={() => setConfirm("reject")}>
                  No, gracias
                </button>
                <button type="button" className="act" onClick={() => setConfirm("accept")}>
                  Aceptar propuesta
                </button>
              </div>
            ) : null}
            {error ? (
              <p className="error" role="alert">
                {error}
              </p>
            ) : null}
          </section>
          <section>
            <h2>Conversación</h2>
            <Thread key={id} access={access} path={`${base}/requests/${id}/messages`} provider={provider} version={version} />
          </section>
        </>
      )}
      {confirm && request ? (
        <Modal title={confirm === "accept" ? "¿Aceptar la propuesta?" : "¿No aceptar la propuesta?"} onClose={() => setConfirm(null)}>
          <p>
            <b>{request.title}</b>
            {request.quoted_price_cop != null ? ` · ${money(request.quoted_price_cop)}` : ""}
          </p>
          {confirm === "accept" && terms ? (
            <ul className="terms">
              {termLines(terms).map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          ) : null}
          <p className="mute">{confirm === "accept" ? `${provider} recibe tu respuesta y abre el trabajo.` : "La solicitud se cierra."}</p>
          <div className="acts">
            <button type="button" className="link" onClick={() => setConfirm(null)}>
              Volver
            </button>
            <button type="button" className={confirm === "accept" ? "act" : "soft"} disabled={busy} onClick={() => void decide(confirm)}>
              {confirm === "accept" ? "Sí, aceptar" : "Sí, cerrar"}
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

export default function Requests({ access, base, view, requests, provider, version, onView, onChange }: { access: PanelAccess; base: string; view: RequestView; requests: { data: RequestRow[] | null; error: string; reload: () => void }; provider: string; version: number; onView: (view: RequestView) => void; onChange: () => void }) {
  if (view.kind === "new") {
    return (
      <NewRequest
        access={access}
        base={base}
        draft={view.draft}
        provider={provider}
        onCancel={() => onView({ kind: "list" })}
        onCreated={(id) => {
          onChange();
          onView({ kind: "open", id });
        }}
      />
    );
  }
  if (view.kind === "open") return <Detail key={view.id} access={access} base={base} id={view.id} provider={provider} version={version} onBack={() => onView({ kind: "list" })} onChange={onChange} />;

  const rows = requests.data;
  const firstQuoted = rows?.find((row) => row.status === "quoted")?.id;

  return (
    <div className="list">
      <section>
        <div className="section-head">
          <h2>Tus solicitudes</h2>
          <button type="button" className={firstQuoted ? "link" : "act"} onClick={() => onView({ kind: "new", draft: "" })}>
            Nueva solicitud
          </button>
        </div>
        {rows === null ? requests.error ? <Problem message={requests.error} retry={requests.reload} /> : <Loading /> : null}
        {rows?.length === 0 ? <p className="mute">Pídele a {provider} lo que necesites: un cambio, una función nueva, una campaña.</p> : null}
        <ul>
          {(rows ?? []).map((row) => (
            <li className={row.status === "quoted" ? "row stack" : "row"} key={row.id}>
              <button type="button" className="body open" onClick={() => onView({ kind: "open", id: row.id })}>
                <b>{row.title}</b>
                <span className="mute small">{REQUEST_STATUS[row.status] ?? row.status}</span>
              </button>
              <div className="value">{row.quoted_price_cop != null ? money(row.quoted_price_cop) : row.status === "requested" ? <span className="mute small">Sin precio aún</span> : null}</div>
              {row.status === "quoted" ? (
                <div className="acts">
                  <button type="button" className={row.id === firstQuoted ? "act" : "soft"} onClick={() => onView({ kind: "open", id: row.id })}>
                    Ver propuesta
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
