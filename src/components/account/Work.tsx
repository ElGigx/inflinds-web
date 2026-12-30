"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { checkoutTarget, webLink } from "@/lib/client/entry";
import { answerBy, approvalLines, canReview, chargeOf, chargesOnApproval, codeProblem, codeStep, codeWait, currentStage, decisionBody, dueText, fingerprint, firstCharge, isApproved, nowText, progressText, readProject, resumable, roundsLeft, roundText, secureLink, sendingText, serviceText, settled, STATEMENT, stageText, takesMaterials, waitOf, whatChanged, type Decision, type Delivery, type Project, type Proof, type Stage } from "@/lib/client/projects";
import { fitFile, fittedText, openPicture, refusalText } from "@/lib/client/images";
import { FILE_ACCEPT } from "@/lib/client/request-types";
import { clockText, featureAbsent, formatDay, parseDay, fromCents, needsPayment, needsPurchaseOrder, railLabel, STEP_TEXT, type ProjectStart, type StartPayment } from "@/lib/client/rules";
import { ApiError } from "@/lib/client/session";
import { mergePage, readProjectPage, summaryText, type ProjectSummary } from "@/lib/client/works";
import { actionError, errorText, Icon, Modal, openFile, Problem, type PanelAccess } from "./parts";

export type WriteTarget = { kind: "changes"; stage: Stage } | { kind: "code"; stage: Stage } | { kind: "material"; id: number; label: string; format: "text" | "link" | "file" };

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

interface Listed {
  base: string | null;
  rows: ProjectSummary[] | null;
  last: number;
  failed: boolean;
}

