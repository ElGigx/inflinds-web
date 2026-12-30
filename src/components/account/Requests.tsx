"use client";

import { useEffect, useRef, useState } from "react";
import { acceptedQuote, includedText, money, quoteChanged, REQUEST_STATUS, respondText, termLines, type Included, type RequestRow, type StartTerms } from "@/lib/client/rules";
import { webLink } from "@/lib/client/entry";
import { ApiError } from "@/lib/client/session";
import { actionError, errorText, Icon, Loading, Modal, openFile, Problem, type PanelAccess } from "./parts";
import NewRequest, { type RequestTalk } from "./NewRequest";
import Thread from "./Thread";
import ViewHead from "./ViewHead";
import { inScope, type RequestScope } from "@/lib/client/panel";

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

function Detail({ access, base, id, provider, version, onBack, onMissing, onChange }: { access: PanelAccess; base: string; id: number; provider: string; version: number; onBack: () => void; onMissing: () => void; onChange: () => void }) {
  const [request, setRequest] = useState<RequestRow | null>(null);
  const [terms, setTerms] = useState<StartTerms | null>(null);
  const [promotions, setPromotions] = useState(false);
  const [confirm, setConfirm] = useState<"accept" | "reject" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const { client, authLost } = access;
  const gone = useRef(onMissing);
  useEffect(() => {
    gone.current = onMissing;
  });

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
        if (failure instanceof ApiError && (failure.status === 403 || failure.status === 404)) return gone.current();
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

export default function Requests({ access, base, view, flow, included, requests, provider, version, ended = false, closedToNew = false, onMissing, onView, onChat, onKeep, onChange }: { ended?: boolean; closedToNew?: boolean; onMissing: () => void; access: PanelAccess; base: string; view: RequestView; flow: RequestTalk; included: Included | null; onChat: (text: string) => void; onKeep: (text: string) => void; requests: { data: RequestRow[] | null; error: string; reload: () => void }; provider: string; version: number; onView: (view: RequestView) => void; onChange: () => void }) {
  const [scope, setScope] = useState<RequestScope>("open");
  const [type, setType] = useState("");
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
  if (view.kind === "open") return <Detail key={view.id} access={access} base={base} id={view.id} provider={provider} version={version} onBack={() => onView({ kind: "list" })} onMissing={onMissing} onChange={onChange} />;

  const rows = requests.data;
  const types = [...new Map((rows ?? []).flatMap((row) => (row.type ? [[row.type.key, row.type.name] as const] : []))).entries()];
  const filters = types.length > 1 ? [{ key: "", label: "Todos los tipos" }, ...types.map(([key, label]) => ({ key, label }))] : [];
  const count = (wanted: RequestScope) => (rows ? rows.filter((row) => inScope(row, wanted)).length : undefined);
  const shown = (rows ?? []).filter((row) => inScope(row, scope) && (type === "" || row.type?.key === type));

  return (
    <div className="list">
      <ViewHead
        title="Solicitudes"
        views={[
          { key: "open", label: "Abiertas", count: count("open") },
          { key: "done", label: "Terminadas", count: count("done") },
          { key: "all", label: "Todas", count: count("all") },
        ]}
        view={scope}
        onView={(key) => setScope(key as RequestScope)}
        filters={filters}
        filter={type}
        onFilter={setType}
      />
      {rows === null ? requests.error ? <Problem message={requests.error} retry={requests.reload} /> : <Loading /> : null}
      {rows?.length === 0 ? <p className="mute">Pídele a {provider} lo que necesites: un cambio, una función nueva, una campaña.</p> : null}
      {rows && rows.length > 0 && shown.length === 0 ? <p className="mute">{scope === "open" && type === "" ? "No tienes solicitudes abiertas." : "No hay solicitudes en esta vista."}</p> : null}
      {shown.length > 0 ? (
        <ul className="cards">
          {shown.map((row) => (
            <li key={row.id}>
              <button type="button" className="row-link" onClick={() => onView({ kind: "open", id: row.id })}>
                <span className="body">
                  <b>{row.title}</b>
                  <span className={row.status === "quoted" ? "small strong" : "mute small"}>{row.status === "quoted" ? "Cotizada, por aprobar" : standing(row)}</span>
                </span>
                {row.quoted_price_cop != null ? <span className="value">{money(row.quoted_price_cop)}</span> : null}
                <Icon name="next" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {scope === "open" && count("done") ? (
        <button type="button" className="link" onClick={() => setScope("done")}>
          {count("done") === 1 ? "Ver 1 terminada" : `Ver ${count("done")} terminadas`}
        </button>
      ) : null}
      {included ? <Plan included={included} /> : null}
    </div>
  );
}
