"use client";

import { useEffect, useState } from "react";
import { acceptedQuote, includedText, money, quoteChanged, REQUEST_STATUS, respondText, termLines, type Included, type RequestRow, type StartTerms } from "@/lib/client/rules";
import { webLink } from "@/lib/client/entry";
import { ApiError } from "@/lib/client/session";
import { actionError, errorText, Icon, Loading, Modal, openFile, Problem, type PanelAccess } from "./parts";
import NewRequest, { type RequestTalk } from "./NewRequest";
import Thread from "./Thread";

export type RequestView = { kind: "list" } | { kind: "open"; id: number } | { kind: "new" };

function Plan({ included }: { included: Included }) {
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

function Detail({ access, base, id, provider, version, onBack, onChange }: { access: PanelAccess; base: string; id: number; provider: string; version: number; onBack: () => void; onChange: () => void }) {
  const [request, setRequest] = useState<RequestRow | null>(null);
  const [terms, setTerms] = useState<StartTerms | null>(null);
  const [promotions, setPromotions] = useState(false);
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
      const offer = request?.contact_authorization;
      const body = decision === "accept" && terms ? { start_version: terms.version, ...(offer ? { authorization_version: offer.version, marketing_consent: promotions } : {}) } : undefined;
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
          {confirm === "accept" && terms && request.contact_authorization ? (
            <>
              <label className="check">
                <input type="checkbox" checked={promotions} onChange={(event) => setPromotions(event.target.checked)} />
                <span>{request.contact_authorization.marketing} (opcional)</span>
              </label>
              <p>{request.contact_authorization.project}</p>
            </>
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

function Accepted({ access, base, rows, error, reload }: { access: PanelAccess; base: string; rows: RequestRow[] | null; error: string; reload: () => void }) {
  const [failed, setFailed] = useState("");

  async function pdf(id: number) {
    setFailed("");
    try {
      await openFile(await access.client.portalFile(`${base}/requests/${id}/quote-pdf`), "cotizacion.pdf");
    } catch (failure) {
      setFailed(actionError(access, failure));
    }
  }

  return (
    <div className="list">
      <section>
        <h2>Cotizaciones aceptadas</h2>
        {rows === null ? error ? <Problem message={error} retry={reload} /> : <Loading /> : null}
        {rows?.length === 0 ? <p className="mute">No hay cotizaciones aceptadas.</p> : null}
        <ul>
          {(rows ?? []).map((row) => (
            <li className="row stack" key={row.id}>
              <div className="body">
                <b>{row.title}</b>
              </div>
              <div className="value">{row.quoted_price_cop != null ? money(row.quoted_price_cop) : null}</div>
              {row.has_quote_document ? (
                <div className="acts">
                  <button type="button" className="link" onClick={() => void pdf(row.id)} aria-label={`Ver la cotización de ${row.title}`}>
                    Ver la cotización (PDF)
                  </button>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
        {failed ? (
          <p className="error" role="alert">
            {failed}
          </p>
        ) : null}
      </section>
    </div>
  );
}

export default function Requests({ access, base, view, flow, included, requests, provider, version, ended = false, closedToNew = false, onView, onNew, onChat, onKeep, onChange }: { ended?: boolean; closedToNew?: boolean; access: PanelAccess; base: string; view: RequestView; flow: RequestTalk; included: Included | null; onNew: () => void; onChat: (text: string) => void; onKeep: (text: string) => void; requests: { data: RequestRow[] | null; error: string; reload: () => void }; provider: string; version: number; onView: (view: RequestView) => void; onChange: () => void }) {
  if (ended) return <Accepted access={access} base={base} rows={requests.data?.filter(acceptedQuote) ?? null} error={requests.error} reload={requests.reload} />;
  if (view.kind === "new" && !closedToNew) {
    return (
      <NewRequest
        flow={flow}
        included={included}
        provider={provider}
        onChat={onChat}
        onKeep={onKeep}
        onCancel={() => {
          flow.reset();
          onView({ kind: "list" });
        }}
      />
    );
  }
  if (view.kind === "open") return <Detail key={view.id} access={access} base={base} id={view.id} provider={provider} version={version} onBack={() => onView({ kind: "list" })} onChange={onChange} />;

  const rows = requests.data;
  const firstQuoted = rows?.find((row) => row.status === "quoted")?.id;

  return (
    <div className="list">
      {included ? <Plan included={included} /> : null}
      <section>
        <div className="section-head">
          <h2>Tus solicitudes</h2>
          {closedToNew ? null : (
            <button type="button" className={firstQuoted ? "link" : "act"} onClick={onNew}>
              {flow.started ? "Seguir mi solicitud" : "Nueva solicitud"}
            </button>
          )}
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
