"use client";

import { useState, type FormEvent } from "react";
import { formatDay } from "@/lib/client/rules";
import { customerName, dayOf, lineItems, lineProblem, quoteName, STATUS, statusView, sumOf, type Customer, type CustomerPage, type Guard, type Line, type Product, type Quote, type QuotePage } from "@/lib/client/work-parts";
import { Icon, Loading, Modal, openFile, useResource, type PanelAccess } from "./parts";
import ViewHead from "./ViewHead";
import { amount, Back, Failed, failureLine, Split, useSettled } from "./work-shared";

interface Props {
  access: PanelAccess;
  base: string;
  item: number | "new" | null;
  view: string;
  onView: (view: string) => void;
  onItem: (item: number | "new" | null) => void;
  onEditing: (editing: boolean) => void;
  editing: boolean;
  seed: Customer | null;
  pickCustomer: boolean;
}

const PAGE = 100;

function editableLines(quote: Quote): Line[] | null {
  const items = quote.items ?? [];
  const locked = items.some((row) => row.product_id === null || (Array.isArray(row.fields) ? row.fields.length > 0 : Boolean(row.fields && Object.keys(row.fields).length > 0)));
  if (locked) return null;
  return items.map((row) => ({
    product_id: row.product_id as number,
    name: row.description ?? "Producto",
    price: Number(row.unit_price),
    quantity: String(Number(row.quantity)),
    unit: String(Number(row.unit_price)),
    saved: { description: row.description, vat_rate: row.vat_rate ?? null, lead_item_id: row.lead_item_id ?? null },
  }));
}

