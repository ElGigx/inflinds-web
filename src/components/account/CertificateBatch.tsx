"use client";

import { useRef, useState } from "react";
import { applyShared, batchCost, BATCH_LIMIT, confirmDuplicate, editable, failureKind, newRow, pasteSheet, repeated, roomProblem, rowProblem, unsent, type BatchRow, type Shared } from "@/lib/client/certificate-batch";
import { roomLeft, shortDay, type CertificatePage, type Company } from "@/lib/client/certificates";
import { ApiError } from "@/lib/client/session";
import type { PanelAccess } from "./parts";
import { failureLine } from "./work-shared";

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
  const [saved] = useState(() => page.data);
  const repeats = repeated(rows, saved);
  const pending = unsent(rows);
  const done = rows.length - pending.length;
  const total = batchCost(rows, page.issuing);
  const full = roomProblem(rows, page.storage);
  const room = roomLeft(page.storage);

  const patch = (key: string, change: Partial<BatchRow>) => setRows((current) => current.map((row) => (row.key === key ? { ...row, ...change } : row)));
  const edit = (key: string, change: Partial<BatchRow>) => patch(key, { ...change, state: "ready", error: "", duplicate: false, confirm: false });

  function choose(files: FileList | null) {
    const chosen = Array.from(files ?? []);
    if (!chosen.length) return;
    const space = BATCH_LIMIT - rows.length;
    setRows(rows.concat(chosen.slice(0, space).map((file) => newRow(file, requestKey(), today))));
    setNote(chosen.length > space ? `Van hasta ${BATCH_LIMIT} por tanda. Quedaron por fuera ${chosen.length - space}.` : "");
  }

  function fill() {
    const result = pasteSheet(rows, sheet);
    setRows(result.rows);
    setNote(`Se llenaron ${result.filled} de ${rows.length}.${result.badDates ? ` ${result.badDates} fechas no se entendieron: usa día/mes/año.` : ""}`);
  }

  function toReview() {
    const wrong = pending.find((row) => rowProblem(row, page.issuing));
    if (wrong) {
      setOpen(wrong.key);
      return setNote(`${wrong.file.name}: ${rowProblem(wrong, page.issuing)}`);
    }
    if (full) return setNote(full);
    setNote("");
    setReview(true);
  }

  async function send() {
    if (sending.current) return;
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
      if (row.confirm) data.set("confirm_duplicate", "1");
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
                    Documento, nombre, certificación, expedición, vencimiento
                    <textarea rows={4} value={sheet} onChange={(event) => setSheet(event.target.value)} />
                  </label>
                  <p className="mute small">Una fila por archivo, en el mismo orden. Si la primera columna es el nombre del archivo, se cruzan por nombre.</p>
                  <button type="button" className="soft" disabled={!sheet.trim()} onClick={fill}>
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
                          {rowProblem(row, page.issuing) ? <span className="strong">Faltan datos</span> : <span className="mute">{[row.document_number, row.expires_at ? `Vence ${shortDay(row.expires_at)}` : "Sin vencimiento"].join(" · ")}</span>}
                          {repeats.has(row.key) ? <span className="strong"> · Repetido</span> : null}
                        </span>
                      </span>
                    </button>
                    {open === row.key && !editable(row) ? <p className="mute small">Sin confirmar: se reintenta tal como está, para no crearlo dos veces.</p> : null}
                    {open === row.key && editable(row) ? (
                      <div className="form batch-row">
                        <p className="mute small">{row.file.name}</p>
                        <Field label="Número de documento" value={row.document_number} onChange={(document_number) => edit(row.key, { document_number })} />
                        <Field label="Nombre de la persona" value={row.recipient_name} onChange={(recipient_name) => edit(row.key, { recipient_name })} />
                        <Field label="Certificación" value={row.achievement_name} onChange={(achievement_name) => edit(row.key, { achievement_name })} />
                        <Issuer value={row.issuer_id} companies={companies} onChange={(issuer_id) => edit(row.key, { issuer_id })} />
                        <div className="two">
                          <Field label="Expedición" type="date" value={row.issued_at} onChange={(issued_at) => edit(row.key, { issued_at })} />
                          <Field label="Vencimiento" type="date" value={row.expires_at} onChange={(expires_at) => edit(row.key, { expires_at })} />
                        </div>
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
          <ul className="cards">
            {rows.map((row) => (
              <li className="row" key={row.key} data-state={row.state}>
                <span className="body">
                  <b className="clip">{row.recipient_name}</b>
                  <span className="mute small clip">{[row.document_number, row.achievement_name, row.expires_at ? `Vence ${shortDay(row.expires_at)}` : "Sin vencimiento"].join(" · ")}</span>
                  {repeats.has(row.key) && editable(row) ? <span className="small strong">{repeats.get(row.key)}</span> : null}
                  {row.error ? <span className="late small">{row.error}</span> : null}
                  {row.duplicate && !busy ? (
                    <button type="button" className="link" onClick={() => setRows((current) => confirmDuplicate(current, row.key))}>
                      Es otro certificado: subirlo
                    </button>
                  ) : null}
                </span>
                {sent ? <span className="small strong">{status(row)}</span> : null}
              </li>
            ))}
          </ul>
        </>
      )}
      {note ? (
        <p className="note" role="status">
          {note}
        </p>
      ) : null}
      {review && !sent && total !== null && total > 0 ? (
        <p className="note">
          Costo total: <b>{credits(total)}</b> del negocio ({count(pending.length)}).
        </p>
      ) : null}
      <div className="links">
        {!review && !sent && rows.length ? (
          <button type="button" className="act" onClick={toReview}>
            Revisar {rows.length}
          </button>
        ) : null}
        {review && !sent ? (
          <button type="button" className="act" disabled={busy || !pending.length} onClick={() => void send()}>
            Emitir {count(pending.length)}
            {total ? ` · ${credits(total)}` : ""}
          </button>
        ) : null}
        {sent && !busy && pending.length ? (
          <>
            <button type="button" className="act" onClick={() => void send()}>
              Reintentar {pending.length === 1 ? "el que falta" : `los ${pending.length} que faltan`}
            </button>
            {pending.some(editable) ? (
              <button type="button" className="link" onClick={() => { setSent(false); setReview(false); setRows(pending); setNote(pending.some((row) => !editable(row)) ? "Los que están sin confirmar no se pueden cambiar: reinténtalos tal como están." : ""); }}>
                Corregir datos
              </button>
            ) : null}
          </>
        ) : null}
        {sent && !busy && !pending.length ? (
          <>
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
