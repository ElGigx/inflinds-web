"use client";

import { useState } from "react";
import { answerBy, currentStage, dueText, inProgress, nowText, progressText, resumable, waitOf } from "@/lib/client/projects";
import { formatDay, fromCents, money, nextAction, nextCharge, renewal, STEP_TEXT, sumPending, type Overview, type ProjectStart, type RequestRow } from "@/lib/client/rules";
import { serviceLook } from "@/lib/client/panel";
import { actionError, Icon, useResource, type PanelAccess } from "./parts";
import { rowText, type Projects } from "./Work";

interface Loyalty {
  active: boolean;
  balance: number;
  expiring: { points: number; on: string | null } | null;
  terms: string | null;
  rewards: { id: number; name: string; points_cost: number; can_redeem: boolean }[];
  coupons: { code: string; ends_on: string | null; state: string }[];
}

const SHOWN = 5;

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

export default function Home({ access, base, overview, requests, starts, projects, provider, onPayments, onRequest, onNew, onWork, onWorks }: { access: PanelAccess; base: string; overview: Overview; requests: RequestRow[]; starts: ProjectStart[]; projects: Projects; provider: string; onPayments: () => void; onRequest: (id: number) => void; onNew: () => void; onWork: (id: number) => void; onWorks: () => void }) {
  const detail = (start: ProjectStart) => (start.project ? (projects.rows[start.project.id]?.project ?? null) : null);
  const waits = starts.flatMap((start) => waitOf(start, detail(start)) ?? []);
  const action = nextAction(overview, requests, starts, waits);
  const running = action.kind === "clear" ? starts.find((start) => inProgress(detail(start))) : undefined;
  const work = running ? detail(running) : null;
  const paused = (start: ProjectStart) => {
    const project = detail(start);
    return project !== null && resumable(project);
  };
  const shown = "start" in action ? action.start.id : running?.id;
  const others = starts.filter((start) => start.id !== shown && (detail(start)?.status ?? start.project?.status) !== "cancelled");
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
            ? card("orange", STEP_TEXT[action.start.next_step?.state ?? ""] ?? "Falta un paso", action.start.project?.name ?? "Tu proyecto", "", "Enviar orden", () => onWork(action.start.id))
            : action.kind === "charge"
              ? card("magenta", STEP_TEXT[action.start.next_step?.state ?? ""] ?? "Hay un cobro por pagar", action.start.project?.name ?? "Tu proyecto", fromCents(action.start.next_step?.amount_cents ?? 0), "Ver cómo pagar", () => onWork(action.start.id))
            : action.kind === "materials"
              ? card("magenta", paused(action.start) ? "En pausa mientras llega tu material" : action.missing === 1 ? "Falta un material tuyo" : `Faltan ${action.missing} materiales tuyos`, action.start.project?.name ?? "Tu trabajo", "", "Enviar material", () => onWork(action.start.id))
              : action.kind === "review"
              ? card("magenta", answerBy(action.stage.review), `Revisa «${action.stage.name}»`, "", "Revisar", () => onWork(action.start.id))
              : action.kind === "price"
              ? card("orange", "Un cambio se cotiza aparte", action.stage.name, fromCents(action.stage.change_quote?.amount_cents ?? 0), "Ver el valor", () => onWork(action.start.id))
              : action.kind === "due"
                ? card("magenta", "Tienes un pago pendiente", concept(action.items), money(sumPending(action.items)), "Ver pago", onPayments)
                : empty
                  ? card("magenta", `Aún no hay servicios con ${provider}`, "¿Qué necesitas?", "", "Pedir un trabajo", onNew)
                  : work && running ? (
                    <section className="first next state">
                      <div className="mute strong">{work.name}</div>
                      <h2>{currentStage(work)?.name ?? "En cierre"}</h2>
                      <p>{nowText(work)}</p>
                      <div className="foot">
                        <span className="small">
                          {[progressText(work), dueText(work) ? `Entrega: ${dueText(work)?.toLowerCase()}` : ""].filter(Boolean).join(" · ")}
                        </span>
                        <button type="button" className="soft" onClick={() => onWork(running.id)}>
                          Ver trabajo
                        </button>
                      </div>
                    </section>
                  ) : (
                    <section className="first done">
                      <span className="tile area-none">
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
            <ul className="cards">
              {overview.services.map((service) => {
                const due = renewal(service);
                const look = serviceLook(service);
                return (
                  <li className="row" key={service.key} id={`service-${service.key}`} tabIndex={-1}>
                    <span className={`tile area-${look.area}`}>
                      <Icon name={look.icon} />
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
        {others.length > 0 ? (
          <section>
            <h3>Tus trabajos</h3>
            <ul>
              {others.slice(0, SHOWN).map((start) => (
                <li className="row" key={start.id}>
                  <button type="button" className="body open" onClick={() => onWork(start.id)}>
                    <b>{start.project?.name ?? "Trabajo por arrancar"}</b>
                    <span className="mute small">{rowText(start, detail(start))}</span>
                  </button>
                </li>
              ))}
            </ul>
            {others.length > SHOWN ? (
              <button type="button" className="link" onClick={onWorks}>
                Ver todos
              </button>
            ) : null}
          </section>
        ) : null}
        <Points key={base} access={access} base={base} />
      </div>
    </div>
  );
}
