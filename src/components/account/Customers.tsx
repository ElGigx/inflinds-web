"use client";

import { useState, type FormEvent } from "react";
import { formatDay } from "@/lib/client/rules";
import { customerName, dayOf, quoteName, statusView, whatsappLink, type Customer, type CustomerPage, type Guard, type QuotePage } from "@/lib/client/work-parts";
import { Icon, Loading, More, useResource, type PanelAccess } from "./parts";
import ViewHead from "./ViewHead";
import { Aside, amount, Back, Failed, failureLine, RecordHead, Split, useFrame, useSettled, useWide } from "./work-shared";

interface Props {
  access: PanelAccess;
  base: string;
  item: number | "new" | null;
  view: string;
  onView: (view: string) => void;
  onItem: (item: number | "new" | null) => void;
  onEditing: (editing: boolean) => void;
  editing: boolean;
  onQuote: ((customer: Customer) => void) | null;
  text: string;
  onClear: () => void;
  onOpenQuote: ((id: number) => void) | null;
}

const PAGE = 100;

function listPath(base: string, view: string, text: string): string {
  const query = new URLSearchParams({ per_page: String(PAGE) });
  if (view === "unattended") query.set("attention", "unattended");
  else if (view) query.set("stage_id", view);
  if (text) query.set("q", text);
  return `${base}/customers?${query}`;
}

