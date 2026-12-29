"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { includedText, money, quoteChanged, readIncluded, REQUEST_STATUS, respondText, termLines, type RequestRow, type StartTerms } from "@/lib/client/rules";
import { FILE_ACCEPT, fileProblem, LIMITS, loadRequestTypes, OTHER_TYPE, typedProblem, typedRequest, type Answers, type RequestType, type TypeList } from "@/lib/client/request-types";
import { webLink } from "@/lib/client/entry";
import { ApiError } from "@/lib/client/session";
import { actionError, errorText, Icon, Loading, Modal, openFile, Problem, useResource, type PanelAccess } from "./parts";
import Thread from "./Thread";

export type RequestView = { kind: "list" } | { kind: "open"; id: number } | { kind: "new"; draft: string };

function Included({ access, base }: { access: PanelAccess; base: string }) {
  const { data } = useResource<unknown>(access, `${base}/request-types`);
  const included = readIncluded(data);
  if (!included) return null;
  return (
    <section className="plan">
      <h2>Tu plan</h2>
      <p>
        <b>{included.name}</b>
      </p>
      <p className={included.state === "overdue" ? "late small" : "mute"}>{includedText(included)}</p>
    </section>
  );
}

function standing(row: RequestRow): string {
  if (row.status !== "requested") return REQUEST_STATUS[row.status] ?? row.status;
  const included = row.attention?.handling === "included" ? "Incluida en tu plan" : REQUEST_STATUS.requested;
  return [included, respondText(row.attention?.respond_by)].filter(Boolean).join(" · ");
}

