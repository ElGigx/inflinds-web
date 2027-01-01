"use client";

import { useEffect, useState, type FormEvent } from "react";
import { checkoutTarget } from "@/lib/client/entry";
import { formatDay, howToPay, money, paymentState, railLabel, takesTransfer, type Overview, type PaymentRow, type Pending } from "@/lib/client/rules";
import { actionError, Loading, Modal, openFile, Problem, useResource, type PanelAccess } from "./parts";
import Credits from "./Credits";
import ViewHead from "./ViewHead";

function PendingRow({ access, base, siteId, item, online, transfer, primary, provider, onChange }: { access: PanelAccess; base: string; siteId: number; item: Pending; online: boolean; transfer: boolean; primary: boolean; provider: string; onChange: () => void }) {
  const [telling, setTelling] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);
  const state = paymentState(item);

  useEffect(() => {
    const restore = () => setBusy(false);
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);

  async function pay() {
    setBusy(true);
    setError("");
    try {
      const reply = await access.client.portal<{ checkout_url: string }>(`${base}/pay`, "POST", { key: item.key });
      const target = checkoutTarget(reply.checkout_url);
      if (!target) throw new Error("No se pudo abrir el pago.");
      access.client.rememberPayment(item.key, siteId);
      window.location.assign(target);
    } catch (failure) {
      setError(actionError(access, failure));
      setBusy(false);
    }
  }

  async function tell(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const fields = new FormData(event.currentTarget);
    const body = new FormData();
    body.append("key", item.key);
    const reference = String(fields.get("reference") ?? "").trim();
    if (reference) body.append("reference", reference);
    const proof = fields.get("proof");
    if (proof instanceof File && proof.size > 0) body.append("proof", proof);
    try {
      await access.client.portal(`${base}/paid`, "POST", body);
      setSent(true);
      setTelling(false);
      onChange();
    } catch (failure) {
      setError(actionError(access, failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="row stack">
      <div className="body">
        <b>{item.concept}</b>
        <div className={state === "overdue" ? "late small" : "mute small"}>
          {state === "review"
            ? `En revisión${item.review?.reference ? ` · ${item.review.reference}` : ""}`
            : item.due_on
              ? `${state === "overdue" ? "Venció el" : "Vence el"} ${formatDay(item.due_on)}`
              : state === "overdue"
                ? "Vencido"
                : "Pendiente"}
        </div>
      </div>
      <div className="value">{money(item.amount_cop)}</div>
      {state !== "review" ? (
        <div className="acts">
          {transfer ? (
            <button type="button" className="link" aria-expanded={telling} onClick={() => setTelling((open) => !open)}>
              Ya pagué
            </button>
          ) : null}
          {online ? (
            <button type="button" className={primary ? "act" : "soft"} disabled={busy} onClick={() => void pay()}>
              Pagar
            </button>
          ) : null}
        </div>
      ) : null}
      {telling ? (
        <form className="subform" onSubmit={(event) => void tell(event)}>
          <label>
            Referencia del pago (opcional)
            <input name="reference" maxLength={120} autoComplete="off" />
          </label>
          <label>
            Comprobante (opcional)
            <input name="proof" type="file" accept="image/*,application/pdf" />
          </label>
          <button type="submit" className="soft" disabled={busy}>
            Avisar a {provider}
          </button>
        </form>
      ) : null}
      {sent ? (
        <p className="ok" role="status">
          Aviso enviado. Queda en revisión y te confirman por el chat.
        </p>
      ) : null}
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
    </li>
  );
}

interface Receipt {
  title: string;
  facts: [string, string][];
  note: string;
  file: Response;
}

export default function Payments({ access, base, siteId, overview, provider, onChange, scope: wanted, onScope, credits, onBack, backLabel }: { access: PanelAccess; base: string; siteId: number; overview: Overview; provider: string; onChange: () => void; scope: string; onScope: (scope: string) => void; credits: boolean; onBack?: () => void; backLabel?: string }) {
  const history = useResource<{ payments: PaymentRow[] }>(access, `${base}/payments`);
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  const [error, setError] = useState("");
  const firstPayable = overview.pending.find((item) => !item.review)?.key;
  const scope = wanted === "credits" && !credits ? "due" : wanted;
  const [rail, setRail] = useState("");
  const paid = history.data?.payments ?? [];
  const rails = [...new Set(paid.map((row) => railLabel(row.rail)).filter(Boolean))];
  const filters = scope === "paid" && rails.length > 1 ? [{ key: "", label: "Todos los medios" }, ...rails.map((label) => ({ key: label, label }))] : [];

  async function show(row: PaymentRow) {
    setError("");
    try {
      const response = await access.client.portalFile(`${base}/payments/${row.receipt_id}/document`);
      const file = response.clone();
      if (!(response.headers.get("content-type") ?? "").includes("text/html")) return await openFile(response, "comprobante.pdf");
      const page = new DOMParser().parseFromString(await response.text(), "text/html");
      const values = [...page.querySelectorAll("dd")];
      setReceipt({
        title: page.querySelector("h1")?.textContent ?? "Comprobante de pago",
        facts: [...page.querySelectorAll("dt")].map((term, index) => [term.textContent ?? "", values[index]?.textContent ?? ""]),
        note: page.querySelector("small")?.textContent ?? "",
        file,
      });
    } catch (failure) {
      setError(actionError(access, failure));
    }
  }

  return (
    <div className="list">
      <ViewHead
        onBack={onBack}
        backLabel={backLabel}
        title="Pagos"
        views={[
          { key: "due", label: "Por pagar", count: overview.pending.length },
          { key: "paid", label: "Pagados", count: history.data?.payments.length },
          ...(credits ? [{ key: "credits", label: "Créditos" }] : []),
        ]}
        view={scope}
        onView={onScope}
        filters={filters}
        filter={rail}
        onFilter={setRail}
      />
      <div hidden={scope !== "due"}>
        {overview.pending.length === 0 ? (
          <p className="mute">No tienes pagos pendientes.</p>
        ) : (
          <>
            <ul className="cards">
              {overview.pending.map((item) => (
                <PendingRow key={item.key} access={access} base={base} siteId={siteId} item={item} online={overview.can_pay_online === true} transfer={takesTransfer(overview)} primary={item.key === firstPayable} provider={provider} onChange={onChange} />
              ))}
            </ul>
            {howToPay(overview, provider) ? <p className="note">{howToPay(overview, provider)}</p> : null}
          </>
        )}
      </div>
      <div hidden={scope !== "paid"}>
        {history.loading ? <Loading /> : null}
        {history.error ? <Problem message={history.error.message} retry={history.reload} /> : null}
        {history.data && history.data.payments.length === 0 ? <p className="mute">Cuando pagues un cobro, aquí queda con su comprobante.</p> : null}
        <ul className={paid.length ? "cards" : undefined}>
          {paid.filter((row) => !rail || railLabel(row.rail) === rail).map((row) => (
            <li className="row" key={`${row.key}-${row.receipt_id ?? row.paid_at}`}>
              <div className="body">
                <b>{row.concept}</b>
                <div className="mute small">{[row.paid_at ? formatDay(row.paid_at) : "", railLabel(row.rail)].filter(Boolean).join(" · ")}</div>
              </div>
              <div className="value">
                {money(row.amount_cop)}
                {row.receipt_id ? (
                  <button type="button" className="link" onClick={() => void show(row)} aria-label={`Ver comprobante ${row.receipt_number ?? ""} de ${row.concept}`}>
                    Ver comprobante
                  </button>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
      {scope === "credits" ? <Credits access={access} base={base} siteId={siteId} onChanged={onChange} /> : null}
      {receipt ? (
        <Modal title={receipt.title} onClose={() => setReceipt(null)}>
          <dl className="facts">
            {receipt.facts.map(([term, value]) => (
              <div key={term}>
                <dt>{term}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <p className="mute small">{receipt.note}</p>
          <button type="button" className="soft" onClick={() => void openFile(receipt.file.clone(), "comprobante.html")}>
            Descargar
          </button>
        </Modal>
      ) : null}
    </div>
  );
}
