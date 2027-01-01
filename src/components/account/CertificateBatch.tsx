"use client";

import { useRef, useState, type ReactNode } from "react";
import { applyShared, batchCost, BATCH_LIMIT, confirmDuplicate, editable, failureKind, judge, newRow, pasteSheet, roomProblem, rowProblem, sendable, settle, sheetText, unsent, type BatchRow, type Dropped, type Level, type Shared } from "@/lib/client/certificate-batch";
import { roomLeft, shortDay, type CertificatePage, type Company } from "@/lib/client/certificates";
import { ApiError } from "@/lib/client/session";
import type { PanelAccess } from "./parts";
import { failureLine } from "./work-shared";

const GROUPS: [Level, string][] = [["error", "Con error"], ["warn", "Con aviso"], ["ready", "Listas"]];
const ACCEPT = ".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp";
const requestKey = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
const credits = (amount: number) => `${amount} ${amount === 1 ? "crédito" : "créditos"}`;
const count = (amount: number) => `${amount} ${amount === 1 ? "certificado" : "certificados"}`;

function Issuer({ value, companies, onChange }: { value: string; companies: Company[]; onChange: (value: string) => void }) {
  return (
    <label>
      Empresa emisora
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">Sin empresa</option>
        {companies.map((company) => (
          <option key={company.id} value={company.id}>
            {company.name}
          </option>
        ))}
      </select>
    </label>
  );
}

