"use client";

import { useState, type FormEvent } from "react";
import { formatDay } from "@/lib/client/rules";
import { customerName, dayOf, lineItems, lineProblem, linkView, pdfLabel, pdfNote, quoteName, quotesPath, readPrice, showPrice, STATUS, statusView, type Customer, type CustomerPage, type Guard, type Line, type Product, type Quote, type QuoteLink, type QuotePage } from "@/lib/client/work-parts";
import { More, Icon, Loading, Modal, openFile, useResource, type PanelAccess } from "./parts";
import ViewHead from "./ViewHead";
import { Aside, amount, Back, RecordHead, useFrame, Failed, failureLine, Split, useSettled } from "./work-shared";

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
  text: string;
  onClear: () => void;
  onRecharge: (() => void) | null;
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

function PriceInput({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={showPrice(value)}
      onChange={(event) => {
        const node = event.target;
        const native = event.nativeEvent as InputEvent;
        const at = node.selectionStart ?? node.value.length;
        const text = native.data === "." ? `${node.value.slice(0, at - 1)},${node.value.slice(at)}` : node.value;
        const next = readPrice(text, native.inputType === "insertFromPaste");
        const before = text.slice(0, at).replace(/[^\d,]/g, "").length;
        onChange(next);
        requestAnimationFrame(() => {
          const shown = showPrice(next);
          let index = 0;
          for (let seen = 0; index < shown.length && seen < before; index += 1) if (shown[index] !== ".") seen += 1;
          if (document.activeElement === node) node.setSelectionRange(index, index);
        });
      }}
    />
  );
}

