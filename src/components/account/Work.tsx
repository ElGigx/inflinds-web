"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { checkoutTarget, webLink } from "@/lib/client/entry";
import { approvalLines, canReview, currentStage, dueText, fingerprint, firstCharge, isApproved, nowText, pauseOf, progressText, readProject, roundsLeft, roundText, secureLink, sendingText, serviceText, settled, STATEMENT, stageText, takesMaterials, waitOf, type Decision, type Delivery, type Project, type Proof, type Stage } from "@/lib/client/projects";
import { fitFile, fittedText, openPicture, refusalText } from "@/lib/client/images";
import { FILE_ACCEPT } from "@/lib/client/request-types";
import { featureAbsent, formatDay, fromCents, needsPayment, needsPurchaseOrder, railLabel, STEP_TEXT, type ProjectStart, type StartPayment } from "@/lib/client/rules";
import { ApiError } from "@/lib/client/session";
import { actionError, errorText, Icon, Modal, openFile, Problem, type PanelAccess } from "./parts";

export type WriteTarget = { kind: "changes"; stage: Stage } | { kind: "material"; id: number; label: string; format: "text" | "link" | "chat" };

export interface ProjectRow {
  project: Project | null;
  failed: boolean;
}

export interface Projects {
  rows: Record<number, ProjectRow>;
  loading: boolean;
  reload: () => void;
  keep: (project: Project) => void;
}