export function useProjectList(access: PanelAccess, base: string | null) {
  const [state, setState] = useState<Listed>({ base: null, rows: null, last: 1, failed: false });
  const [asked, setAsked] = useState<{ base: string | null; pages: number }>({ base: null, pages: 1 });
  const [version, setVersion] = useState(0);
  const { client, authLost } = access;
  const pages = asked.base === base ? asked.pages : 1;

  useEffect(() => {
    if (base === null) return;
    let alive = true;
    void (async () => {
      let rows: ProjectSummary[] = [];
      let last = 1;
      try {
        for (let page = 1; page <= Math.min(pages, last); page += 1) {
          const found = readProjectPage(await client.portal<unknown>(`${base}/projects?page=${page}`));
          if (!alive) return;
          if (!found) throw new Error("projects");
          rows = mergePage(rows, found.rows);
          last = found.last;
        }
        setState({ base, rows, last, failed: false });
      } catch (failure) {
        if (!alive) return;
        if (failure instanceof ApiError && failure.status === 401) return authLost();
        const absent = failure instanceof ApiError && featureAbsent(failure.status);
        setState((previous) => ({ base, rows: !absent && previous.base === base ? previous.rows : null, last: !absent && previous.base === base ? previous.last : 1, failed: !absent }));
      }
    })();
    return () => {
      alive = false;
    };
  }, [client, authLost, base, pages, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  const own = state.base === base;
  return { rows: own ? state.rows : null, loading: base !== null && !own, failed: own && state.failed, more: own && state.rows !== null && pages < state.last ? () => setAsked({ base, pages: pages + 1 }) : null, reload };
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
      {onLink && !file ? (
        <button type="button" className={linkable ? "soft" : "link"} aria-label={`Pegar enlace: ${label}`} onClick={onLink}>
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
                <FileUpload access={access} path={`${base}/project-materials/${material.id}`} label={material.label} action="Subir archivo" onDone={onDone} onLink={() => onTarget({ kind: "material", id: material.id, label: material.label, format: "file" })} />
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

function CodeNote({ stage, to, busy, onAgain }: { stage: Stage; to: string; busy: boolean; onAgain: () => void }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const code = stage.review?.code;
  if (!code) return null;
  const live = codeStep(stage, now) === "write";
  const wait = codeWait(code, now);
  const until = code.expires_at ? clockText(code.expires_at) : "";
  const cost = chargeOf(stage)?.total_cents ?? stage.review?.billing_cents ?? 0;

  return (
    <div className="note human">
      <p role="status">
        <b>{!live ? "Ese código ya no sirve." : to ? `Enviamos el código a ${to}.` : "Ya te enviamos un código."}</b>
      </p>
      {live ? <p>Escríbelo abajo. Al enviarlo apruebas la etapa{cost > 0 ? ` y se genera un cobro de ${fromCents(cost)}` : ""}.</p> : null}
      {live ? (
        <p className="mute small">
          Vence a {until.startsWith("1:") ? "la" : "las"} {until} · {code.attempts_left === 1 ? "Te queda 1 intento" : `Te quedan ${code.attempts_left} intentos`}
        </p>
      ) : null}
      {code.sends_left > 0 ? (
        <button type="button" className="soft again" disabled={busy || wait > 0} onClick={onAgain}>
          {wait > 0 ? `Otro código en ${wait} s` : "Pedir otro código"}
        </button>
      ) : (
        <p className="small">{live ? "Es el último código que podemos enviarte." : "Ya no podemos enviarte más. Escríbenos por el chat."}</p>
      )}
    </div>
  );
}

const CHANNELS: Record<string, string> = { email: "Correo", whatsapp: "WhatsApp" };

const ANSWERED: Record<Exclude<Decision, "changes">, string> = {
  approve: "Esta etapa ya se había aprobado.",
  price: "Ese valor ya se había respondido.",
};

const CODE_BLOCKED: Partial<Record<ReturnType<typeof codeStep>, string>> = {
  elsewhere: "Para aprobar esta etapa hace falta un código. Usa el enlace que te enviamos o pídelo por el chat.",
  spent: "Ya enviamos todos los códigos posibles para esta etapa. Escríbenos por el chat y seguimos.",
  nowhere: "Para aprobar hace falta un código y no tenemos a dónde enviártelo. Escríbenos por el chat.",
};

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
  onListen: (run: ((code: string) => void) | null) => void;
  onSending: (busy: boolean) => void;
  onSendError: (text: string) => void;
  onClear: (stage: Stage) => void;
  onSpare: (text: string) => void;
  more: (() => void) | null;
  listFailed: boolean;
  onListRetry: () => void;
  onPayments: () => void;
}

type Asking = { kind: "approve"; stage: Stage; code?: string } | { kind: "channel"; stage: Stage } | { kind: "price"; stage: Stage; accept: boolean } | { kind: "changes"; stage: Stage; text: string };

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
  const [note, setNote] = useState<{ tone: string; text: string; lines?: string[]; pay?: boolean } | null>(null);
  const [stale, setStale] = useState("");
  const [sentTo, setSentTo] = useState("");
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

  const find = (from: Project | null, stage: Stage) => from?.stages.find((entry) => entry.id === stage.id) ?? null;

  function tell(text: string) {
    if (asking) setError(text);
    else props.onSendError(text);
  }

  function moved(shown: Stage, now: Stage | null) {
    close();
    setNote({ tone: "", text: "Esta etapa cambió mientras la veías. Léela de nuevo antes de responder.", lines: now ? whatChanged(shown, now) : [] });
  }

  function setAside(text: string) {
    close(true);
    props.onTarget(null);
    props.onSpare(text);
    setNote({ tone: "", text: "Otra persona ya respondió esta etapa. Tu lista no se envió: sigue aquí abajo por si quieres mandarla por el chat." });
  }

  function resend(stage: Stage) {
    close();
    props.onTarget(null);
    setStale(fingerprint(stage));
    setNote({ tone: "", text: "Hicimos un cambio en esta etapa después de enviártela. Nos toca enviártela de nuevo; tú no tienes que hacer nada por ahora." });
  }

  function writeCode(stage: Stage) {
    close();
    props.onClear(stage);
    props.onTarget({ kind: "code", stage });
  }

  async function askCode(stage: Stage, channel: string) {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError("");
    props.onSendError("");
    try {
      const after = readProject(await access.client.portal<unknown>(`${base}/project-stages/${stage.id}/code`, "POST", { channel }));
      if (after) projects.keep(after);
      if (!alive.current) return;
      const now = find(after, stage);
      if (!now || fingerprint(now) !== fingerprint(stage)) {
        props.onTarget(null);
        return moved(stage, now);
      }
      setSentTo(now.review?.code?.channels.find((entry) => entry.channel === channel)?.to ?? "");
      writeCode(now);
    } catch (failure) {
      const status = failure instanceof ApiError ? failure.status : 0;
      const reason = failure instanceof ApiError ? failure.data.reason : null;
      if (status === 401) return access.authLost();
      const now = await read().then(
        (fresh) => find(fresh, stage),
        () => null,
      );
      if (!alive.current) return;
      if (reason === "changed") return resend(stage);
      if (now && fingerprint(now) !== fingerprint(stage)) {
        props.onTarget(null);
        return moved(stage, now);
      }
      if (now && reason === "cooldown" && codeStep(now) === "write") return writeCode(now);
      tell(codeProblem(reason, now?.review?.code ?? null) ?? (status === 0 ? "No sabemos si el código salió. Mira si te llegó antes de pedir otro." : errorText(failure)));
    } finally {
      running.current = false;
      if (alive.current) setBusy(false);
    }
  }

  function pickChannel(stage: Stage) {
    const channels = stage.review?.code?.channels ?? [];
    if (channels.length === 1) return void askCode(stage, channels[0].channel);
    setError("");
    setAsked({ kind: "channel", stage });
  }

  function approve(stage: Stage) {
    if (!consent) return setError("Marca la casilla para confirmar que apruebas.");
    const fresh = find(project, stage) ?? stage;
    if (fingerprint(fresh) !== fingerprint(stage)) return moved(stage, fresh);
    const step = codeStep(fresh);
    if (step === "none") return void send({ kind: "approve", stage });
    if (step === "write") return writeCode(stage);
    pickChannel(fresh);
  }

  async function send(work: Exclude<Asking, { kind: "channel" }>) {
    if (running.current) return;
    if (work.kind === "approve" && !work.code && !consent) return setError("Marca la casilla para confirmar que apruebas.");
    running.current = true;
    setBusy(true);
    setError("");
    const kind: Decision = work.kind;
    const coded = work.kind === "approve" && work.code !== undefined;
    const body = decisionBody(work.kind === "approve" ? { ...work, signer } : work);
    if (coded) {
      props.onSending(true);
      props.onSendError("");
    }
    const done = () => {
      if (!alive.current) return;
      close(true);
      if (coded) props.onClear(work.stage);
      props.onTarget(null);
      setNote(
        kind === "approve"
          ? { tone: "good", text: `Aprobaste «${work.stage.name}».`, pay: chargesOnApproval(work.stage) }
          : kind === "changes"
            ? { tone: "good", text: "Recibimos tu lista de cambios." }
            : { tone: "good", text: work.kind === "price" && work.accept ? "Aceptaste el valor. Empezamos con los cambios." : "No aceptaste el valor. Te escribimos para ver cómo seguir." },
      );
      props.onDone();
    };
    try {
      const now = find(await read(), work.stage);
      if (!alive.current) return;
      const repeated = now !== null && "version" in body && settled(kind, work.stage, now);
      if (!repeated && (!now || fingerprint(now) !== fingerprint(work.stage))) {
        if (work.kind === "changes" && now) {
          if (!canReview(now)) return setAside(work.text);
          props.onTarget({ kind: "changes", stage: now });
        }
        if (coded) props.onTarget(null);
        return moved(work.stage, now);
      }
      const action = { approve: "accept", changes: "request-changes", price: "change-quote" }[kind];
      const after = readProject(await access.client.portal<unknown>(`${base}/project-stages/${work.stage.id}/${action}`, "POST", body));
      if (after) projects.keep(after);
      done();
    } catch (failure) {
      const status = failure instanceof ApiError ? failure.status : 0;
      if (status === 401) return access.authLost();
      const reason = failure instanceof ApiError ? failure.data.reason : null;
      const refusedCode = codeProblem(reason, null) !== null;
      const now =
        status === 0 || status === 409 || status >= 500 || refusedCode
          ? await read().then(
              (fresh) => find(fresh, work.stage),
              () => null,
            )
          : null;
      if (!alive.current) return;
      if (now && settled(kind, work.stage, now)) {
        if (status !== 409) return done();
        if (work.kind === "changes") {
          setAside(work.text);
          return props.onDone();
        }
        close(true);
        props.onTarget(null);
        setNote({ tone: "", text: ANSWERED[work.kind] });
        return props.onDone();
      }
      if (reason === "changed") return resend(work.stage);
      if (now && fingerprint(now) !== fingerprint(work.stage)) {
        if (work.kind === "changes") {
          if (!canReview(now)) return setAside(work.text);
          props.onTarget({ kind: "changes", stage: now });
        }
        if (coded) props.onTarget(null);
        return moved(work.stage, now);
      }
      if (refusedCode) {
        if (coded) props.onClear(work.stage);
        return tell(codeProblem(reason, now?.review?.code ?? null) ?? errorText(failure));
      }
      tell(status === 0 ? "No sabemos si tu respuesta llegó. Revisa tu conexión y vuelve a intentar." : errorText(failure));
    } finally {
      running.current = false;
      if (coded) props.onSending(false);
      if (alive.current) setBusy(false);
    }
  }

  const listen = props.onListen;
  useEffect(() => {
    listen(target?.kind === "code" ? (code) => void send({ kind: "approve", stage: target.stage, code }) : null);
    return () => listen(null);
  });

  const silent = project !== null && resumable(project);
  const due = project ? dueText(project) : null;
  const review = wait?.kind === "review" ? wait.stage : null;
  const price = wait?.kind === "price" ? wait.stage : null;
  const blocked = review !== null && stale === fingerprint(review);
  const writing = target?.kind === "changes" && target.stage.id === review?.id;
  const coding = target?.kind === "code" && target.stage.id === review?.id;
  const step = review ? codeStep(review) : "none";
  const charge = asking?.kind === "approve" ? chargeOf(asking.stage) : null;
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
          <div className="told">
            {note.text}
            {note.lines?.length ? (
              <ul>
                {note.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            ) : null}
          </div>
          {note.pay ? (
            <button type="button" className="link" onClick={props.onPayments}>
              Ver el cobro
            </button>
          ) : null}
        </div>
      ) : null}
      <div className="work-body">
        <div className="work-main">
          {project?.delivery ? <Delivered access={access} path={path} delivery={project.delivery} /> : null}
          {review?.review ? (
            <section className="next" id="review" tabIndex={-1}>
              <div className="mute strong">{answerBy(review.review)}</div>
              <h2>Revisa esta etapa</h2>
              <p className="strong">{review.name}</p>
              {silent ? <p className="note">El trabajo está en pausa mientras lo ves con calma. Al responder, lo retomamos y verás la fecha nueva.</p> : null}
              {review.review.report ? <p className="pre">{review.review.report}</p> : null}
              <Proofs access={access} path={path} proofs={review.review.proofs ?? []} />
              <Photos key={(review.review.photo_ids ?? []).join()} access={access} path={path} ids={review.review.photo_ids ?? []} />
              {roundText(review) ? <p className="mute small rounds">{roundText(review)}</p> : null}
              {CODE_BLOCKED[step] && !coding ? <p className="note">{CODE_BLOCKED[step]}</p> : null}
              {coding ? (
                <CodeNote stage={review} to={sentTo} busy={busy} onAgain={() => pickChannel(review)} />
              ) : writing ? (
                <p className="note human">Escribe abajo todos tus cambios en una sola lista.</p>
              ) : (
                <div className="foot">
                  <button type="button" className="soft" disabled={blocked} onClick={() => props.onTarget({ kind: "changes", stage: review })}>
                    Pedir cambios
                  </button>
                  {CODE_BLOCKED[step] ? null : (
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
              {start.next_step?.reason ? <p className={start.next_step.state === "purchase_order_rejected" || (parseDay(start.next_step.due_on)?.getTime() ?? Infinity) < new Date().setHours(0, 0, 0, 0) ? "late small" : "small strong"}>{start.next_step.reason}</p> : null}
              {needsPurchaseOrder(start) ? <FileUpload access={access} path={`${base}/project-starts/${start.id}/purchase-order`} label="Orden de compra" action="Subir la orden" onDone={props.onDone} /> : null}
            </section>
          ) : null}
          <Materials access={access} base={base} start={start} open={takesMaterials(start, project)} target={target} onTarget={props.onTarget} onDone={props.onDone} />
        </div>
        {project ? <Stages project={project} /> : null}
      </div>
      {row?.failed ? <Problem message="No pudimos actualizar este trabajo." retry={projects.reload} /> : null}
      {asking ? (
        <Modal key={asking.kind} title={asking.kind === "approve" ? "¿Aprobar la etapa?" : asking.kind === "channel" ? "¿Dónde lo recibes?" : asking.kind === "changes" ? (roundsLeft(asking.stage) === 0 ? "¿Pedir otra cotización?" : "¿Enviar los cambios?") : asking.accept ? "¿Aceptar el valor?" : "¿No aceptar el valor?"} onClose={() => (busy ? undefined : close())}>
          <p>
            <b>{asking.stage.name}</b>
            {asking.kind === "price" && asking.stage.change_quote ? ` · ${fromCents(asking.stage.change_quote.amount_cents)}` : ""}
          </p>
          {asking.kind === "approve" ? (
            <>
              {charge && charge.total_cents > 0 ? (
                <dl className="terms bill">
                  <div className="total">
                    <dt>Se cobra al aprobar</dt>
                    <dd>{fromCents(charge.total_cents)}</dd>
                  </div>
                  {charge.lines.length > 1 || charge.lines[0]?.kind === "extra"
                    ? charge.lines.map((line, index) => (
                        <div key={`${index}-${line.name}`}>
                          <dt>{line.kind === "stage" ? `Etapa ${line.name}` : line.name}</dt>
                          <dd>{fromCents(line.amount_cents)}</dd>
                        </div>
                      ))
                    : null}
                </dl>
              ) : null}
              {approvalLines(asking.stage).length > 0 ? (
                <ul className="terms charges">
                  {approvalLines(asking.stage).map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
              ) : null}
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
          ) : asking.kind === "channel" ? (
            <div className="replies">
              {(asking.stage.review?.code?.channels ?? []).map((entry) => (
                <button type="button" className="reply" key={entry.channel} disabled={busy} onClick={() => void askCode(asking.stage, entry.channel)}>
                  <b>{CHANNELS[entry.channel] ?? entry.channel}</b>
                  <small>{entry.to}</small>
                </button>
              ))}
            </div>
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
            ) : asking.kind === "channel" ? null : asking.kind === "approve" ? (
              <button type="button" className="act" disabled={busy} onClick={() => approve(asking.stage)}>
                {{ write: "Escribir el código", send: "Recibir el código", choose: "Pedir el código" }[step as string] ?? "Sí, aprobar"}
              </button>
            ) : (
              <button type="button" className={asking.kind === "price" && !asking.accept ? "soft" : "act"} disabled={busy} onClick={() => void send(asking)}>
                {asking.kind === "changes" ? "Enviar cambios" : asking.accept ? "Sí, aceptar" : "Sí, no aceptar"}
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
  if (!project) return start.summary ? summaryText(start.summary) : "En curso";
  if (project.delivery) return `Entregado el ${formatDay(project.delivery.delivered_at)}`;
  if (project.status === "paused") return "En pausa";
  if (project.status === "cancelled") return "Cancelado";
  const due = dueText(project);
  return [progressText(project), due ? `Entrega: ${due.toLowerCase()}` : ""].filter(Boolean).join(" · ");
}

export default function Work(props: WorkProps) {
  const { starts, projects } = props;
  const chosen = starts.length === 1 ? starts[0] : starts.find((start) => start.id === props.open);
  if (chosen) return <Detail key={chosen.id} {...props} start={chosen} back={starts.length > 1} />;
  const waits = (start: ProjectStart) => start.summary?.waiting_for_you === true || waitOf(start, start.project ? (projects.rows[start.project.id]?.project ?? null) : null) !== null;
  const sorted = [...starts.filter(waits), ...starts.filter((start) => !waits(start))];

  return (
    <div className="list">
      <section>
        <h2>Tus trabajos</h2>
        <ul>
          {sorted.map((start) => {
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
        {props.more ? (
          <button type="button" className="soft" onClick={props.more}>
            Ver más trabajos
          </button>
        ) : null}
        {props.listFailed ? <Problem message="No pudimos cargar todos tus trabajos." retry={props.onListRetry} /> : null}
      </section>
    </div>
  );
}