function Catalog({ access, base, onAdd }: { access: PanelAccess; base: string; onAdd: (product: Product) => void }) {
  const [text, setText] = useState("");
  const wanted = useSettled(text.trim());
  const query = new URLSearchParams({ per_page: "6", ...(wanted ? { q: wanted } : {}) });
  const products = useResource<{ data: Product[] }>(access, `${base}/quotes/catalog?${query}`);
  const services = useResource<{ data: Product[] }>(access, `${base}/quotes/catalog?${query}&type=service`);
  const rows = [...(products.data?.data ?? []), ...(services.data?.data ?? [])];
  const failed = products.error ?? services.error;

  return (
    <div className="catalog">
      <label>
        Agregar del catálogo
        <input
          type="search"
          autoComplete="off"
          placeholder="Buscar producto o servicio"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.preventDefault();
          }}
        />
      </label>
      {failed ? (
        <Failed
          error={failed}
          retry={() => {
            products.reload();
            services.reload();
          }}
        />
      ) : null}
      {!products.data || !services.data ? (
        failed ? null : <p className="mute small">Cargando catálogo…</p>
      ) : rows.length === 0 ? (
        <p className="mute small">{wanted ? "Nada en el catálogo con ese nombre." : "Tu catálogo está vacío."}</p>
      ) : (
        <ul className="cards">
          {rows.map((product) => (
            <li key={`${product.type}-${product.id}`}>
              <button
                type="button"
                className="row-link"
                onClick={() => {
                  onAdd(product);
                  setText("");
                }}
              >
                <span className="body">{product.name}</span>
                <span className="value">{amount(product.price)}</span>
                <Icon name="plus" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CustomerSelect({ access, base, chosen, onPick }: { access: PanelAccess; base: string; chosen: Customer | null; onPick: (customer: Customer | null) => void }) {
  const [text, setText] = useState("");
  const wanted = useSettled(text.trim());
  const query = new URLSearchParams({ per_page: String(PAGE), ...(wanted ? { q: wanted } : {}) });
  const found = useResource<CustomerPage>(access, `${base}/customers?${query}`);
  const rows = found.data?.data ?? [];
  const options = chosen && !rows.some((row) => row.id === chosen.id) ? [chosen, ...rows] : rows;

  return (
    <>
    <label>
      Buscar cliente guardado
      <input
        type="search"
        autoComplete="off"
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.preventDefault();
        }}
      />
    </label>
    <label>
      Cliente guardado
      <select value={chosen?.id ?? ""} onChange={(event) => onPick(options.find((row) => row.id === Number(event.target.value)) ?? null)}>
        <option value="">Escribir los datos</option>
        {options.map((row) => (
          <option key={row.id} value={row.id}>
            {customerName(row)}
          </option>
        ))}
      </select>
    </label>
    </>
  );
}

function QuoteForm({ access, base, quote, seed, pickCustomer, onSaved, onCancel }: { access: PanelAccess; base: string; quote: Quote | null; seed: Customer | null; pickCustomer: boolean; onSaved: (id: number) => void; onCancel: () => void }) {
  const [lead, setLead] = useState<Customer | null>(quote ? null : seed);
  const [fields, setFields] = useState({
    customer_name: quote?.customer_name ?? seed?.name ?? "",
    customer_company: quote?.customer_company ?? seed?.company ?? "",
    customer_phone: quote?.customer_phone ?? seed?.phone ?? "",
    customer_email: quote?.customer_email ?? seed?.email ?? "",
    notes: quote?.notes ?? "",
  });
  const saved = quote ? editableLines(quote) : [];
  const [lines, setLines] = useState<Line[]>(saved ?? []);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const estimate = lines.reduce((sum, line) => sum + Number(line.quantity || 0) * Number(line.unit || 0), 0);

  const field = (key: keyof typeof fields, label: string, type = "text") => (
    <label>
      {label}
      <input type={type} maxLength={150} autoComplete="off" value={fields[key]} onChange={(event) => setFields({ ...fields, [key]: event.target.value })} />
    </label>
  );

  const change = (at: number, patch: Partial<Line>) => setLines(lines.map((line, index) => (index === at ? { ...line, ...patch } : line)));

  async function submit(event: FormEvent) {
    event.preventDefault();
    const problem = saved ? lineProblem(lines) : null;
    if (problem) return setError(problem);
    setBusy(true);
    setError("");
    const body = {
      ...Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, value.trim() || null])),
      ...(saved ? { items: lineItems(lines) } : {}),
      ...(!quote && lead ? { lead_id: lead.id } : {}),
    };
    try {
      const reply = await access.client.portal<{ id: number }>(quote ? `${base}/quotes/${quote.id}` : `${base}/quotes`, quote ? "PATCH" : "POST", body);
      onSaved(quote?.id ?? reply.id);
    } catch (failure) {
      setError(failureLine(access, failure));
      setBusy(false);
    }
  }

  return (
    <form className="form work-form" onSubmit={(event) => void submit(event)}>
      <h2>{quote ? "Editar cotización" : "Nueva cotización"}</h2>
      {!quote && pickCustomer ? (
        <CustomerSelect
          access={access}
          base={base}
          chosen={lead}
          onPick={(customer) => {
            setLead(customer);
            setFields({ ...fields, customer_name: customer?.name ?? "", customer_company: customer?.company ?? "", customer_phone: customer?.phone ?? "", customer_email: customer?.email ?? "" });
          }}
        />
      ) : null}
      {field("customer_name", "Nombre del cliente")}
      {field("customer_company", "Empresa")}
      {field("customer_phone", "Teléfono", "tel")}
      {field("customer_email", "Correo", "email")}
      {saved ? (
        <>
          {lines.length > 0 ? (
            <ul className="cards lines">
              {lines.map((line, at) => (
                <li key={`${line.product_id}-${at}`}>
                  <div className="line-name">
                    <b>{line.name}</b>
                    <button type="button" className="icon-btn" aria-label={`Quitar ${line.name}`} onClick={() => setLines(lines.filter((_, index) => index !== at))}>
                      <Icon name="close" />
                    </button>
                  </div>
                  <div className="line-values">
                    <label>
                      Cantidad
                      <input type="number" inputMode="decimal" min="0" step="any" value={line.quantity} onChange={(event) => change(at, { quantity: event.target.value })} />
                    </label>
                    <label>
                      Precio
                      <input type="number" inputMode="decimal" min="0" step="any" value={line.unit} onChange={(event) => change(at, { unit: event.target.value })} />
                    </label>
                  </div>
                </li>
              ))}
            </ul>
          ) : null}
          <Catalog access={access} base={base} onAdd={(product) => setLines([...lines, { product_id: product.id, name: product.name, price: product.price, quantity: "1", unit: String(product.price) }])} />
          <dl className="facts">
            <div>
              <dt>Subtotal estimado</dt>
              <dd className="strong">{amount(estimate)}</dd>
            </div>
          </dl>
          <p className="mute small">El IVA y el total se calculan al guardar.</p>
        </>
      ) : (
        <p className="band">Las líneas de esta cotización se cambian en Merez.</p>
      )}
      <label>
        Notas
        <textarea rows={3} maxLength={5000} value={fields.notes} onChange={(event) => setFields({ ...fields, notes: event.target.value })} />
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

function Detail({ access, base, id, editing, onEditing, onItem, onChanged }: { access: PanelAccess; base: string; id: number; editing: boolean; onEditing: (editing: boolean) => void; onItem: Props["onItem"]; onChanged: () => void }) {
  const found = useResource<Quote & Guard>(access, `${base}/quotes/${id}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [asking, setAsking] = useState(false);
  const quote = found.data;
  const back = <Back label="Cotizaciones" onClick={() => onItem(null)} />;

  if (found.error)
    return (
      <>
        {back}
        <Failed error={found.error} retry={found.reload} />
      </>
    );
  if (!quote) return <Loading />;
  const edit = Boolean(quote.can?.edit);
  const draft = quote.status === "draft";
  if (editing && edit && draft)
    return (
      <QuoteForm
        access={access}
        base={base}
        quote={quote}
        seed={null}
        pickCustomer={false}
        onCancel={() => onEditing(false)}
        onSaved={() => {
          onEditing(false);
          found.reload();
          onChanged();
        }}
      />
    );

  const run = async (job: () => Promise<unknown>, changes: boolean) => {
    setBusy(true);
    setError("");
    try {
      await job();
      if (changes) {
        found.reload();
        onChanged();
      }
    } catch (failure) {
      setError(failureLine(access, failure));
    } finally {
      setBusy(false);
    }
  };
  const move = (step: "confirm" | "send") => run(() => access.client.portal(`${base}/quotes/${id}/${step}`, "POST", {}), true);
  const pdf = () => run(async () => openFile(await access.client.portalFile(`${base}/quotes/${id}/pdf`), `cotizacion-${quote.number ?? id}.pdf`), false);
  const state = statusView(quote);

  return (
    <>
      {back}
      <h2 className="record">{quoteName(quote)}</h2>
      <p className="mute">
        {quote.number ? `${quote.number} · ` : ""}
        <span className={state.late ? "late" : undefined}>{state.label}</span>
        {quote.expires_at && (quote.status === "confirmed" || quote.status === "sent") ? ` · Vence el ${formatDay(dayOf(quote.expires_at))}` : ""}
      </p>
      {(quote.items ?? []).length === 0 ? (
        <p className="mute">Sin productos todavía.</p>
      ) : (
        <ul className="cards">
          {(quote.items ?? []).map((row, at) => (
            <li key={at} className="row-link">
              <span className="body">
                <b>{row.description}</b>
                <span className="mute small">
                  {Number(row.quantity)} × {amount(row.unit_price)}
                </span>
              </span>
              <span className="value">{amount(row.subtotal ?? Number(row.quantity) * Number(row.unit_price))}</span>
            </li>
          ))}
        </ul>
      )}
      <dl className="facts bill">
        <div>
          <dt>Subtotal</dt>
          <dd>{amount(quote.subtotal)}</dd>
        </div>
        <div>
          <dt>IVA</dt>
          <dd>{amount(quote.vat_amount)}</dd>
        </div>
        <div className="total">
          <dt>Total</dt>
          <dd>{amount(quote.total)}</dd>
        </div>
      </dl>
      {quote.notes ? <p className="pre">{quote.notes}</p> : null}
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="links">
        {edit && draft ? (
          <button type="button" className="act" disabled={busy} onClick={() => setAsking(true)}>
            Confirmar
          </button>
        ) : null}
        {edit && quote.status === "confirmed" ? (
          <button type="button" className="act" disabled={busy} onClick={() => void move("send")}>
            Marcar como enviada
          </button>
        ) : null}
        {edit && draft ? (
          <button type="button" className="soft" onClick={() => onEditing(true)}>
            Editar
          </button>
        ) : null}
        <button type="button" className="soft" disabled={busy} onClick={() => void pdf()}>
          <Icon name="file" />
          PDF
        </button>
      </div>
      {asking ? (
        <Modal title="¿Confirmar?" onClose={() => setAsking(false)}>
          <p>Recibe su número y ya no se puede editar.</p>
          <div className="links">
            <button
              type="button"
              className="act"
              onClick={() => {
                setAsking(false);
                void move("confirm");
              }}
            >
              Confirmar
            </button>
            <button type="button" className="link" onClick={() => setAsking(false)}>
              Seguir editando
            </button>
          </div>
        </Modal>
      ) : null}
    </>
  );
}

export default function Quotes({ access, base, item, view, onView, onItem, editing, onEditing, seed, pickCustomer }: Props) {
  const all = useResource<QuotePage>(access, `${base}/quotes?per_page=${PAGE}`);
  const some = useResource<QuotePage>(access, view ? `${base}/quotes?per_page=${PAGE}&status=${view}` : null);
  const shown = view ? some : all;
  const reload = () => {
    all.reload();
    some.reload();
  };

  if (all.error) return <Failed error={all.error} retry={all.reload} />;
  const page = all.data;
  if (!page) return <Loading />;

  if (item === "new" && page.can?.create)
    return (
      <div className="list">
        <QuoteForm
          access={access}
          base={base}
          quote={null}
          seed={seed}
          pickCustomer={pickCustomer}
          onCancel={() => onItem(null)}
          onSaved={(id) => {
            reload();
            onItem(id);
          }}
        />
      </div>
    );

  const views = [
    { key: "", label: "Todas", count: Object.values(page.counts).reduce((sum, count) => sum + count, 0) },
    ...Object.entries(STATUS).map(([key, label]) => ({ key, label, count: page.counts[key] ?? 0 })),
  ];
  const rows = shown.data?.data ?? null;
  const total = view && rows && rows.length > 0 ? sumOf(rows, shown.data?.total ?? rows.length) : null;

  return (
    <>
      {page.reason ? <p className="band">{page.reason}</p> : null}
      <Split
        open={typeof item === "number"}
        empty="Toca una cotización para verla."
        list={
          <>
            <ViewHead title="Cotizaciones" views={views} view={view} onView={onView} />
            {shown.error ? <Failed error={shown.error} retry={shown.reload} /> : null}
            {!rows ? (
              shown.error ? null : <Loading />
            ) : rows.length === 0 ? (
              <p className="mute">{view ? "No hay cotizaciones en esta vista." : "Todavía no tienes cotizaciones."}</p>
            ) : (
              <>
                {total === null ? null : (
                  <p className="total-line">
                    <span className="mute">Total</span>
                    <b>{amount(total)}</b>
                  </p>
                )}
                <ul className="cards">
                  {rows.map((row) => {
                    const state = statusView(row);
                    return (
                      <li key={row.id}>
                        <button type="button" className="row-link" aria-current={item === row.id ? "true" : undefined} onClick={() => onItem(row.id)}>
                          <span className="body">
                            <b>{quoteName(row)}</b>
                            <span className="mute small">
                              {row.number ? `${row.number} · ` : ""}
                              <span className={state.late ? "late" : undefined}>{state.label}</span>
                            </span>
                          </span>
                          <span className="value">{amount(row.total)}</span>
                          <Icon name="next" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </>
            )}
            {rows && (shown.data?.total ?? 0) > rows.length ? <p className="mute small">Se muestran {rows.length} de {shown.data?.total}.</p> : null}
          </>
        }
        detail={typeof item === "number" ? <Detail key={item} access={access} base={base} id={item} editing={editing} onEditing={onEditing} onItem={onItem} onChanged={reload} /> : null}
      />
    </>
  );
}