function CustomerPick({ access, base, onPick }: { access: PanelAccess; base: string; onPick: (customer: Customer) => void }) {
  const [text, setText] = useState("");
  const wanted = useSettled(text.trim());
  const found = useResource<CustomerPage>(access, wanted ? `${base}/customers?${new URLSearchParams({ per_page: "5", q: wanted })}` : null);
  const rows = found.data?.data ?? [];

  return (
    <div className="pick">
      <label>
        Cliente guardado
        <input
          type="search"
          autoComplete="off"
          placeholder="Busca por nombre"
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.preventDefault();
          }}
        />
      </label>
      {found.error ? <Failed error={found.error} retry={found.reload} /> : null}
      {rows.length > 0 && text.trim() ? (
        <ul className="cards" aria-label="Clientes encontrados">
          {rows.map((row) => (
            <li key={row.id}>
              <button type="button" className="row-link" onClick={() => onPick(row)}>
                <span className="body">
                  <b>{customerName(row)}</b>
                  <span className="mute small">{row.phone ?? row.email}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      ) : found.data && wanted ? (
        <p className="mute small">Ninguno con ese nombre. Escribe los datos abajo.</p>
      ) : null}
    </div>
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

  const choose = (customer: Customer | null) => {
    setLead(customer);
    setFields({ ...fields, customer_name: customer?.name ?? "", customer_company: customer?.company ?? "", customer_phone: customer?.phone ?? "", customer_email: customer?.email ?? "" });
  };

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
      {!quote && lead?.name ? (
        <div className="chosen">
          <span>
            <b>{lead.name}</b>
            <span className="mute small">{[lead.company, lead.phone, lead.email].filter(Boolean).join(" · ")}</span>
          </span>
          <button type="button" className="link" onClick={() => choose(null)}>
            Cambiar
          </button>
        </div>
      ) : (
        <>
          {!quote && pickCustomer ? <CustomerPick access={access} base={base} onPick={choose} /> : null}
          {field("customer_name", "Nombre del cliente")}
          {field("customer_company", "Empresa")}
          {field("customer_phone", "Teléfono", "tel")}
          {field("customer_email", "Correo", "email")}
        </>
      )}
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
                      <PriceInput value={line.unit} onChange={(unit) => change(at, { unit })} />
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

function Detail({ access, base, id, editing, onEditing, onItem, onChanged, onRecharge }: { onRecharge: Props["onRecharge"]; access: PanelAccess; base: string; id: number; editing: boolean; onEditing: (editing: boolean) => void; onItem: Props["onItem"]; onChanged: () => void }) {
  const found = useResource<Quote & Guard>(access, `${base}/quotes/${id}`);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [asking, setAsking] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [shared, setShared] = useState<{ url: string; sent: boolean | null; copied: boolean } | null>(null);
  const quote = found.data;
  const { desk, talking } = useFrame();
  const tucked = desk && talking;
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
  const pdf = () =>
    run(async () => {
      await openFile(await access.client.portalFile(`${base}/quotes/${id}/pdf`), `cotizacion-${quote.number ?? id}.pdf`);
      if (quote.pdf && !quote.pdf.already_charged) found.reload();
    }, false);
  const charge = pdfNote(quote.pdf, quote.pdf_short);
  const state = statusView(quote);
  const share = (deliver: "email" | null) => {
    setSharing(false);
    void run(async () => {
      const reply = await access.client.portal<{ url: string; delivery: { sent: boolean } | null }>(`${base}/quotes/${id}/share`, "POST", deliver ? { deliver } : {});
      setShared({ url: reply.url, sent: reply.delivery ? reply.delivery.sent : null, copied: false });
    }, true);
  };
  const copy = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setShared((previous) => (previous ? { ...previous, copied: true } : previous));
    } catch {
      setError("No pudimos copiarlo. Selecciona el enlace y cópialo.");
    }
  };

  const primary =
    edit && draft ? (
      <button type="button" className="act" disabled={busy} onClick={() => setAsking(true)}>
        Confirmar
      </button>
    ) : edit && quote.status === "confirmed" ? (
      <button type="button" className="act" disabled={busy} onClick={() => void move("send")}>
        Marcar como enviada
      </button>
    ) : null;
  const editButton =
    edit && draft ? (
      <button type="button" className="soft" onClick={() => onEditing(true)}>
        Editar
      </button>
    ) : null;
  const pdfButton = (
    <button type="button" className="soft" disabled={busy} onClick={() => void pdf()}>
      <Icon name="file" />
      {pdfLabel(quote.pdf)}
    </button>
  );
  const shareButton = quote.can?.share ? (
    <button type="button" className="soft" disabled={busy} onClick={() => setSharing(true)}>
      <Icon name="send" />
      Compartir
    </button>
  ) : null;
  const actions = desk ? (
    <div className="links">
      {primary}
      {editButton}
      {pdfButton}
      {shareButton}
    </div>
  ) : (
    <div className="links quote-bar">
      {primary}
      {quote.can?.share && primary ? (
        <button type="button" className="icon-btn" aria-label="Compartir" disabled={busy} onClick={() => setSharing(true)}>
          <Icon name="send" />
        </button>
      ) : (
        shareButton
      )}
      {primary || shareButton ? (
        <More label="Más acciones">
          {(close) => (
            <div className="links" onClick={close}>
              {editButton}
              {pdfButton}
            </div>
          )}
        </More>
      ) : (
        <>
          {editButton}
          {pdfButton}
        </>
      )}
    </div>
  );

  return (
    <>
      {back}
      <RecordHead title={quoteName(quote)}>
        {tucked ? <More label="Más de la cotización">{(close) => <div onClick={close}>{actions}</div>}</More> : null}
      </RecordHead>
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
      {tucked ? null : actions}
      {charge ? (
        <p className="mute small" data-cost="pdf">
          {charge}{" "}
          {quote.pdf_short && onRecharge ? (
            <button type="button" className="link" onClick={onRecharge}>
              Recargar
            </button>
          ) : null}
        </p>
      ) : null}
      {quote.can?.share === false && quote.share_reason ? <p className="mute small">{quote.share_reason}</p> : null}
      {shared ? (
        <div className="band" role="status">
          <span>{shared.sent === true ? `Enviada a ${quote.customer_email}.` : shared.sent === false ? "No pudimos enviar el correo. Comparte este enlace:" : "Enlace para tu cliente:"}</span>
          <span className="share-url">{shared.url}</span>
          <button type="button" className="link" onClick={() => void copy(shared.url)}>
            {shared.copied ? "Copiado" : "Copiar enlace"}
          </button>
        </div>
      ) : null}
      {sharing ? (
        <Modal title="¿Compartir?" onClose={() => setSharing(false)}>
          <p>{quote.customer_email ? `El correo le llega a ${quote.customer_email} con un enlace para verla y aceptarla.` : "Se crea un enlace para que tu cliente la vea y la acepte."}</p>
          <div className="links">
            {quote.customer_email ? (
              <button type="button" className="act" onClick={() => share("email")}>
                Enviar por correo
              </button>
            ) : null}
            <button type="button" className="soft" onClick={() => share(null)}>
              Solo crear el enlace
            </button>
            <button type="button" className="link" onClick={() => setSharing(false)}>
              Cancelar
            </button>
          </div>
        </Modal>
      ) : null}
      <Links key={shared?.url ?? ""} access={access} base={base} id={id} />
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

function Links({ access, base, id }: { access: PanelAccess; base: string; id: number }) {
  const found = useResource<{ data: QuoteLink[] } & Guard>(access, `${base}/quotes/${id}/links`);
  const [dropping, setDropping] = useState<QuoteLink | null>(null);
  const [error, setError] = useState("");
  const rows = found.data?.data ?? [];
  if (rows.length === 0) return null;

  const revoke = async (link: QuoteLink) => {
    setDropping(null);
    setError("");
    try {
      await access.client.portal(`${base}/quotes/${id}/links/${link.id}`, "DELETE");
      found.reload();
    } catch (failure) {
      setError(failureLine(access, failure));
    }
  };

  return (
    <Aside title="Enlaces enviados">
      <ul className="cards">
        {rows.map((link) => {
          const state = linkView(link);
          return (
            <li key={link.id} className="row">
              <div className="body">
                <b>{link.recipient_name || link.recipient_email || "Enlace para compartir"}</b>
                <div className="mute small">{[state.label, link.requested_at ? formatDay(dayOf(link.requested_at)) : ""].filter(Boolean).join(" · ")}</div>
              </div>
              {state.live && found.data?.can?.edit ? (
                <button type="button" className="link" onClick={() => setDropping(link)}>
                  Revocar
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
      {dropping ? (
        <Modal title="Revocar enlace" onClose={() => setDropping(null)}>
          <p>Quien lo tenga ya no podrá aceptar la cotización.</p>
          <div className="links">
            <button type="button" className="soft" onClick={() => void revoke(dropping)}>
              Sí, revocar
            </button>
            <button type="button" className="link" onClick={() => setDropping(null)}>
              Cancelar
            </button>
          </div>
        </Modal>
      ) : null}
    </Aside>
  );
}

export default function Quotes({ access, base, item, view, onView, onItem, editing, onEditing, seed, pickCustomer, text, onClear, onRecharge }: Props) {
  const wanted = useSettled(text.trim());
  const all = useResource<QuotePage>(access, `${base}/quotes?per_page=${PAGE}`);
  const narrowed = view !== "" || wanted !== "";
  const some = useResource<QuotePage>(access, narrowed ? quotesPath(base, view, wanted, PAGE) : null);
  const shown = narrowed ? some : all;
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
  const total = view && !wanted && rows && rows.length > 0 ? (page.totals?.[view] ?? null) : null;

  return (
    <>
      {page.reason ? <p className="band">{page.reason}</p> : null}
      <Split
        open={typeof item === "number"}
        empty="Toca una cotización para verla."
        list={
          <>
            <ViewHead title="Cotizaciones" views={views} view={view} onView={onView} />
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
              <p className="mute">{wanted ? "No hay cotizaciones con esa búsqueda." : view ? "No hay cotizaciones en esta vista." : "Todavía no tienes cotizaciones."}</p>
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
                            <span className="mute small meta">
                              {row.number ? <span className="ref">{row.number}</span> : null}
                              <span className={state.late ? "state late" : "state"}>{state.label}</span>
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
        detail={typeof item === "number" ? <Detail key={item} onRecharge={onRecharge} access={access} base={base} id={item} editing={editing} onEditing={onEditing} onItem={onItem} onChanged={reload} /> : null}
      />
    </>
  );
}