function Field({ label, value, type = "text", onChange }: { label: string; value: string; type?: "text" | "date"; onChange: (value: string) => void }) {
  return (
    <label>
      {label}
      <input type={type} value={value} maxLength={type === "text" ? 255 : undefined} autoComplete="off" onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

function Summary({ row, reason, children }: { row: BatchRow; reason?: string; children?: ReactNode }) {
  return (
    <span className="body">
      <b className="clip">{row.recipient_name || row.file.name}</b>
      <span className="mute small">{[row.document_number, row.achievement_name, row.issued_at ? `Expedido ${shortDay(row.issued_at)}` : "", row.expires_at ? `Vence ${shortDay(row.expires_at)}` : "Sin vencimiento"].filter(Boolean).join(" · ")}</span>
      <span className="mute small clip">{row.file.name}</span>
      {reason ? <span className="small strong">{reason}</span> : null}
      {children}
    </span>
  );
}

export default function CertificateBatch({ access, base, page, companies, today, onChanged, onClose }: { access: PanelAccess; base: string; page: CertificatePage; companies: Company[]; today: string; onChanged: () => void; onClose: () => void }) {
  const [rows, setRows] = useState<BatchRow[]>([]);
  const [shared, setShared] = useState<Shared>({ issued_at: today });
  const [sheet, setSheet] = useState("");
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [note, setNote] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const sending = useRef(false);
  const [saved, setSaved] = useState(() => page.data);
  const [dropped, setDropped] = useState<Dropped[]>([]);
  const verdicts = judge(rows, saved, page.issuing);
  const pending = sendable(verdicts);
  const done = rows.length - unsent(rows).length;
  const left = unsent(rows).length - pending.length;
  const total = batchCost(pending, page.issuing);
  const full = roomProblem(pending, page.storage);
  const room = roomLeft(page.storage);

  const patch = (key: string, change: Partial<BatchRow>) => setRows((current) => current.map((row) => (row.key === key ? { ...row, ...change } : row)));
  const edit = (key: string, change: Partial<BatchRow>) => setRows((current) => current.map((row) => (row.key === key ? settle(row, { ...change, state: "ready", error: "", duplicate: false, confirm: false, warn: "", another: false }) : row)));

  function choose(files: FileList | null) {
    const chosen = Array.from(files ?? []);
    if (!chosen.length) return;
    const space = BATCH_LIMIT - rows.length;
    setRows(rows.concat(chosen.slice(0, space).map((file) => newRow(file, requestKey(), today))));
    setNote(chosen.length > space ? `Van hasta ${BATCH_LIMIT} por tanda. Quedaron por fuera ${chosen.length - space}.` : "");
  }

  function fill(text: string) {
    const result = pasteSheet(rows, text, companies);
    setRows(result.rows);
    setDropped(result.dropped);
    setNote(`Se llenaron ${result.filled} de ${rows.length}.${result.dropped.length ? ` Filas de la hoja sin usar: ${result.dropped.length}.` : ""}${result.badDates ? ` Fechas que no se entendieron: ${result.badDates}.` : ""}`);
  }

  async function load(chosen: File | undefined) {
    if (!chosen) return;
    const text = sheetText(await chosen.arrayBuffer());
    setSheet(text);
    fill(text);
  }

  async function toReview() {
    setBusy(true);
    setNote("");
    try {
      const fresh = await access.client.portal<CertificatePage>(`${base}/certificates`);
      setSaved(fresh.data);
      setOpen(null);
      setReview(true);
    } catch (failure) {
      setNote(`${failureLine(access, failure)} Para revisar necesitamos ver lo que ya está guardado.`);
    } finally {
      setBusy(false);
    }
  }

  function fix() {
    const waiting = unsent(rows);
    setSent(false);
    setReview(false);
    setDropped([]);
    setRows(waiting);
    setNote(waiting.some((row) => !editable(row)) ? "Los que están sin confirmar no se pueden cambiar: reinténtalos tal como están." : "");
  }

  async function send() {
    if (sending.current || full) return;
    sending.current = true;
    setBusy(true);
    setNote("");
    setSent(true);
    let made = 0;
    for (const row of pending) {
      patch(row.key, { state: "sending", error: "" });
      const data = new FormData();
      const values = { document_number: row.document_number.trim(), recipient_name: row.recipient_name.trim(), achievement_name: row.achievement_name.trim(), issuer_id: row.issuer_id, issued_at: row.issued_at, expires_at: row.expires_at, source: "uploaded", client_request_id: row.key };
      for (const [name, value] of Object.entries(values)) data.set(name, value);
      data.set("file", row.file);
      if (row.confirm || row.another) data.set("confirm_duplicate", "1");
      try {
        await access.client.upload(`${base}/certificates`, data, () => {});
        made += 1;
        patch(row.key, { state: "done" });
      } catch (failure) {
        const known = failure instanceof ApiError ? failure : null;
        const kind = failureKind(known?.status ?? 0, known?.data.code);
        const told = typeof known?.data.message === "string" && known.status < 500 && known.status !== 401 && known.status !== 429 ? known.data.message : failureLine(access, failure);
        patch(row.key, { state: kind.state, duplicate: known?.data.code === "duplicate_file", error: kind.state === "unsure" ? "No sabemos si quedó guardado. Reintenta: no se crea ni se cobra dos veces." : told });
        if (kind.stop) {
          setNote(`Paramos en ${row.file.name}. ${told}`);
          break;
        }
      }
    }
    if (made) onChanged();
    sending.current = false;
    setBusy(false);
  }

  function another() {
    setRows([]);
    setDropped([]);
    setSheet("");
    setReview(false);
    setSent(false);
    setNote("");
    setOpen(null);
  }

  const status = (row: BatchRow) => ({ ready: "Pendiente", sending: "Subiendo…", done: "Emitido", failed: "Falló", unsure: "Sin confirmar" })[row.state];

  return (
    <div className="form work-form batch">
      <h2>Subir varios</h2>
      <p className="mute small">
        Hasta {BATCH_LIMIT} archivos por tanda, PDF o foto.{room ? ` ${room}.` : ""}
      </p>
      {!review && !sent ? (
        <>
          <label>
            Archivos
            <input type="file" multiple accept={ACCEPT} onChange={(event) => { choose(event.target.files); event.target.value = ""; }} />
          </label>
          {rows.length ? (
            <>
              <details>
                <summary>Datos para todos</summary>
                <div className="form">
                  <Field label="Certificación" value={shared.achievement_name ?? ""} onChange={(achievement_name) => setShared({ ...shared, achievement_name })} />
                  <Issuer value={shared.issuer_id ?? ""} companies={companies} onChange={(issuer_id) => setShared({ ...shared, issuer_id })} />
                  <div className="two">
                    <Field label="Expedición" type="date" value={shared.issued_at ?? ""} onChange={(issued_at) => setShared({ ...shared, issued_at })} />
                    <Field label="Vencimiento" type="date" value={shared.expires_at ?? ""} onChange={(expires_at) => setShared({ ...shared, expires_at })} />
                  </div>
                  <button type="button" className="soft" onClick={() => { setRows(applyShared(rows, shared)); setNote("Datos puestos en todos."); }}>
                    Aplicar a todos
                  </button>
                </div>
              </details>
              <details>
                <summary>Pegar desde una hoja</summary>
                <div className="form">
                  <label>
                    Archivo de la hoja (CSV)
                    <input type="file" accept=".csv,.tsv,.txt,text/csv,text/plain" onChange={(event) => { void load(event.target.files?.[0]); event.target.value = ""; }} />
                  </label>
                  <label>
                    O pégala aquí
                    <textarea rows={4} value={sheet} onChange={(event) => setSheet(event.target.value)} />
                  </label>
                  <p className="mute small">Columnas: archivo, documento, nombre, certificación, expedición, vencimiento y empresa. Sin la columna de archivo, las filas van en el orden de los archivos.</p>
                  <button type="button" className="soft" disabled={!sheet.trim()} onClick={() => fill(sheet)}>
                    Llenar
                  </button>
                </div>
              </details>
              <ul className="cards">
                {rows.map((row) => (
                  <li key={row.key}>
                    <button type="button" className="row-link" aria-expanded={open === row.key} onClick={() => setOpen(open === row.key ? null : row.key)}>
                      <span className="body">
                        <b className="clip">{row.recipient_name || row.file.name}</b>
                        <span className="small clip">
                          {rowProblem(row, page.issuing) ? <span className="strong">Por corregir</span> : <span className="mute">{[row.document_number, row.expires_at ? `Vence ${shortDay(row.expires_at)}` : "Sin vencimiento"].join(" · ")}</span>}
                          {verdicts.some((verdict) => verdict.row.key === row.key && verdict.repeat) ? <span className="strong"> · Repetido</span> : null}
                        </span>
                      </span>
                    </button>
                    {open === row.key && !editable(row) ? <p className="mute small">Sin confirmar: se reintenta tal como está, para no crearlo dos veces.</p> : null}
                    {open === row.key && editable(row) ? (
                      <div className="form batch-row">
                        <p className="mute small">{row.file.name}</p>
                        {rowProblem(row, page.issuing) ? <p className="small strong">{rowProblem(row, page.issuing)}</p> : null}
                        <Field label="Número de documento" value={row.document_number} onChange={(document_number) => edit(row.key, { document_number })} />
                        <Field label="Nombre de la persona" value={row.recipient_name} onChange={(recipient_name) => edit(row.key, { recipient_name })} />
                        <Field label="Certificación" value={row.achievement_name} onChange={(achievement_name) => edit(row.key, { achievement_name })} />
                        <Issuer value={row.issuer_id} companies={companies} onChange={(issuer_id) => edit(row.key, { issuer_id })} />
                        <div className="two">
                          <Field label="Expedición" type="date" value={row.issued_at} onChange={(issued_at) => edit(row.key, { issued_at })} />
                          <Field label="Vencimiento" type="date" value={row.expires_at} onChange={(expires_at) => edit(row.key, { expires_at })} />
                        </div>
                        {row.issues?.expires_at ? (
                          <button type="button" className="link" onClick={() => edit(row.key, { expires_at: "" })}>
                            Dejar sin vencimiento
                          </button>
                        ) : null}
                        {row.issues?.issuer_id ? (
                          <button type="button" className="link" onClick={() => edit(row.key, { issuer_id: "" })}>
                            Dejar sin empresa
                          </button>
                        ) : null}
                        <button type="button" className="link" onClick={() => setRows(rows.filter((other) => other.key !== row.key))}>
                          Quitar de la tanda
                        </button>
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </>
      ) : (
        <>
          {sent && done ? (
            <p className="ok" role="status">
              {count(done)} {done === 1 ? "emitido" : "emitidos"} de {rows.length}.
            </p>
          ) : null}
          {sent ? (
            <ul className="cards">
              {rows.map((row) => {
                const out = verdicts.find((verdict) => verdict.row.key === row.key && verdict.level === "error");
                return (
                  <li className="row" key={row.key} data-state={row.state}>
                    <Summary row={row} reason={out?.reason}>
                      {row.error ? <span className="late small">{row.error}</span> : null}
                      {row.duplicate && !busy ? (
                        <button type="button" className="link" onClick={() => setRows((current) => confirmDuplicate(current, row.key))}>
                          Es otro certificado: subirlo
                        </button>
                      ) : null}
                    </Summary>
                    <span className="small strong">{out ? "No se sube" : status(row)}</span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <>
              {GROUPS.map(([level, label]) => {
                const group = verdicts.filter((verdict) => verdict.level === level);
                return group.length ? (
                  <section key={level} data-level={level}>
                    <h3>
                      {label} <small>{group.length}</small>
                    </h3>
                    <ul className="cards">
                      {group.map(({ row, reason, repeat }) => (
                        <li className="row" key={row.key}>
                          <Summary row={row} reason={reason}>
                            {repeat ? (
                              <button type="button" className="link" onClick={() => patch(row.key, { another: true })}>
                                Es otro certificado: incluirlo
                              </button>
                            ) : null}
                          </Summary>
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null;
              })}
              {dropped.length ? (
                <section>
                  <h3>
                    Filas de la hoja sin usar <small>{dropped.length}</small>
                  </h3>
                  <ul className="cards">
                    {dropped.map((item) => (
                      <li className="row" key={item.line}>
                        <span className="small">
                          Línea {item.line}: {item.reason}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </>
          )}
        </>
      )}
      {note ? (
        <p className="note" role="status">
          {note}
        </p>
      ) : null}
      {review && full ? (
        <p className="error" role="alert">
          {full}
        </p>
      ) : null}
      {review && !sent ? (
        <p className="note">
          {total ? (
            <>
              Costo total: <b>{credits(total)}</b> del negocio ({count(pending.length)}).{" "}
            </>
          ) : null}
          {left ? `No se suben ${left} con error. ` : ""}Nada se guarda hasta que confirmes.
        </p>
      ) : null}
      <div className="links">
        {!review && !sent && rows.length ? (
          <button type="button" className="act" disabled={busy} onClick={() => void toReview()}>
            Revisar {rows.length}
          </button>
        ) : null}
        {review && !sent ? (
          <button type="button" className="act" disabled={busy || !pending.length || Boolean(full)} onClick={() => void send()}>
            Emitir {count(pending.length)}
            {total ? ` · ${credits(total)}` : ""}
          </button>
        ) : null}
        {sent && !busy && pending.length ? (
          <>
            <button type="button" className="act" onClick={() => void send()}>
              Reintentar {pending.length === 1 ? "el que falta" : `los ${pending.length} que faltan`}
            </button>
            {left || pending.some(editable) ? (
              <button type="button" className="link" onClick={fix}>
                Corregir datos
              </button>
            ) : null}
          </>
        ) : null}
        {sent && !busy && !pending.length ? (
          <>
            {left ? (
              <button type="button" className="link" onClick={fix}>
                Corregir los que quedaron
              </button>
            ) : null}
            <button type="button" className="act" onClick={onClose}>
              Listo
            </button>
            <button type="button" className="soft" onClick={another}>
              Subir otra tanda
            </button>
          </>
        ) : (
          <button type="button" className="link" disabled={busy} onClick={() => (review && !sent ? setReview(false) : onClose())}>
            {review && !sent ? "Atrás" : "Cerrar"}
          </button>
        )}
      </div>
    </div>
  );
}
