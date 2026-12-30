"use client";

import { useState, type FormEvent } from "react";
import type { Company, CompanyPage } from "@/lib/client/certificates";
import type { ApiError } from "@/lib/client/session";
import { Icon, Loading, type PanelAccess } from "./parts";
import { Back, Failed, failureLine, Split, useWide } from "./work-shared";

interface Props {
  access: PanelAccess;
  base: string;
  page: { data: CompanyPage | null; error: ApiError | null; reload: () => void };
  item: number | "new" | null;
  onItem: (item: number | "new" | null) => void;
  editing: boolean;
  onEditing: (editing: boolean) => void;
  text: string;
  onClear: () => void;
}

const counted = (total: number) => `${total} ${total === 1 ? "certificado" : "certificados"}`;

function CompanyForm({ access, base, company, onSaved, onCancel }: { access: PanelAccess; base: string; company: Company | null; onSaved: (id: number) => void; onCancel: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const body = { name: String(data.get("name") ?? "").trim(), nit: String(data.get("nit") ?? "").trim() || null };
    if (!body.name) return setError("Escribe el nombre.");
    setBusy(true);
    setError("");
    try {
      const saved = await access.client.portal<{ id: number }>(company ? `${base}/companies/${company.id}` : `${base}/companies`, company ? "PATCH" : "POST", body);
      onSaved(company?.id ?? saved.id);
    } catch (failure) {
      setError(failureLine(access, failure));
      setBusy(false);
    }
  }

  return (
    <form className="form work-form" noValidate onSubmit={(event) => void submit(event)}>
      <h2>{company ? "Editar empresa" : "Nueva empresa"}</h2>
      <label>
        Nombre
        <input name="name" maxLength={255} autoComplete="off" defaultValue={company?.name ?? ""} />
      </label>
      <label>
        NIT
        <input name="nit" maxLength={50} autoComplete="off" defaultValue={company?.nit ?? ""} />
      </label>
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

export default function Companies({ access, base, page: found, item, onItem, editing, onEditing, text, onClear }: Props) {
  const [measure, wide] = useWide();
  const page = found.data;
  if (found.error) return <Failed error={found.error} retry={found.reload} />;
  if (!page) return <Loading />;

  const wanted = text.trim().toLowerCase();
  const rows = wanted ? page.data.filter((row) => `${row.name} ${row.nit ?? ""}`.toLowerCase().includes(wanted)) : page.data;
  const shown = typeof item === "number" ? item : wide ? (rows[0]?.id ?? null) : null;
  const company = page.data.find((row) => row.id === shown) ?? null;
  const saved = (id: number) => {
    onEditing(false);
    found.reload();
    onItem(id);
  };

  if (item === "new" && page.can?.create)
    return (
      <div className="list">
        <CompanyForm access={access} base={base} company={null} onCancel={() => onItem(null)} onSaved={saved} />
      </div>
    );

  const detail = company ? (
    editing && page.can?.edit ? (
      <CompanyForm key={company.id} access={access} base={base} company={company} onCancel={() => onEditing(false)} onSaved={saved} />
    ) : (
      <>
        <Back label="Empresas" onClick={() => onItem(null)} />
        <h2 className="record">{company.name}</h2>
        <dl className="facts">
          <div>
            <dt>NIT</dt>
            <dd>{company.nit || "Sin registrar"}</dd>
          </div>
          {company.certificates_count === undefined ? null : (
            <div>
              <dt>Emitidos</dt>
              <dd>{counted(company.certificates_count)}</dd>
            </div>
          )}
        </dl>
        {page.can?.edit ? (
          <div className="links">
            <button type="button" className="soft" onClick={() => onEditing(true)}>
              Editar
            </button>
          </div>
        ) : null}
      </>
    )
  ) : typeof item === "number" ? (
    <>
      <Back label="Empresas" onClick={() => onItem(null)} />
      <p className="mute">No encontramos este registro. Puede que ya no exista.</p>
    </>
  ) : null;

  return (
    <>
      {page.reason && !(page.can?.create && page.can.edit) ? <p className="band">{page.reason}</p> : null}
      <Split
        measure={measure}
        open={typeof item === "number"}
        list={
          <>
            <div className="view-head">
              <h2>Empresas</h2>
              <small className="mute">{page.data.length}</small>
            </div>
            {wanted ? (
              <button type="button" className="chip-off" onClick={onClear}>
                «{text.trim()}»
                <Icon name="close" />
                <span className="sr">Quitar búsqueda</span>
              </button>
            ) : null}
            {rows.length === 0 ? (
              <p className="mute">{wanted ? "No hay empresas con esa búsqueda." : "Todavía no tienes empresas."}</p>
            ) : (
              <ul className="cards">
                {rows.map((row) => (
                  <li key={row.id}>
                    <button type="button" className="row-link" aria-current={shown === row.id ? "true" : undefined} onClick={() => onItem(row.id)}>
                      <span className="body">
                        <b className="clip">{row.name}</b>
                        <span className="mute small clip">{[row.nit ? `NIT ${row.nit}` : null, row.certificates_count === undefined ? null : counted(row.certificates_count)].filter(Boolean).join(" · ")}</span>
                      </span>
                      <Icon name="next" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        }
        detail={detail}
      />
    </>
  );
}
