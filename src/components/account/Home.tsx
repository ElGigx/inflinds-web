"use client";

import { useEffect, useState, type FormEvent } from "react";
import { checkoutTarget, webLink } from "@/lib/client/entry";
import { formatDay, fromCents, missingMaterials, money, needsPayment, needsPurchaseOrder, railLabel, nextAction, nextCharge, renewal, STEP_TEXT, sumPending, type Material, type Overview, type ProjectStart, type RequestRow, type StartPayment } from "@/lib/client/rules";
import { actionError, Icon, useResource, type PanelAccess } from "./parts";

interface Loyalty {
  active: boolean;
  balance: number;
  expiring: { points: number; on: string | null } | null;
  terms: string | null;
  rewards: { id: number; name: string; points_cost: number; can_redeem: boolean }[];
  coupons: { code: string; ends_on: string | null; state: string }[];
}

function Points({ access, base }: { access: PanelAccess; base: string }) {
  const { data, reload } = useResource<Loyalty>(access, `${base}/loyalty`);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  if (!data || typeof data.balance !== "number" || !Array.isArray(data.coupons) || !Array.isArray(data.rewards)) return null;
  if (!data.active && data.balance === 0 && data.coupons.length === 0) return null;

  async function redeem(reward: number) {
    setBusy(true);
    setNote("");
    try {
      const done = await access.client.portal<{ code: string; ends_on: string | null }>(`${base}/loyalty/redeem`, "POST", { reward_id: reward, request_id: crypto.randomUUID() });
      setNote(`Listo. Tu cupón es ${done.code}${done.ends_on ? ` y vale hasta el ${formatDay(done.ends_on)}` : ""}. Díselo al negocio o úsalo en tu pedido.`);
      reload();
    } catch (failure) {
      setNote(actionError(access, failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="extra">
      <h3>Tus puntos</h3>
      <p>
        <b>{data.balance}</b> {data.balance === 1 ? "punto" : "puntos"}
      </p>
      {data.expiring && data.expiring.points > 0 ? (
        <p className="mute small">
          {data.expiring.points} {data.expiring.points === 1 ? "punto vence" : "puntos vencen"} el {formatDay(data.expiring.on)}.
        </p>
      ) : null}
      <ul>
        {data.coupons
          .filter((coupon) => coupon.state === "valid")
          .map((coupon) => (
            <li className="row" key={coupon.code}>
              <div className="body">
                <b>Cupón {coupon.code}</b>
                <div className="mute small">{coupon.ends_on ? `Vale hasta el ${formatDay(coupon.ends_on)}` : ""}</div>
              </div>
            </li>
          ))}
        {data.active
          ? data.rewards.map((reward) => (
              <li className="row" key={reward.id}>
                <div className="body">
                  <b>{reward.name}</b>
                  <div className="mute small">{reward.points_cost} puntos</div>
                </div>
                <button type="button" className="soft" disabled={busy || !reward.can_redeem} onClick={() => void redeem(reward.id)}>
                  Canjear
                </button>
              </li>
            ))
          : null}
      </ul>
      {note ? <p role="status">{note}</p> : null}
      {data.terms ? <p className="mute small">{data.terms}</p> : null}
    </section>
  );
}

function Upload({ access, path, label, material, onDone }: { access: PanelAccess; path: string; label: string; material: Material | null; onDone: () => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const kind = material?.kind ?? "file";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const file = form.get("file");
    if (kind === "file" && !(file instanceof File && file.size > 0)) return setError("Adjunta el archivo.");
    setBusy(true);
    setError("");
    try {
      await access.client.portal(path, "POST", form);
      onDone();
    } catch (failure) {
      setError(actionError(access, failure));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="subform" onSubmit={(event) => void submit(event)} noValidate>
      <label>
        {label}
        {kind === "file" ? <input type="file" name="file" /> : kind === "link" ? <input type="url" name="url" maxLength={500} placeholder="https://" /> : <textarea name="text" maxLength={5000} rows={3} />}
      </label>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      <button type="submit" className="soft" disabled={busy}>
        Enviar
      </button>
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
            className="soft"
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

function Projects({ access, base, starts, provider, onDone }: { access: PanelAccess; base: string; starts: ProjectStart[]; provider: string; onDone: () => void }) {
  if (starts.length === 0) return null;

  return (
    <section className="extra" id="projects" tabIndex={-1}>
      <h3>Tus proyectos</h3>
      <ul>
        {starts.map((start) => (
          <li className="project" key={start.id}>
            <div className="row">
              <span className="tile blue">
                <Icon name="work" />
              </span>
              <div className="body">
                <b>{start.project?.name ?? "Proyecto por arrancar"}</b>
                <div className="mute small">{start.next_step ? (STEP_TEXT[start.next_step.state] ?? "En curso") : "En curso"}</div>
              </div>
              {start.next_step && start.next_step.state !== "started" && start.next_step.amount_cents > 0 ? <div className="value">{fromCents(start.next_step.amount_cents)}</div> : null}
            </div>
            {needsPayment(start) && start.next_step?.payment ? <ChargeHelp payment={start.next_step.payment} provider={provider} onLeave={access.client.forgetPayment} /> : null}
            {start.next_step?.reason ? <p className="late small">{start.next_step.reason}</p> : null}
            {needsPurchaseOrder(start) ? <Upload access={access} path={`${base}/project-starts/${start.id}/purchase-order`} label="Orden de compra" material={null} onDone={onDone} /> : null}
            {start.materials.length > 0 ? (
              <ul className="materials">
                {start.materials.map((material) => (
                  <li key={material.id}>
                    {material.status === "pending" ? (
                      <Upload access={access} path={`${base}/project-materials/${material.id}`} label={`${material.label}${material.required ? "" : " (opcional)"}`} material={material} onDone={onDone} />
                    ) : (
                      <p className="small">
                        <Icon name="tick" /> {material.label}
                        {webLink(material.url) ? (
                          <a className="link" href={webLink(material.url) as string} target="_blank" rel="noopener noreferrer">
                            Ver enlace
                          </a>
                        ) : null}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function Home({ access, base, overview, requests, starts, provider, onPayments, onRequest, onNew, onProjects, onStarts }: { access: PanelAccess; base: string; overview: Overview; requests: RequestRow[]; starts: ProjectStart[]; provider: string; onPayments: () => void; onRequest: (id: number) => void; onNew: () => void; onProjects: () => void; onStarts: () => void }) {
  const action = nextAction(overview, requests, starts);
  const charge = nextCharge(overview);
  const empty = overview.services.length === 0 && overview.pending.length === 0 && requests.length === 0 && starts.length === 0;

  const card = (tone: string, kicker: string, title: string, amount: string, label: string, run: () => void) => (
    <section className={`first next ${tone}`}>
      <div className="mute strong">{kicker}</div>
      <h2>{title}</h2>
      <div className="foot">
        <span className="num">{amount}</span>
        <button type="button" className="act" onClick={run}>
          {label}
        </button>
      </div>
    </section>
  );

  const concept = (items: { concept: string }[]) => (items.length === 1 ? items[0].concept : `${items[0].concept} y ${items.length - 1} más`);

  return (
    <div className="home">
      {action.kind === "overdue"
        ? card("orange", action.items[0].due_on ? `Un pago venció el ${formatDay(action.items[0].due_on)}` : "Tienes un pago vencido", concept(action.items), money(sumPending(action.items)), "Pagar", onPayments)
        : action.kind === "proposal"
          ? card("magenta", "Tienes una propuesta", action.request.title, action.request.quoted_price_cop != null ? money(action.request.quoted_price_cop) : "", "Ver propuesta", () => onRequest(action.request.id))
          : action.kind === "order"
            ? card("orange", STEP_TEXT[action.start.next_step?.state ?? ""] ?? "Falta un paso", action.start.project?.name ?? "Tu proyecto", "", "Enviar orden", onProjects)
            : action.kind === "charge"
              ? card("magenta", STEP_TEXT[action.start.next_step?.state ?? ""] ?? "Hay un cobro por pagar", action.start.project?.name ?? "Tu proyecto", fromCents(action.start.next_step?.amount_cents ?? 0), "Ver cómo pagar", onProjects)
            : action.kind === "materials"
              ? card("magenta", "Tu proyecto necesita material", action.start.project?.name ?? "Tu proyecto", `${missingMaterials(action.start)} por enviar`, "Enviar material", onProjects)
              : action.kind === "due"
                ? card("magenta", "Tienes un pago pendiente", concept(action.items), money(sumPending(action.items)), "Ver pago", onPayments)
                : empty
                  ? card("magenta", `Aún no hay servicios con ${provider}`, "¿Qué necesitas?", "", "Pedir un trabajo", onNew)
                  : (
                    <section className="first done">
                      <span className="tile ok-tile">
                        <Icon name="tick" />
                      </span>
                      <div>
                        <h2>Todo al día</h2>
                        <div className="mute">Nada pendiente de tu parte</div>
                      </div>
                    </section>
                  )}
      {charge ? (
        <section className="night">
          <div>
            <div className="lbl">Próximo cobro</div>
            <div className="num">{formatDay(charge.on)}</div>
          </div>
          <span className="num sum">{money(charge.amount)}</span>
          <button type="button" className="link" onClick={onPayments}>
            Ver detalle
          </button>
        </section>
      ) : null}
      <div className="services">
        {overview.services.length > 0 ? (
          <section>
            <h3>Tus servicios</h3>
            <ul>
              {overview.services.map((service) => {
                const due = renewal(service);
                return (
                  <li className="row" key={service.key} id={`service-${service.key}`} tabIndex={-1}>
                    <span className="tile blue">
                      <Icon name="service" />
                    </span>
                    <div className="body">
                      <b>{service.name}</b>
                      <div className={due.late ? "late small" : "mute small"}>{due.text}</div>
                    </div>
                    <div className="value">{money(service.amount_cop)}</div>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : !empty ? (
          <p className="mute">Cuando {provider} registre tus servicios, verás aquí su valor y su renovación.</p>
        ) : null}
        <Projects access={access} base={base} starts={starts} provider={provider} onDone={onStarts} />
        <Points key={base} access={access} base={base} />
      </div>
    </div>
  );
}
