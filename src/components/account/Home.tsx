"use client";

import { useState } from "react";
import { inProgress } from "@/lib/client/projects";
import type { NavEntry, PanelTab } from "@/lib/client/panel";
import { shortDay } from "@/lib/client/certificates";
import { formatDay, INTERVALS, money, nextCharge, renewal, type Overview, type ProjectStart, type Service } from "@/lib/client/rules";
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

function serviceLine(service: Service): { text: string; late: boolean } {
  const late = renewal(service).late;
  const when = service.status === "paused" ? "En pausa" : service.status === "active" && service.next_on ? `${late ? "Venció " : ""}${shortDay(service.next_on)}` : "";
  return { text: [INTERVALS[service.interval], when].filter(Boolean).join(" · "), late };
}

export interface AppTile extends NavEntry {
  count?: number;
}

const AREAS: Partial<Record<PanelTab, string>> = { customers: "sell", quotes: "sell", work: "run" };

export function Apps({ apps, onApp }: { apps: AppTile[]; onApp: (key: PanelTab) => void }) {
  if (apps.length === 0) return null;
  return (
    <ul className="apps" aria-label="Accesos">
      {apps.map((app) => (
        <li key={app.key}>
          <button type="button" data-app={app.key} onClick={() => onApp(app.key)}>
            <span className={`app-icon area-${app.area ?? AREAS[app.key] ?? "none"}`}>
              <Icon name={app.icon} />
              {app.count ? <span className="app-count">{app.count > 99 ? "99+" : app.count}</span> : null}
            </span>
            <span>{app.label}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export default function Home({ access, base, overview, starts, projects, provider, apps, onApp, onPayments, onWork, onWorks }: { access: PanelAccess; base: string; overview: Overview; starts: ProjectStart[]; projects: Projects; provider: string; apps: AppTile[]; onApp: (key: PanelTab) => void; onPayments: () => void; onWork: (id: number) => void; onWorks: () => void }) {
  const detail = (start: ProjectStart) => (start.project ? (projects.rows[start.project.id]?.project ?? null) : null);
  const running = starts.find((start) => inProgress(detail(start)));
  const others = starts.filter((start) => start.id !== running?.id && (detail(start)?.status ?? start.project?.status) !== "cancelled");
  const charge = nextCharge(overview);

  return (
    <div className="home">
      {apps.length > 0 ? (
        <div className="first">
          <Apps apps={apps} onApp={onApp} />
        </div>
      ) : null}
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
                const due = serviceLine(service);
                const look = serviceLook(service);
                return (
                  <li className="row" key={service.key} id={`service-${service.key}`} tabIndex={-1}>
                    <span className={`tile area-${look.area}`}>
                      <Icon name={look.icon} />
                    </span>
                    <div className="body">
                      <b>{service.name}</b>
                      <div className={due.late ? "late small clip" : "mute small clip"}>{due.text}</div>
                    </div>
                    <div className="value">{money(service.amount_cop)}</div>
                  </li>
                );
              })}
            </ul>
          </section>
        ) : (
          <p className="mute">Cuando {provider} registre tus servicios, verás aquí su valor y su renovación.</p>
        )}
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