export function useProjects(access: PanelAccess, base: string | null, ids: number[]): Projects {
  const [state, setState] = useState<{ base: string | null; rows: Record<number, ProjectRow> }>({ base: null, rows: {} });
  const [version, setVersion] = useState(0);
  const { client, authLost } = access;
  const wanted = ids.join(",");

  useEffect(() => {
    if (base === null || wanted === "") return;
    let alive = true;
    for (const id of wanted.split(",").map(Number)) {
      const put = (row: (previous: ProjectRow | undefined) => ProjectRow) =>
        setState((current) => {
          const rows = current.base === base ? current.rows : {};
          return { base, rows: { ...rows, [id]: row(rows[id]) } };
        });
      client.portal<unknown>(`${base}/projects/${id}`).then(
        (reply) => {
          if (alive) put(() => ({ project: readProject(reply), failed: false }));
        },
        (failure: unknown) => {
          if (!alive) return;
          if (failure instanceof ApiError && failure.status === 401) return authLost();
          const absent = failure instanceof ApiError && featureAbsent(failure.status);
          put((previous) => (absent ? { project: null, failed: false } : { project: previous?.project ?? null, failed: true }));
        },
      );
    }
    return () => {
      alive = false;
    };
  }, [client, authLost, base, wanted, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  const keep = useCallback(
    (project: Project) => setState((current) => (current.base === base ? { base, rows: { ...current.rows, [project.id]: { project, failed: false } } } : current)),
    [base],
  );
  const rows = state.base === base ? state.rows : {};
  return { rows, loading: ids.some((id) => !rows[id]), reload, keep };
}

function FileUpload({ access, path, label, action, onDone, onLink }: { access: PanelAccess; path: string; label: string; action: string; onDone: () => void; onLink?: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [from, setFrom] = useState<number | null>(null);
  const [preparing, setPreparing] = useState(false);
  const [linkable, setLinkable] = useState(false);
  const turn = useRef(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const sending = useRef(false);

  async function choose(next: File | null) {
    if (!next) return;
    const mine = (turn.current += 1);
    setError("");
    setLinkable(false);
    setFile(null);
    setPreparing(true);
    const fitted = await fitFile(next, openPicture);
    if (turn.current !== mine) return;
    setPreparing(false);
    if (fitted.kind === "ready") {
      setFrom(fitted.from);
      return setFile(fitted.file);
    }
    setError(refusalText(fitted.problem, fitted.linkable, onLink !== undefined));
    setLinkable(fitted.linkable);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!file || sending.current) return;
    sending.current = true;
    setBusy(true);
    setError("");
    const body = new FormData();
    body.append("file", file);
    try {
      await access.client.portal(path, "POST", body);
      onDone();
    } catch (failure) {
      setError(actionError(access, failure));
    } finally {
      sending.current = false;
      setBusy(false);
    }
  }

  return (
    <form className="upload" onSubmit={(event) => void submit(event)}>
      <label className={file ? "link" : "soft"}>
        <span>{file ? "Cambiar" : action}</span>
        <input
          type="file"
          accept={FILE_ACCEPT}
          aria-label={`${file ? "Cambiar" : action}: ${label}`}
          disabled={busy || preparing}
          onChange={(event) => {
            const next = event.target.files?.[0] ?? null;
            event.target.value = "";
            void choose(next);
          }}
        />
      </label>
      {file ? (
        <button type="submit" className="soft" disabled={busy}>
          {busy ? "Enviando" : "Enviar"}
        </button>
      ) : null}
      <span className="mute small" role="status">
        {preparing ? "Preparando el archivo" : file ? fittedText(from, file) : "PDF de hasta 1,5 MB o una foto"}
      </span>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      {linkable && onLink ? (
        <button type="button" className="soft" onClick={onLink}>
          Pegar enlace
        </button>
      ) : null}
    </form>
  );
}

function ChargeHelp({ payment, provider, onLeave }: { payment: StartPayment; provider: string; onLeave: () => void }) {
  const [busy, setBusy] = useState(false);
  const target = payment.method === "link" ? checkoutTarget(payment.checkout_url) : null;
  const transfer = payment.method === "transfer" ? payment.transfer : null;
  const qr = webLink(transfer?.qr_image);

  useEffect(() => {
    const restore = () => setBusy(false);
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);

  return (
    <div className="note charge">
      {target ? (
        <>
          <button
            type="button"
            className="act"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              onLeave();
              window.location.assign(target);
            }}
          >
            Pagar en línea
          </button>
          <p>Si ya pagaste, la confirmación puede tardar unos minutos. No pagues dos veces.</p>
        </>
      ) : transfer ? (
        <>
          <p>
            {transfer.key ? (
              <>
                {railLabel(transfer.rail)} a la llave <b>{transfer.key}</b>.
              </>
            ) : (
              "Paga por transferencia."
            )}
            {transfer.holder ? ` A nombre de ${transfer.holder}.` : ""}
          </p>
          {transfer.instructions ? <p>{transfer.instructions}</p> : null}
          {qr?.startsWith("https://media.merez.co/") ? <img className="qr" src={qr} alt="Código QR para pagar" /> : null}
          <p>Cuando pagues, avísanos por el chat.</p>
        </>
      ) : (
        <p>Escríbenos por el chat y {provider} te dice cómo pagar.</p>
      )}
    </div>
  );
}

function Proofs({ access, path, proofs }: { access: PanelAccess; path: string; proofs: Proof[] }) {
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState("");
  if (proofs.length === 0) return null;

  async function download(proof: Proof) {
    if (typeof proof.file_id !== "number") return;
    setBusy(proof.file_id);
    setError("");
    try {
      await openFile(await access.client.portalFile(`${path}/files/${proof.file_id}`), proof.file_name ?? "archivo");
    } catch (failure) {
      setError(actionError(access, failure));
    } finally {
      setBusy(null);
    }
  }

  return (
    <>
      <ul className="proofs">
        {proofs.map((proof, index) => {
          const link = secureLink(proof.url);
          const title = proof.title ?? "Prueba";
          return (
            <li className="row" key={`${index}-${proof.file_id ?? proof.url ?? ""}`}>
              <div className="body">
                <b>{title}</b>
                {proof.text ? <p className="pre small">{proof.text}</p> : null}
                {proof.url && !link ? <p className="mute small">Este enlace no es seguro y no lo abrimos. Pídenos otro por el chat.</p> : null}
              </div>
              {link ? (
                <a className="link" href={link} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${title} en otra pestaña`}>
                  Abrir
                </a>
              ) : null}
              {typeof proof.file_id === "number" ? (
                <button type="button" className="link" disabled={busy !== null} aria-label={`Descargar ${title}`} onClick={() => void download(proof)}>
                  Descargar
                </button>
              ) : null}
            </li>
          );
        })}
      </ul>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
    </>
  );
}

function asData(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("No pudimos abrir las fotos."));
    reader.readAsDataURL(blob);
  });
}

function Photos({ access, path, ids }: { access: PanelAccess; path: string; ids: number[] }) {
  const [shown, setShown] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const alive = useRef(true);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  if (ids.length === 0) return null;

  async function load() {
    setBusy(true);
    setError("");
    try {
      const found: string[] = [];
      for (const id of ids) {
        const blob = await (await access.client.portalFile(`${path}/files/${id}`)).blob();
        if (!alive.current) return;
        if (/^image\/(jpeg|png|webp)$/.test(blob.type)) found.push(await asData(blob));
      }
      if (alive.current) setShown(found);
      if (alive.current && found.length === 0) setError("No pudimos abrir las fotos.");
    } catch (failure) {
      if (alive.current) setError(actionError(access, failure));
    } finally {
      if (alive.current) setBusy(false);
    }
  }

  return (
    <>
      {shown.length > 0 ? (
        <ul className="photos" tabIndex={0} aria-label="Fotos">
          {shown.map((source, index) => (
            <li key={ids[index]}>
              <img src={source} alt={`Foto ${index + 1} de ${shown.length}`} />
            </li>
          ))}
        </ul>
      ) : (
        <button type="button" className="link" disabled={busy} onClick={() => void load()}>
          {busy ? "Abriendo fotos" : ids.length === 1 ? "Ver la foto" : `Ver ${ids.length} fotos`}
        </button>
      )}
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
    </>
  );
}

function Materials({ access, base, start, open, target, onTarget, onDone }: { access: PanelAccess; base: string; start: ProjectStart; open: boolean; target: WriteTarget | null; onTarget: (target: WriteTarget) => void; onDone: () => void }) {
  const pending = start.materials.filter((material) => material.status === "pending");
  const arrived = start.materials.filter((material) => material.status !== "pending");
  if (start.materials.length === 0) return null;

  return (
    <section id="materials" tabIndex={-1}>
      <h3>Materiales</h3>
      <p className="sr" role="status">
        {`${arrived.length} de ${start.materials.length} recibidos`}
      </p>
      {pending.length > 0 ? (
        <ul>
          {pending.map((material) => (
            <li className="row stack" key={material.id}>
              <div className="body">
                <b>{material.label}</b>
                {material.required ? null : <div className="mute small">Opcional</div>}
              </div>
              {!open ? null : material.kind === "file" ? (
                <FileUpload access={access} path={`${base}/project-materials/${material.id}`} label={material.label} action="Subir archivo" onDone={onDone} onLink={() => onTarget({ kind: "material", id: material.id, label: material.label, format: "chat" })} />
              ) : (
                <button
                  type="button"
                  className="soft"
                  aria-pressed={target?.kind === "material" && target.id === material.id}
                  aria-label={`${material.kind === "link" ? "Pegar enlace" : "Escribir"}: ${material.label}`}
                  onClick={() => onTarget({ kind: "material", id: material.id, label: material.label, format: material.kind === "link" ? "link" : "text" })}
                >
                  {material.kind === "link" ? "Pegar enlace" : "Escribir"}
                </button>
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {arrived.length > 0 ? (
        <details className="more" open={pending.length > 0}>
          <summary>{arrived.length === 1 ? "Ya llegó 1" : `Ya llegaron ${arrived.length}`}</summary>
          <ul>
            {arrived.map((material) => (
              <li className="row" key={material.id}>
                <span className="mark-done">
                  <Icon name="tick" />
                </span>
                <div className="body">
                  <b>{material.label}</b>
                  {material.text ? <div className="mute small clip">{material.text}</div> : null}
                  <div className="mute small">{material.received_at ? `Llegó el ${formatDay(material.received_at)}` : "Recibido"}</div>
                </div>
                {secureLink(material.url) ? (
                  <a className="link" href={secureLink(material.url) as string} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${material.label} en otra pestaña`}>
                    Abrir
                  </a>
                ) : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}

function Stages({ project }: { project: Project }) {
  const current = project.delivery ? null : currentStage(project);
  if (project.stages.length === 0) return null;

  return (
    <section>
      <h3>Etapas</h3>
      <ol className="stages">
        {project.stages.map((stage) => (
          <li key={stage.id} className={isApproved(stage) ? "past" : stage.id === current?.id ? "now" : ""} aria-current={stage.id === current?.id ? "step" : undefined}>
            <span className="dot" aria-hidden="true">
              {isApproved(stage) ? <Icon name="tick" /> : null}
            </span>
            <div>
              <b>{stage.name}</b>
              <div className="mute small">{stageText(stage)}</div>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Delivered({ access, path, delivery }: { access: PanelAccess; path: string; delivery: Delivery }) {
  return (
    <section className="next state">
      <div className="mute strong">Entregado el {formatDay(delivery.delivered_at)}</div>
      <h2>Entrega lista</h2>
      {delivery.stages.map((stage, index) => (
        <details className="more" key={`${index}-${stage.name}`} open={delivery.stages.length === 1}>
          <summary>{stage.name}</summary>
          <p className="mute small">
            Aprobada{stage.accepted_by ? ` por ${stage.accepted_by}` : ""}
            {stage.accepted_at ? ` el ${formatDay(stage.accepted_at)}` : ""}
          </p>
          {stage.report ? <p className="pre">{stage.report}</p> : null}
          <Proofs access={access} path={path} proofs={stage.proofs ?? []} />
        </details>
      ))}
      {delivery.next_services.length > 0 ? (
        <div className="follows">
          <h3>Lo que sigue</h3>
          <ul>
            {delivery.next_services.map((service) => (
              <li key={service.name}>
                <b>{serviceText(service)}</b>
                <div className="mute small">{firstCharge(service)}</div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}

export interface WorkProps {
  access: PanelAccess;
  base: string;
  starts: ProjectStart[];
  projects: Projects;
  provider: string;
  signer: string;
  open: number | null;
  onOpen: (id: number | null) => void;
  target: WriteTarget | null;
  onTarget: (target: WriteTarget | null) => void;
  changes: string | null;
  onChangesClose: (sent: boolean) => void;
  onDone: () => void;
  onProfile: () => void;
  notice: string;
  onPayments: () => void;
}

type Asking = { kind: "approve"; stage: Stage } | { kind: "price"; stage: Stage; accept: boolean } | { kind: "changes"; stage: Stage; text: string };

function Detail({ start, back, ...props }: WorkProps & { start: ProjectStart; back: boolean }) {
  const { access, base, projects, provider, signer, target } = props;
  const row = start.project ? projects.rows[start.project.id] : undefined;
  const project = row?.project ?? null;
  const path = `${base}/projects/${start.project?.id}`;
  const wait = waitOf(start, project);
  const [asked, setAsked] = useState<Asking | null>(null);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState<{ tone: string; text: string; pay?: boolean } | null>(null);
  const [stale, setStale] = useState("");
  const running = useRef(false);
  const band = useRef<HTMLDivElement>(null);
  const alive = useRef(true);
  const asking: Asking | null = props.changes !== null && target?.kind === "changes" ? { kind: "changes", stage: target.stage, text: props.changes } : asked;

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    if (note) band.current?.focus();
  }, [note]);

  function close(sent = false) {
    setAsked(null);
    setConsent(false);
    setError("");
    if (props.changes !== null) props.onChangesClose(sent);
  }

  async function read(): Promise<Project | null> {
    const fresh = readProject(await access.client.portal<unknown>(path));
    if (fresh) projects.keep(fresh);
    return fresh;
  }

  async function send(work: Asking) {
    if (running.current) return;
    if (work.kind === "approve" && !consent) return setError("Marca la casilla para confirmar que apruebas.");
    running.current = true;
    setBusy(true);
    setError("");
    const kind: Decision = work.kind;
    const find = (from: Project | null) => from?.stages.find((stage) => stage.id === work.stage.id) ?? null;
    const done = () => {
      if (!alive.current) return;
      close(true);
      props.onTarget(null);
      setNote(
        kind === "approve"
          ? { tone: "good", text: `Aprobaste «${work.stage.name}».`, pay: (work.stage.review?.billing_cents ?? 0) > 0 }
          : kind === "changes"
            ? { tone: "good", text: "Recibimos tu lista de cambios." }
            : { tone: "good", text: work.kind === "price" && work.accept ? "Aceptaste el valor. Empezamos con los cambios." : "No aceptaste el valor. Te escribimos para ver cómo seguir." },
      );
      props.onDone();
    };
    try {
      const now = find(await read());
      if (!alive.current) return;
      if (!now || fingerprint(now) !== fingerprint(work.stage)) {
        close();
        if (now && work.kind === "changes") props.onTarget(canReview(now) ? { kind: "changes", stage: now } : null);
        return setNote({ tone: "", text: "Esta etapa cambió mientras la veías. Léela de nuevo antes de responder." });
      }
      const [action, body] =
        work.kind === "approve"
          ? ["accept", { signer_name: signer, consent: true }]
          : work.kind === "changes"
            ? ["request-changes", { text: work.text.trim() }]
            : ["change-quote", { decision: work.accept ? "accept" : "reject", amount_cents: work.stage.change_quote?.amount_cents }];
      const after = readProject(await access.client.portal<unknown>(`${base}/project-stages/${work.stage.id}/${action}`, "POST", body));
      if (after) projects.keep(after);
      done();
    } catch (failure) {
      const status = failure instanceof ApiError ? failure.status : 0;
      if (status === 401) return access.authLost();
      const now = status === 0 || status === 409 || status >= 500 ? await read().then(find, () => null) : null;
      if (!alive.current) return;
      if (now && settled(kind, work.stage, now)) return done();
      if (failure instanceof ApiError && failure.data.reason === "changed") {
        close();
        setStale(fingerprint(work.stage));
        return setNote({ tone: "", text: "Lo que revisabas cambió y hay que enviártelo de nuevo. Por ahora no se puede responder." });
      }
      if (now && fingerprint(now) !== fingerprint(work.stage)) {
        close();
        return setNote({ tone: "", text: "Esta etapa cambió mientras la veías. Léela de nuevo antes de responder." });
      }
      setError(status === 0 ? "No sabemos si tu respuesta llegó. Revisa tu conexión y vuelve a intentar." : errorText(failure));
    } finally {
      running.current = false;
      if (alive.current) setBusy(false);
    }
  }

  const silent = project !== null && pauseOf(project) === "silence";
  const due = project ? dueText(project) : null;
  const review = wait?.kind === "review" ? wait.stage : null;
  const price = wait?.kind === "price" ? wait.stage : null;
  const blocked = review !== null && stale === fingerprint(review);
  const writing = target?.kind === "changes" && target.stage.id === review?.id;
  const stepText = start.next_step && start.next_step.state !== "started" ? STEP_TEXT[start.next_step.state] : null;

  return (
    <div className="work">
      {back ? (
        <button type="button" className="back" onClick={() => props.onOpen(null)}>
          <Icon name="back" />
          Trabajos
        </button>
      ) : null}
      <header className="work-head">
        <h2>{project?.name ?? start.project?.name ?? "Tu trabajo"}</h2>
        {due ? (
          <p>
            <span className="mute">Entrega</span> <b>{due}</b>
          </p>
        ) : null}
      </header>
      {note ? (
        <div className={`band ${note.tone}`} role="status" tabIndex={-1} ref={band}>
          <span>{note.text}</span>
          {note.pay ? (
            <button type="button" className="link" onClick={props.onPayments}>
              Ver el cobro
            </button>
          ) : null}
        </div>
      ) : null}
      {props.notice ? (
        <div className="band good" role="status">
          {props.notice}
        </div>
      ) : null}
      <div className="work-body">
        <div className="work-main">
          {project?.delivery ? <Delivered access={access} path={path} delivery={project.delivery} /> : null}
          {review?.review ? (
            <section className="next" id="review" tabIndex={-1}>
              <div className="mute strong">{review.review.expires_at ? `Responde antes del ${formatDay(review.review.expires_at)}` : "Te toca responder"}</div>
              <h2>Revisa esta etapa</h2>
              <p className="strong">{review.name}</p>
              {silent ? <p className="note">El trabajo está en pausa mientras lo ves con calma. Al responder, lo retomamos y verás la fecha nueva.</p> : null}
              {review.review.report ? <p className="pre">{review.review.report}</p> : null}
              <Proofs access={access} path={path} proofs={review.review.proofs ?? []} />
              <Photos key={(review.review.photo_ids ?? []).join()} access={access} path={path} ids={review.review.photo_ids ?? []} />
              {roundText(review) ? <p className="mute small rounds">{roundText(review)}</p> : null}
              {review.review.requires_code ? <p className="note">Para aprobar esta etapa hace falta un código. Usa el enlace que te enviamos o pídelo por el chat.</p> : null}
              {writing ? (
                <p className="note human">Escribe abajo todos tus cambios en una sola lista.</p>
              ) : (
                <div className="foot">
                  <button type="button" className="soft" disabled={blocked} onClick={() => props.onTarget({ kind: "changes", stage: review })}>
                    Pedir cambios
                  </button>
                  {review.review.requires_code ? null : (
                    <button
                      type="button"
                      className="act"
                      disabled={blocked}
                      onClick={() => {
                        setNote(null);
                        setAsked({ kind: "approve", stage: review });
                      }}
                    >
                      Aprobar
                    </button>
                  )}
                </div>
              )}
            </section>
          ) : price?.change_quote ? (
            <section className="next orange">
              <div className="mute strong">Se cotiza aparte</div>
              <h2>Valor del cambio</h2>
              <p className="strong">{price.name}</p>
              {silent ? <p className="note">El trabajo está en pausa mientras decides. Al responder, lo retomamos y verás la fecha nueva.</p> : null}
              {price.change_quote.reason ? <p className="quoted">{price.change_quote.reason}</p> : null}
              <div className="num price">{fromCents(price.change_quote.amount_cents)}</div>
              <p className="mute small">Se cobra cuando apruebes la etapa.</p>
              <div className="foot">
                <button type="button" className="link" onClick={() => setAsked({ kind: "price", stage: price, accept: false })}>
                  No, gracias
                </button>
                <button type="button" className="act" onClick={() => setAsked({ kind: "price", stage: price, accept: true })}>
                  Aceptar el valor
                </button>
              </div>
            </section>
          ) : wait?.kind === "materials" ? (
            <section className="next">
              <div className="mute strong">{silent ? "En pausa mientras llegan" : "Te toca enviar"}</div>
              <h2>{wait.missing === 1 ? "Falta un material" : `Faltan ${wait.missing} materiales`}</h2>
              <p className="mute">{silent ? "Cuando nos envíes algo, retomamos el trabajo y verás la fecha nueva." : project && !project.due_on ? "Con esto podemos confirmarte la fecha de entrega." : "Con esto seguimos sin demoras."}</p>
            </section>
          ) : project && !project.delivery ? (
            <p className="now-text">{nowText(project)}</p>
          ) : null}
          {stepText ? (
            <section>
              <h3>Para arrancar</h3>
              <div className="row">
                <div className="body">
                  <b>{stepText}</b>
                  {start.next_step?.due_on ? <div className="mute small">Hasta el {formatDay(start.next_step.due_on)}</div> : null}
                </div>
                {start.next_step && start.next_step.amount_cents > 0 ? <div className="value">{fromCents(start.next_step.amount_cents)}</div> : null}
              </div>
              {needsPayment(start) && start.next_step?.payment ? <ChargeHelp payment={start.next_step.payment} provider={provider} onLeave={access.client.forgetPayment} /> : null}
              {start.next_step?.reason ? <p className="late small">{start.next_step.reason}</p> : null}
              {needsPurchaseOrder(start) ? <FileUpload access={access} path={`${base}/project-starts/${start.id}/purchase-order`} label="Orden de compra" action="Subir la orden" onDone={props.onDone} /> : null}
            </section>
          ) : null}
          <Materials access={access} base={base} start={start} open={takesMaterials(start, project)} target={target} onTarget={props.onTarget} onDone={props.onDone} />
        </div>
        {project ? <Stages project={project} /> : null}
      </div>
      {row?.failed ? <Problem message="No pudimos actualizar este trabajo." retry={projects.reload} /> : null}
      {asking ? (
        <Modal title={asking.kind === "approve" ? "¿Aprobar la etapa?" : asking.kind === "changes" ? (roundsLeft(asking.stage) === 0 ? "¿Pedir otra cotización?" : "¿Enviar los cambios?") : asking.accept ? "¿Aceptar el valor?" : "¿No aceptar el valor?"} onClose={() => (busy ? undefined : close())}>
          <p>
            <b>{asking.stage.name}</b>
            {asking.kind === "price" && asking.stage.change_quote ? ` · ${fromCents(asking.stage.change_quote.amount_cents)}` : ""}
          </p>
          {asking.kind === "approve" ? (
            <>
              <ul className="terms charges">
                {approvalLines(asking.stage).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              {signer.trim().length < 3 ? (
                <p className="note">Para aprobar necesitamos tu nombre completo. Escríbelo en tu perfil y vuelve aquí.</p>
              ) : (
                <>
                  <p className="mute small">
                    Apruebas como <b>{signer}</b>.
                  </p>
                  <label className="check small">
                    <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
                    <span>{STATEMENT}</span>
                  </label>
                </>
              )}
            </>
          ) : asking.kind === "changes" ? (
            <>
              <p className="quoted">{asking.text.trim()}</p>
              <p>{sendingText(asking.stage)}</p>
            </>
          ) : (
            <p className="mute">{asking.accept ? "Hacemos los cambios y su valor se cobra cuando apruebes la etapa." : "No hacemos esos cambios por ahora. Te escribimos para ver cómo seguir."}</p>
          )}
          {error ? (
            <p className="error" role="alert">
              {error}
            </p>
          ) : null}
          <div className="acts">
            <button type="button" className="link" disabled={busy} onClick={() => close()}>
              Volver
            </button>
            {asking.kind === "approve" && signer.trim().length < 3 ? (
              <button type="button" className="soft" onClick={props.onProfile}>
                Ir a mi perfil
              </button>
            ) : (
              <button type="button" className={asking.kind === "price" && !asking.accept ? "soft" : "act"} disabled={busy} onClick={() => void send(asking)}>
                {asking.kind === "approve" ? "Sí, aprobar" : asking.kind === "changes" ? "Enviar cambios" : asking.accept ? "Sí, aceptar" : "Sí, no aceptar"}
              </button>
            )}
          </div>
        </Modal>
      ) : null}
    </div>
  );
}

export function rowText(start: ProjectStart, project: Project | null): string {
  const wait = waitOf(start, project);
  if (wait?.kind === "review") return `Revisa «${wait.stage.name}»`;
  if (wait?.kind === "price") return "Responde el valor de un cambio";
  if (wait?.kind === "materials") return wait.missing === 1 ? "Falta 1 material" : `Faltan ${wait.missing} materiales`;
  if (start.next_step && start.next_step.state !== "started") return STEP_TEXT[start.next_step.state] ?? "En curso";
  if (!project) return "En curso";
  if (project.delivery) return `Entregado el ${formatDay(project.delivery.delivered_at)}`;
  if (project.status === "paused") return "En pausa";
  const due = dueText(project);
  return [progressText(project), due ? `Entrega: ${due.toLowerCase()}` : ""].filter(Boolean).join(" · ");
}

export default function Work(props: WorkProps) {
  const { starts, projects } = props;
  const chosen = starts.length === 1 ? starts[0] : starts.find((start) => start.id === props.open);
  if (chosen) return <Detail key={chosen.id} {...props} start={chosen} back={starts.length > 1} />;

  return (
    <div className="list">
      <section>
        <h2>Tus trabajos</h2>
        <ul>
          {starts.map((start) => {
            const project = start.project ? (projects.rows[start.project.id]?.project ?? null) : null;
            return (
              <li className="row" key={start.id}>
                <button type="button" className="body open" onClick={() => props.onOpen(start.id)}>
                  <b>{start.project?.name ?? "Trabajo por arrancar"}</b>
                  <span className="mute small">{rowText(start, project)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