function NewRequest({ access, base, draft, provider, onCreated, onCancel }: { access: PanelAccess; base: string; draft: string; provider: string; onCreated: (id: number) => void; onCancel: () => void }) {
  const [list, setList] = useState<TypeList | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<string, Answers>>({});
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState(draft);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { client, authLost } = access;
  const open = useRef(true);
  const sending = useRef(false);

  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    loadRequestTypes((path) => client.portal(path), base).then(
      (found) => {
        if (alive) setList(found);
      },
      () => {
        if (alive) authLost();
      },
    );
    return () => {
      alive = false;
    };
  }, [client, authLost, base, attempt]);

  const types = list?.kind === "types" ? list.types : null;
  const type = types?.find((option) => option.key === picked) ?? null;
  const given = type ? (answers[type.key] ?? {}) : {};

  const answer = (typeKey: string, key: string, value: string | File | undefined) =>
    setAnswers((previous) => {
      const next = { ...previous[typeKey] };
      if (value === undefined) delete next[key];
      else next[key] = value;
      return { ...previous, [typeKey]: next };
    });

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (sending.current) return;
    let body: unknown;
    if (type) {
      const problem = typedProblem(type, given, message);
      if (problem) return setError(problem);
      body = typedRequest(type, given, message);
    } else {
      if (!title.trim() || !message.trim()) return setError("Escribe qué necesitas y el detalle.");
      body = { title: title.trim(), message: message.trim() };
    }
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      const reply = await client.portal<{ request: RequestRow }>(`${base}/requests`, "POST", body);
      if (open.current) onCreated(reply.request.id);
    } catch (failure) {
      if (failure instanceof ApiError && failure.status === 401) return authLost();
      setError(errorText(failure));
      setBusy(false);
      sending.current = false;
    }
  }

  const price = (option: RequestType) => (option.priceCop === null ? "Te cotizamos" : money(option.priceCop));

  if (list === null) return <Loading />;

  if (types && !type) {
    return (
      <div className="form">
        <h2>¿Qué necesitas?</h2>
        {message.trim() ? <p className="quoted">{message}</p> : null}
        <ul className="types">
          {types.map((option) => (
            <li key={option.key}>
              <button
                type="button"
                onClick={() => {
                  setPicked(option.key);
                  setError("");
                }}
              >
                <b>{option.name}</b>
                <span>{price(option)}</span>
                {option.summary ? <small>{option.summary}</small> : null}
              </button>
            </li>
          ))}
        </ul>
        <div className="acts">
          <button type="button" className="link" onClick={onCancel}>
            Cancelar
          </button>
        </div>
      </div>
    );
  }

  return (
    <form className="form" onSubmit={(event) => void submit(event)} noValidate>
      {type ? (
        <>
          <button
            type="button"
            className="back"
            onClick={() => {
              setPicked(null);
              setError("");
            }}
          >
            <Icon name="back" />
            Cambiar
          </button>
          <h2>{type.name}</h2>
          <p className="mute">
            <b>{price(type)}</b>
            {type.summary ? ` · ${type.summary}` : ""}
          </p>
        </>
      ) : (
        <>
          <h2>Nueva solicitud</h2>
          {list.kind === "failed" ? (
            <div className="note">
              <p>No pudimos cargar los tipos de trabajo. Puedes escribirnos aquí mismo.</p>
              <button
                type="button"
                className="link"
                onClick={() => {
                  setList(null);
                  setAttempt((value) => value + 1);
                }}
              >
                Intentar de nuevo
              </button>
            </div>
          ) : null}
          <label>
            Qué necesitas, en pocas palabras
            <input value={title} maxLength={LIMITS.title} onChange={(event) => setTitle(event.target.value)} autoFocus />
          </label>
        </>
      )}
      {type?.questions.map((question) => {
        const value = given[question.key];
        const text = typeof value === "string" ? value : "";
        return (
          <label key={`${type.key}-${question.key}`}>
            {question.required ? question.label : `${question.label} (opcional)`}
            {question.kind === "choice" ? (
              <select value={text} onChange={(event) => answer(type.key, question.key, event.target.value)}>
                <option value="">Escoge una</option>
                {question.options.map((option) => (
                  <option key={option}>{option}</option>
                ))}
              </select>
            ) : question.kind === "file" ? (
              <>
                <input type="file" accept={FILE_ACCEPT} onChange={(event) => {
                  const file = event.target.files?.[0];
                  answer(type.key, question.key, file);
                  setError(file ? (fileProblem(file) ?? "") : "");
                }} />
                <span className="mute small">{value && typeof value !== "string" ? `Elegido: ${value.name}` : "PDF, JPG o PNG de hasta 1,5 MB"}</span>
              </>
            ) : (
              <input type={question.kind === "url" ? "url" : "text"} inputMode={question.kind === "url" ? "url" : undefined} value={text} maxLength={LIMITS.answer} onChange={(event) => answer(type.key, question.key, event.target.value)} />
            )}
          </label>
        );
      })}
      <label>
        {!type ? "El detalle" : type.key === OTHER_TYPE ? "Cuéntanos qué necesitas" : "Algo más que debamos saber (opcional)"}
        <textarea value={message} maxLength={LIMITS.message} rows={type && type.key !== OTHER_TYPE ? 3 : 5} onChange={(event) => setMessage(event.target.value)} />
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
          {type && type.priceCop !== null ? "Ver la propuesta" : `Enviar a ${provider}`}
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
            <div className="mute strong">{standing(request)}</div>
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
          {request.answers && request.answers.length > 0 ? (
            <section>
              <h2>Lo que nos contaste</h2>
              <dl className="answers">
                {request.answers.map((answer) => {
                  const link = answer.kind === "url" ? webLink(answer.value) : null;
                  return (
                    <div key={answer.label}>
                      <dt>{answer.label}</dt>
                      <dd>
                        {link ? (
                          <a href={link} target="_blank" rel="noopener noreferrer">
                            {answer.value}
                          </a>
                        ) : (
                          answer.value
                        )}
                      </dd>
                    </div>
                  );
                })}
              </dl>
            </section>
          ) : null}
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
      <Included access={access} base={base} />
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
                <span className="mute small">{standing(row)}</span>
              </button>
              <div className="value">{row.quoted_price_cop != null ? money(row.quoted_price_cop) : row.status === "requested" && row.attention?.handling !== "included" ? <span className="mute small">Sin precio aún</span> : null}</div>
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
