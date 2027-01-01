"use client";

import { useState, type FormEvent } from "react";
import {
  certificateBody,
  certificateProblem,
  costLine,
  missingField,
  byExpiry,
  certificateViews,
  draftOf,
  expiryLine,
  matchCertificates,
  roomLeft,
  roomUsed,
  sameCertificate,
  shortDay,
  statusOf,
  uploadProblem,
  type Certificate,
  type CertificatePage,
  type Company,
  type Draft,
  type Dues,
  type FileRoom,
  type Permit,
} from "@/lib/client/certificates";
import { ApiError } from "@/lib/client/session";
import CertificateBatch from "./CertificateBatch";
import { More, Icon, Loading, useResource, type PanelAccess } from "./parts";
import ViewHead from "./ViewHead";
import { Back, RecordHead, useFrame, Failed, failureLine, Split, useWide } from "./work-shared";

interface Props {
  access: PanelAccess;
  base: string;
  page: { data: CertificatePage | null; error: ApiError | null; reload: () => void };
  dues: Dues | null;
  companies: Company[];
  item: number | "new" | null;
  onItem: (item: number | "new" | null) => void;
  view: string;
  onView: (view: string) => void;
  editing: boolean;
  onEditing: (editing: boolean) => void;
  text: string;
  onClear: () => void;
  onChanged: () => void;
}

const STATES = { valid: "Vigente", expiring: "Por vencer", expired: "Vencido" } as const;
const ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp";
const STEPS = ["Quién y qué", "Fechas y archivo", "Revisión"];

function today(): string {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, "0")).join("-");
}

function formData(values: Record<string, string | number | null>, file: File): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value === null ? "" : String(value));
  data.set("file", file);
  return data;
}

function Sending({ share }: { share: number }) {
  return (
    <div className="sending" role="status">
      <progress max={100} value={share} aria-label="Subiendo el documento" />
      <span className="small">{share < 100 ? `Subiendo ${share} %` : "Guardando…"}</span>
    </div>
  );
}