function CustomerForm({ access, base, customer, onSaved, onCancel }: { access: PanelAccess; base: string; customer: Customer | null; onSaved: (id: number) => void; onCancel: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const body = Object.fromEntries(["name", "company", "phone", "email"].map((key) => [key, String(data.get(key) ?? "").trim() || null]));
    if (!body.name) return setError("Escribe el nombre.");
    setBusy(true);
    setError("");
    try {
      const saved = await access.client.portal<{ id: number }>(customer ? `${base}/customers/${customer.id}` : `${base}/customers`, customer ? "PATCH" : "POST", body);
      onSaved(customer?.id ?? saved.id);
    } catch (failure) {
      setError(failureLine(access, failure));
      setBusy(false);
    }
  }

  return (
    <form className="form work-form" onSubmit={(event) => void submit(event)}>
      <h2>{customer ? "Editar cliente" : "Nuevo cliente"}</h2>
      <label>
        Nombre
        <input name="name" maxLength={150} autoComplete="off" defaultValue={customer?.name ?? ""} />
      </label>
      <label>
        Empresa
        <input name="company" maxLength={150} autoComplete="off" defaultValue={customer?.company ?? ""} />
      </label>
      <label>
        Teléfono
        <input name="phone" type="tel" maxLength={50} autoComplete="off" defaultValue={customer?.phone ?? ""} />
      </label>
      <label>
        Correo
        <input name="email" type="email" maxLength={150} autoComplete="off" defaultValue={customer?.email ?? ""} />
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

function answers(customer: Customer): [string, string][] {
  return Object.entries({ ...customer.form_data, ...customer.custom_fields })
    .filter(([key, value]) => !/^(utm_|gclid|fbclid|consent|autoriza)/i.test(key) && (typeof value === "string" || typeof value === "number"))
    .map(([key, value]): [string, string] => [key.replace(/_/g, " ").replace(/^./, (first) => first.toUpperCase()), String(value)])
    .filter(([, value]) => value !== "");
}

function CustomerQuotes({ access, base, id, onOpen }: { access: PanelAccess; base: string; id: number; onOpen: (id: number) => void }) {
  const found = useResource<QuotePage>(access, `${base}/customers/${id}/quotes`);
  if (found.error) return <Failed error={found.error} retry={found.reload} />;
  const rows = found.data?.data ?? [];
  if (rows.length === 0) return null;

  return (
    <Aside title="Cotizaciones">
      <ul className="cards">
        {rows.map((row) => (
          <li key={row.id}>
            <button type="button" className="row-link" onClick={() => onOpen(row.id)}>
              <span className="body">
                <b>{row.number ?? quoteName(row)}</b>
                <span className="mute small">{statusView(row).label}</span>
              </span>
              <span className="value">{amount(row.total)}</span>
              <Icon name="next" />
            </button>
          </li>
        ))}
      </ul>
    </Aside>
  );
}

function Sheet({ access, base, id, editing, onEditing, onItem, onQuote, onOpenQuote, onChanged }: { access: PanelAccess; base: string; id: number; editing: boolean; onEditing: (editing: boolean) => void; onItem: Props["onItem"]; onQuote: Props["onQuote"]; onOpenQuote: Props["onOpenQuote"]; onChanged: () => void }) {
  const found = useResource<Customer & Guard>(access, `${base}/customers/${id}`);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);
  const customer = found.data;
  const { desk, talking } = useFrame();
  const back = <Back label="Clientes" onClick={() => onItem(null)} />;

  if (found.error)
    return (
      <>
        {back}
        <Failed error={found.error} retry={found.reload} />
      </>
    );
  if (!customer) return <Loading />;
  if (editing && customer.can?.edit)
    return (
      <CustomerForm
        access={access}
        base={base}
        customer={customer}
        onCancel={() => onEditing(false)}
        onSaved={() => {
          onEditing(false);
          found.reload();
          onChanged();
        }}
      />
    );

  const attend = async () => {
    setBusy(true);
    setResult(null);
    try {
      await access.client.portal(`${base}/customers/${id}/attended`, "POST", {});
      setResult({ ok: true, text: "Marcado como atendido." });
      found.reload();
      onChanged();
    } catch (failure) {
      setResult({ ok: false, text: failureLine(access, failure) });
    } finally {
      setBusy(false);
    }
  };

  const move = async (stage: number) => {
    setBusy(true);
    setResult(null);
    try {
      await access.client.portal(`${base}/customers/${id}`, "PATCH", { stage_id: stage });
      setResult({ ok: true, text: "Etapa actualizada." });
      found.reload();
      onChanged();
    } catch (failure) {
      setResult({ ok: false, text: failureLine(access, failure) });
    } finally {
      setBusy(false);
    }
  };

  const tucked = desk && talking;
  const movable = !desk && Boolean(customer.can?.edit) && (customer.stages?.length ?? 0) > 0;
  const chat = whatsappLink(customer.phone);
  const facts: [string, string][] = [
    ...([
      ["Empresa", customer.company],
      ["Teléfono", customer.phone],
      ["Correo", customer.email],
      ["Etapa", movable ? null : customer.stage?.name],
      ["Atendido", customer.attended && customer.attended_at ? formatDay(dayOf(customer.attended_at)) : null],
      ["Llegó", customer.created_at ? formatDay(customer.created_at) : null],
    ].filter((row) => row[1]) as [string, string][]),
    ...answers(customer),
  ];

  return (
    <>
      {back}
      <RecordHead title={customerName(customer)}>
        {desk && (tucked || customer.can?.edit || onQuote) ? (
          <More label="Más del cliente">
            {(close) => (
              <ul className="choose">
                {tucked && customer.phone ? (
                  <li>
                    <a href={`tel:${customer.phone.replace(/[^+\d]/g, "")}`}>Llamar</a>
                  </li>
                ) : null}
                {tucked && chat ? (
                  <li>
                    <a href={chat} target="_blank" rel="noopener noreferrer">
                      WhatsApp
                    </a>
                  </li>
                ) : null}
                {[
                  tucked && customer.can?.edit && !customer.attended ? { label: "Marcar como atendido", run: () => void attend() } : null,
                  customer.can?.edit ? { label: "Editar", run: () => onEditing(true) } : null,
                  onQuote ? { label: "Hacer cotización", run: () => onQuote(customer) } : null,
                  ...(customer.can?.edit ? (customer.stages ?? []).filter((stage) => stage.id !== customer.stage?.id).map((stage) => ({ label: `Pasar a ${stage.name}`, run: () => void move(stage.id) })) : []),
                ].map((action) =>
                  action ? (
                    <li key={action.label}>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          close();
                          action.run();
                        }}
                      >
                        {action.label}
                      </button>
                    </li>
                  ) : null,
                )}
              </ul>
            )}
          </More>
        ) : null}
      </RecordHead>
      {!tucked && (customer.phone || chat) ? (
        <div className="links">
          {customer.phone ? (
            <a className="soft" href={`tel:${customer.phone.replace(/[^+\d]/g, "")}`}>
              <Icon name="phone" />
              Llamar
            </a>
          ) : null}
          {chat ? (
            <a className="soft" href={chat} target="_blank" rel="noopener noreferrer">
              <Icon name="chat" />
              WhatsApp
            </a>
          ) : null}
        </div>
      ) : null}
      {facts.length > 0 ? (
        <dl className="facts">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {movable ? (
        <label className="stage">
          Etapa
          <select value={customer.stage?.id ?? ""} disabled={busy} onChange={(event) => void move(Number(event.target.value))}>
            {customer.stage ? null : <option value="">Sin etapa</option>}
            {customer.stages?.map((stage) => (
              <option key={stage.id} value={stage.id}>
                {stage.name}
              </option>
            ))}
          </select>
        </label>
      ) : null}
      {result ? (
        <p className={result.ok ? "ok" : "error"} role={result.ok ? "status" : "alert"}>
          {result.text}
        </p>
      ) : null}
      <div className="links" hidden={tucked}>
        {customer.can?.edit && !customer.attended ? (
          <button type="button" className="act" disabled={busy} onClick={() => void attend()}>
            Marcar como atendido
          </button>
        ) : null}
        {!desk && customer.can?.edit ? (
          <button type="button" className="soft" onClick={() => onEditing(true)}>
            Editar
          </button>
        ) : null}
        {!desk && onQuote ? (
          <button type="button" className="link" onClick={() => onQuote(customer)}>
            Hacer cotización
          </button>
        ) : null}
      </div>
      {onOpenQuote ? <CustomerQuotes access={access} base={base} id={id} onOpen={onOpenQuote} /> : null}
    </>
  );
}

export default function Customers({ access, base, item, view, onView, onItem, editing, onEditing, onQuote, text, onClear, onOpenQuote }: Props) {
  const wide = useWide();
  const wanted = useSettled(text.trim());
  const all = useResource<CustomerPage>(access, listPath(base, "", ""));
  const narrowed = view !== "" || wanted !== "";
  const some = useResource<CustomerPage>(access, narrowed ? listPath(base, view, wanted) : null);
  const shown = narrowed ? some : all;
  const reload = () => {
    all.reload();
    some.reload();
  };

  if (all.error) return <Failed error={all.error} retry={all.reload} />;
  const page = all.data;
  if (!page) return <Loading />;

  const views = [
    { key: "", label: "Todos", count: page.total },
    ...(page.unattended > 0 || view === "unattended" ? [{ key: "unattended", label: "Sin atender", count: page.unattended }] : []),
    ...page.stages.map((stage) => ({ key: String(stage.id), label: stage.name, count: stage.count })),
  ];
  const rows = shown.data?.data ?? null;

  if (item === "new" && page.can?.create)
    return (
      <div className="list">
        <CustomerForm
          access={access}
          base={base}
          customer={null}
          onCancel={() => onItem(null)}
          onSaved={(id) => {
            reload();
            onItem(id);
          }}
        />
      </div>
    );

  const preview = typeof item === "number" ? item : wide ? (rows?.[0]?.id ?? null) : null;

  return (
    <>
      {page.reason ? <p className="band">{page.reason}</p> : null}
      <Split
        open={typeof item === "number"}
        list={
          <>
            <ViewHead title="Clientes" views={views} view={view} onView={onView} />
            {text.trim() ? (
              <button type="button" className="chip-off" onClick={onClear}>
                «{text.trim()}»
                <Icon name="close" />
                <span className="sr">Quitar búsqueda</span>
              </button>
            ) : null}
            {shown.error ? <Failed error={shown.error} retry={shown.reload} /> : null}
            {!rows ? (
              shown.error ? null : <Loading />
            ) : rows.length === 0 ? (
              <p className="mute">{wanted ? "No hay clientes con esa búsqueda." : view ? "No hay clientes en esta vista." : "Todavía no tienes clientes."}</p>
            ) : (
              <ul className="cards">
                {rows.map((row) => (
                  <li key={row.id}>
                    <button type="button" className="row-link" aria-current={preview === row.id ? "true" : undefined} onClick={() => onItem(row.id)}>
                      <span className="body">
                        <b>{customerName(row)}</b>
                        <span className="mute small">{[row.name ? row.company : null, row.phone ?? row.email].filter(Boolean).join(" · ")}</span>
                      </span>
                      <span className="mute small">{row.stage?.name}</span>
                      <Icon name="next" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {rows && (shown.data?.total ?? 0) > rows.length ? <p className="mute small">Se muestran {rows.length} de {shown.data?.total}. Busca para encontrar los demás.</p> : null}
          </>
        }
        detail={preview !== null ? <Sheet key={preview} access={access} base={base} id={preview} editing={editing} onEditing={onEditing} onItem={onItem} onQuote={onQuote} onOpenQuote={onOpenQuote} onChanged={reload} /> : null}
      />
    </>
  );
}