function Who({ draft, set, companies, courses }: { draft: Draft; set: (patch: Partial<Draft>) => void; companies: Company[]; courses: string[] }) {
  return (
    <>
      <label>
        Número de documento
        <input value={draft.document_number} maxLength={50} autoComplete="off" onChange={(event) => set({ document_number: event.target.value })} />
      </label>
      <label>
        Nombre de la persona
        <input value={draft.recipient_name} maxLength={255} autoComplete="off" onChange={(event) => set({ recipient_name: event.target.value })} />
      </label>
      <label>
        Certificación
        <input value={draft.achievement_name} maxLength={255} autoComplete="off" list="courses" onChange={(event) => set({ achievement_name: event.target.value })} />
        <datalist id="courses">
          {courses.map((course) => (
            <option key={course} value={course} />
          ))}
        </datalist>
      </label>
      <label>
        Empresa emisora
        <select value={draft.issuer_id} onChange={(event) => set({ issuer_id: event.target.value })}>
          <option value="">Sin empresa</option>
          {companies.map((company) => (
            <option key={company.id} value={company.id}>
              {company.name}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}

function Dates({ draft, set }: { draft: Draft; set: (patch: Partial<Draft>) => void }) {
  return (
    <div className="two">
      <label>
        Expedición
        <input type="date" value={draft.issued_at} onChange={(event) => set({ issued_at: event.target.value })} />
      </label>
      <label>
        Vencimiento
        <input type="date" value={draft.expires_at} min={draft.issued_at} onChange={(event) => set({ expires_at: event.target.value })} />
      </label>
    </div>
  );
}

function FileField({ file, onFile, room }: { file: File | null; onFile: (file: File | null) => void; room: FileRoom | undefined }) {
  const left = roomLeft(room);
  return (
    <div className="file-field">
      <label>
        Documento (PDF o foto)
        <input type="file" accept={ACCEPT} onChange={(event) => onFile(event.target.files?.[0] ?? null)} />
      </label>
      {file ? (
        <p className="small">
          Elegido: <b>{file.name}</b>
        </p>
      ) : null}
      {left ? <p className="mute small">{left}</p> : null}
    </div>
  );
}

function NewCertificate({ access, base, page, companies, courses, onDone, onCancel, onMany }: { access: PanelAccess; base: string; page: CertificatePage; companies: Company[]; courses: string[]; onDone: (id: number) => void; onCancel: () => void; onMany: () => void }) {
  const mayUpload = Boolean(page.can?.upload);
  const mayIssue = Boolean(page.can?.create);
  const [draft, setDraft] = useState(() => draftOf(null, today(), mayUpload ? "uploaded" : "issued"));
  const [file, setFile] = useState<File | null>(null);
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [share, setShare] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [unsure, setUnsure] = useState(false);
  const [duplicate, setDuplicate] = useState(false);
  const [requestId] = useState(() => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`);
  const set = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }));
  const uploading = draft.source === "uploaded";

  function next() {
    if (step === 0) {
      const missing = certificateProblem({ ...draft, issued_at: draft.issued_at || today(), expires_at: "" });
      if (missing) return setError(missing);
    }
    if (step === 1) {
      const wrong = certificateProblem(draft) ?? missingField(draft, page.issuing) ?? (uploading ? (file ? uploadProblem(file, page.issuing?.max_file_bytes) : "Elige el documento.") : null);
      if (wrong) return setError(wrong);
    }
    setError("");
    setStep(step + 1);
  }

  async function issue() {
    setBusy(true);
    setError("");
    try {
      if (unsure) {
        const rows = await access.client.portal<CertificatePage>(`${base}/certificates?document_number=${encodeURIComponent(draft.document_number.trim())}`);
        const saved = sameCertificate(rows.data, draft);
        if (saved) return onDone(saved.id);
      }
      const values = { ...certificateBody(draft), source: draft.source, client_request_id: requestId };
      let saved: Certificate;
      if (uploading && file) {
        setShare(0);
        const sent = formData(values, file);
        if (duplicate) sent.set("confirm_duplicate", "1");
        saved = await access.client.upload<Certificate>(`${base}/certificates`, sent, setShare);
      } else saved = await access.client.portal<Certificate>(`${base}/certificates`, "POST", values);
      onDone(saved.id);
    } catch (failure) {
      const uncharged = failure instanceof ApiError && failure.data.code === "charge_not_recorded";
      const lost = !uncharged && failure instanceof ApiError && (failure.status === 0 || failure.status >= 500);
      setUnsure(lost);
      setDuplicate(failure instanceof ApiError && failure.data.code === "duplicate_file");
      setError(lost ? `${failureLine(access, failure)} Lo que escribiste sigue aquí; antes de enviarlo otra vez revisamos si quedó guardado.` : uncharged ? "No pudimos registrar el cobro y no se creó nada. Intenta de nuevo." : failureLine(access, failure));
      setBusy(false);
      setShare(null);
    }
  }

  const summary: [string, string][] = [
    ["Documento", draft.document_number],
    ["Persona", draft.recipient_name],
    ["Certificación", draft.achievement_name],
    ["Empresa emisora", companies.find((company) => String(company.id) === draft.issuer_id)?.name ?? "Sin empresa"],
    ["Expedición", shortDay(draft.issued_at)],
    ["Vencimiento", shortDay(draft.expires_at) || "Sin vencimiento"],
    ["Archivo", uploading ? (file?.name ?? "") : "Se genera al emitirlo"],
  ];

  return (
    <form
      className="form work-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        if (step < 2) next();
        else void issue();
      }}
    >
      <h2>Nuevo certificado</h2>
      <p className="mute small">
        Paso {step + 1} de 3 · {STEPS[step]}
      </p>
      {step === 0 && mayUpload ? (
        <button type="button" className="link" onClick={onMany}>
          Subir varios a la vez
        </button>
      ) : null}
      {step === 0 ? <Who draft={draft} set={set} companies={companies} courses={courses} /> : null}
      {step === 1 ? (
        <>
          {mayUpload && mayIssue ? (
            <fieldset>
              <legend>El documento</legend>
              <div className="choices">
                {(
                  [
                    ["uploaded", "Ya lo tengo"],
                    ["issued", "Generarlo aquí"],
                  ] as const
                ).map(([key, label]) => (
                  <label className="choice" key={key}>
                    <input type="radio" name="source" checked={draft.source === key} onChange={() => set({ source: key })} />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}
          <Dates draft={draft} set={set} />
          {uploading ? <FileField file={file} onFile={(chosen) => { setFile(chosen); setError(""); }} room={page.storage} /> : null}
          {!mayUpload && page.reason ? <p className="mute small">{page.reason}</p> : null}
        </>
      ) : null}
      {step === 2 ? (
        <>
          <dl className="facts">
            {summary.map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          {costLine(page.issuing) ? <p className="note">{costLine(page.issuing)}</p> : null}
        </>
      ) : null}
      {share === null ? null : <Sending share={share} />}
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="links">
        <button type="submit" className="act" disabled={busy}>
          {step < 2 ? "Seguir" : duplicate ? "Es otro certificado: emitirlo" : "Emitir certificado"}
        </button>
        <button type="button" className="link" disabled={busy} onClick={() => (step === 0 ? onCancel() : (setError(""), setStep(step - 1)))}>
          {step === 0 ? "Cancelar" : "Atrás"}
        </button>
      </div>
    </form>
  );
}

function EditCertificate({ access, base, row, companies, courses, mode, mayUpload, room, onDone, onCancel }: { access: PanelAccess; base: string; row: Certificate; companies: Company[]; courses: string[]; mode: "edit" | "renew"; mayUpload: boolean; room: FileRoom | undefined; onDone: () => void; onCancel: () => void }) {
  const [draft, setDraft] = useState(() => draftOf(row, today()));
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [share, setShare] = useState<number | null>(null);
  const [error, setError] = useState("");
  const set = (patch: Partial<Draft>) => setDraft((current) => ({ ...current, ...patch }));

  async function save(event: FormEvent) {
    event.preventDefault();
    const wrong = certificateProblem(draft) ?? (file ? uploadProblem(file) : null) ?? (mode === "renew" && (!draft.expires_at || draft.expires_at === row.expires_at?.slice(0, 10)) ? "Escribe la nueva fecha de vencimiento." : null);
    if (wrong) return setError(wrong);
    setBusy(true);
    setError("");
    const path = `${base}/certificates/${row.id}`;
    try {
      if (file) {
        setShare(0);
        await access.client.upload(path, formData({ ...certificateBody(draft), _method: "PATCH" }, file), setShare);
      } else await access.client.portal(path, "PATCH", certificateBody(draft));
      onDone();
    } catch (failure) {
      setError(failureLine(access, failure));
      setBusy(false);
      setShare(null);
    }
  }

  return (
    <form className="form work-form" noValidate onSubmit={(event) => void save(event)}>
      <h2>{mode === "renew" ? "Renovar certificado" : "Editar certificado"}</h2>
      {mode === "renew" ? (
        <>
          <p>
            <b>{row.recipient_name}</b>
            <br />
            <span className="mute">{row.achievement_name}</span>
          </p>
          <label>
            Nuevo vencimiento
            <input type="date" value={draft.expires_at} min={draft.issued_at} onChange={(event) => set({ expires_at: event.target.value })} />
          </label>
        </>
      ) : (
        <>
          <Who draft={draft} set={set} companies={companies} courses={courses} />
          <Dates draft={draft} set={set} />
          {row.source === "uploaded" && mayUpload ? <FileField file={file} onFile={setFile} room={room} /> : null}
        </>
      )}
      {share === null ? null : <Sending share={share} />}
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="links">
        <button type="submit" className="act" disabled={busy}>
          Guardar
        </button>
        <button type="button" className="link" disabled={busy} onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  );
}

function Detail({ access, base, id, dues, companies, courses, room, editing, onEditing, onItem, onChanged }: { access: PanelAccess; base: string; id: number; dues: Dues | null; companies: Company[]; courses: string[]; room: FileRoom | undefined; editing: boolean; onEditing: (editing: boolean) => void; onItem: Props["onItem"]; onChanged: () => void }) {
  const found = useResource<Certificate & Permit>(access, `${base}/certificates/${id}`);
  const [mode, setMode] = useState<"edit" | "renew">("edit");
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const row = found.data;
  const { desk, talking } = useFrame();
  const tucked = desk && talking;
  const back = <Back label="Certificados" onClick={() => onItem(null)} />;

  if (found.error)
    return (
      <>
        {back}
        <Failed error={found.error} retry={found.reload} />
      </>
    );
  if (!row) return <Loading />;
  if (editing && row.can?.edit)
    return (
      <EditCertificate
        access={access}
        base={base}
        row={row}
        companies={companies}
        courses={courses}
        mode={mode}
        mayUpload={Boolean(row.can.upload)}
        room={room}
        onCancel={() => onEditing(false)}
        onDone={() => {
          onEditing(false);
          found.reload();
          onChanged();
        }}
      />
    );

  const status = statusOf(row.id, dues);
  const state = expiryLine(row.expires_at, status);
  const edit = (next: "edit" | "renew") => {
    setMode(next);
    onEditing(true);
  };
  const generate = async () => {
    setBusy(true);
    setNote(null);
    try {
      await access.client.portal(`${base}/certificates/${row.id}/render`, "POST", {});
      found.reload();
    } catch (failure) {
      setNote({ ok: false, text: failureLine(access, failure) });
    } finally {
      setBusy(false);
    }
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(row.access_code ?? "");
      setNote({ ok: true, text: "Código copiado." });
    } catch {
      setNote({ ok: false, text: "No se pudo copiar. Mantén presionado el código." });
    }
  };
  const facts: [string, string][] = [
    ["Documento", row.document_number],
    ["Certificación", row.achievement_name],
    ["Empresa emisora", row.issuer?.name ?? "Sin empresa"],
    ["Expedición", shortDay(row.issued_at)],
  ];

  const actions = (
    <div className="links">
      {row.file_url ? (
        <a className="act" href={row.file_url} target="_blank" rel="noopener noreferrer">
          Abrir documento
        </a>
      ) : row.source === "issued" && row.can?.edit ? (
        <button type="button" className="act" disabled={busy} onClick={() => void generate()}>
          Generar PDF
        </button>
      ) : null}
      {row.can?.edit ? (
        <>
          <button type="button" className="soft" onClick={() => edit("renew")}>
            Renovar
          </button>
          <button type="button" className="link" onClick={() => edit("edit")}>
            Editar
          </button>
        </>
      ) : null}
    </div>
  );

  return (
    <>
      {back}
      <RecordHead title={row.recipient_name}>
        {tucked ? <More label="Más del certificado">{(close) => <div onClick={close}>{actions}</div>}</More> : null}
      </RecordHead>
      <p className={state.late ? "late" : state.strong ? "strong" : "mute"}>
        {STATES[status]} · {state.text}
      </p>
      <dl className="facts">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      {row.access_code ? (
        <div className="code-line">
          <span>
            <span className="mute small">Código de consulta</span>
            <b>{row.access_code}</b>
          </span>
          <button type="button" className="soft" onClick={() => void copy()}>
            Copiar
          </button>
        </div>
      ) : null}
      {!row.file_url ? <p className="mute">{row.source === "issued" ? "El certificado quedó guardado, pero todavía no tiene PDF." : "Todavía no tiene documento."}</p> : null}
      {note ? (
        <p className={note.ok ? "ok" : "error"} role={note.ok ? "status" : "alert"}>
          {note.text}
        </p>
      ) : null}
      {tucked ? null : actions}
    </>
  );
}

export default function Certificates({ access, base, page: found, dues, companies, item, onItem, view, onView, editing, onEditing, text, onClear, onChanged }: Props) {
  const wide = useWide();
  const [many, setMany] = useState(false);
  const page = found.data;
  if (found.error) return <Failed error={found.error} retry={found.reload} />;
  if (!page) return <Loading />;

  const courses = [...new Set(page.data.map((row) => row.achievement_name))].slice(0, 30);
  const rows = byExpiry(matchCertificates(view ? page.data.filter((row) => statusOf(row.id, dues) === view) : page.data, text), view);
  const mayAdd = Boolean(page.can?.create || page.can?.upload);

  if (many && page.can?.upload)
    return (
      <div className="list">
        <CertificateBatch
          access={access}
          base={base}
          page={page}
          companies={companies}
          today={today()}
          onChanged={onChanged}
          onClose={() => {
            setMany(false);
            onItem(null);
          }}
        />
      </div>
    );

  if (item === "new" && mayAdd)
    return (
      <div className="list">
        <NewCertificate
          access={access}
          base={base}
          page={page}
          companies={companies}
          courses={courses}
          onMany={() => setMany(true)}
          onCancel={() => onItem(null)}
          onDone={(id) => {
            onChanged();
            onItem(id);
          }}
        />
      </div>
    );

  const shown = typeof item === "number" ? item : wide ? (rows[0]?.id ?? null) : null;
  const room = roomUsed(page.storage);

  return (
    <>
      {page.reason ? <p className="band">{page.reason}</p> : null}
      <Split
        open={typeof item === "number"}
        list={
          <>
            <ViewHead title="Certificados" views={certificateViews(page.counts)} view={view} onView={onView} />
            {page.can?.upload ? (
              <button type="button" className="link" onClick={() => setMany(true)}>
                Subir varios
              </button>
            ) : null}
            {text.trim() ? (
              <button type="button" className="chip-off" onClick={onClear}>
                «{text.trim()}»
                <Icon name="close" />
                <span className="sr">Quitar búsqueda</span>
              </button>
            ) : null}
            {rows.length === 0 ? (
              <p className="mute">{text.trim() ? "No hay certificados con esa búsqueda." : view ? "No hay certificados en esta vista." : "Todavía no tienes certificados."}</p>
            ) : (
              <ul className="cards">
                {rows.map((row) => {
                  const state = expiryLine(row.expires_at, statusOf(row.id, dues));
                  return (
                    <li key={row.id}>
                      <button type="button" className="row-link" aria-current={shown === row.id ? "true" : undefined} onClick={() => onItem(row.id)}>
                        <span className="body">
                          <b className="clip">{row.recipient_name}</b>
                          <span className="small clip">
                            <span className={state.late ? "late" : state.strong ? "strong" : "mute"}>{state.text}</span>
                            <span className="mute">{[row.achievement_name, row.issuer?.name].filter(Boolean).map((part) => ` · ${part}`).join("")}</span>
                          </span>
                        </span>
                        <Icon name="next" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {room ? (
              <div className="room">
                {room.share === null ? null : <progress max={100} value={room.share} aria-label="Espacio usado para archivos" />}
                <p className="mute small">{room.text}</p>
              </div>
            ) : null}
          </>
        }
        detail={shown === null ? null : <Detail key={shown} access={access} base={base} id={shown} dues={dues} companies={companies} courses={courses} room={page.storage} editing={editing} onEditing={onEditing} onItem={onItem} onChanged={onChanged} />}
      />
    </>
  );
}
