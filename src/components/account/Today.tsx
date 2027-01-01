"use client";

import { useState, type ReactNode } from "react";
import { dueRows, shortDay, type Dues } from "@/lib/client/certificates";
import { attention, type AttentionTarget } from "@/lib/client/panel";
import { answerBy, currentStage, dueText, inProgress, nowText, progressText, resumable, waitOf } from "@/lib/client/projects";
import { formatDay, fromCents, money, nextAction, STEP_TEXT, sumPending, type Overview, type ProjectStart, type RequestRow } from "@/lib/client/rules";
import { Icon, type PanelAccess } from "./parts";
import type { Projects } from "./Work";
import WorkHome, { Block } from "./WorkHome";

interface Props {
  access: PanelAccess;
  base: string;
  overview: Overview | null;
  requests: RequestRow[];
  starts: ProjectStart[];
  projects: Projects;
  provider: string;
  heading?: string;
  customers: boolean;
  quotes: boolean;
  dues: Dues | null;
  held?: boolean;
  certificatesArea: string;
  onCertificates: (view: string) => void;
  onTarget: (target: AttentionTarget) => void;
  onNew: () => void;
  onRecord: (tab: "customers" | "quotes", item: number) => void;
  onView: (tab: "customers" | "quotes", view: string) => void;
}

export default function Today({ access, base, overview, requests, starts, projects, provider, heading = "Hoy", customers, quotes, dues, held, certificatesArea, onCertificates, onTarget, onNew, onRecord, onView }: Props) {
  const detail = (start: ProjectStart) => (start.project ? (projects.rows[start.project.id]?.project ?? null) : null);
  const waits = starts.flatMap((start) => waitOf(start, detail(start)) ?? []);
  const paused = (start: ProjectStart) => {
    const project = detail(start);
    return project !== null && resumable(project);
  };
  const [all, setAll] = useState(false);
  const expiring = dueRows(dues);
  const shown: string[] = [];
  const work = (id: number) => () => onTarget({ kind: "work", id });
  const payments = () => onTarget({ kind: "payments" });
  const concept = (items: { concept: string }[]) => (items.length === 1 ? items[0].concept : `${items[0].concept} y ${items.length - 1} más`);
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

  const done = (
    <section className="first done">
      <span className="tile area-none">
        <Icon name="tick" />
      </span>
      <div>
        <h2>Todo al día</h2>
        <div className="mute">Nada pendiente de tu parte</div>
      </div>
    </section>
  );
  let first: ReactNode = null;
  if (overview) {
    const action = nextAction(overview, requests, starts, waits);
    const running = action.kind === "clear" ? starts.find((start) => inProgress(detail(start))) : undefined;
    const active = running ? detail(running) : null;
    const empty = overview.services.length === 0 && overview.pending.length === 0 && requests.length === 0 && starts.length === 0;
    if (action.kind === "overdue" || action.kind === "due") shown.push(...action.items.map((item) => `pay-${item.key}`));
    if (action.kind === "proposal") shown.push(`request-${action.request.id}`);
    if (action.kind === "order" || action.kind === "charge") shown.push(`start-${action.start.id}`);
    if (action.kind === "materials" || action.kind === "review" || action.kind === "price") shown.push(`wait-${action.start.id}-${action.kind}`);
    first =
      action.kind === "overdue"
        ? card("orange", action.items[0].due_on ? `Un pago venció el ${formatDay(action.items[0].due_on)}` : "Tienes un pago vencido", concept(action.items), money(sumPending(action.items)), "Pagar", payments)
        : action.kind === "proposal"
          ? card("magenta", "Tienes una propuesta", action.request.title, action.request.quoted_price_cop != null ? money(action.request.quoted_price_cop) : "", "Ver propuesta", () => onTarget({ kind: "request", id: action.request.id }))
          : action.kind === "order"
            ? card("orange", STEP_TEXT[action.start.next_step?.state ?? ""] ?? "Falta un paso", action.start.project?.name ?? "Tu proyecto", "", "Enviar orden", work(action.start.id))
            : action.kind === "charge"
              ? card("magenta", STEP_TEXT[action.start.next_step?.state ?? ""] ?? "Hay un cobro por pagar", action.start.project?.name ?? "Tu proyecto", fromCents(action.start.next_step?.amount_cents ?? 0), "Ver cómo pagar", work(action.start.id))
              : action.kind === "materials"
                ? card("magenta", paused(action.start) ? "En pausa mientras llega tu material" : action.missing === 1 ? "Falta un material tuyo" : `Faltan ${action.missing} materiales tuyos`, action.start.project?.name ?? "Tu trabajo", "", "Enviar material", work(action.start.id))
                : action.kind === "review"
                  ? card("magenta", answerBy(action.stage.review), `Revisa «${action.stage.name}»`, "", "Revisar", work(action.start.id))
                  : action.kind === "price"
                    ? card("orange", "Un cambio se cotiza aparte", action.stage.name, fromCents(action.stage.change_quote?.amount_cents ?? 0), "Ver el valor", work(action.start.id))
                    : action.kind === "due"
                      ? card("magenta", "Tienes un pago pendiente", concept(action.items), money(sumPending(action.items)), "Ver pago", payments)
                      : empty
                        ? card("magenta", `Aún no hay servicios con ${provider}`, "¿Qué necesitas?", "", "Pedir un trabajo", onNew)
                        : active && running ? (
                          <section className="first next state">
                            <div className="mute strong">{active.name}</div>
                            <h2>{currentStage(active)?.name ?? "En cierre"}</h2>
                            <p>{nowText(active)}</p>
                            <div className="foot">
                              <span className="small">{[progressText(active), dueText(active) ? `Entrega: ${dueText(active)?.toLowerCase()}` : ""].filter(Boolean).join(" · ")}</span>
                              <button type="button" className="soft" onClick={work(running.id)}>
                                Ver trabajo
                              </button>
                            </div>
                          </section>
                        ) : held || customers || quotes || expiring.length > 0 ? null : (
                          done
                        );
  }
  const rest = attention(overview, requests, starts, waits).filter((row) => !shown.includes(row.key));

  return (
    <div className="today-view">
      {heading ? <h2 className="today">{heading}</h2> : null}
      {first}
      {rest.length > 0 ? (
        <ul className="cards">
          {(all ? rest : rest.slice(0, 2)).map((row) => (
            <li key={row.key}>
              <button type="button" className="row-link" onClick={() => onTarget(row.target)}>
                <span className="body">
                  <b>{row.title}</b>
                  <span className={row.late ? "late small" : "mute small"}>{row.detail}</span>
                </span>
                <Icon name="next" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      {!all && rest.length > 2 ? (
        <button type="button" className="link more" onClick={() => setAll(true)}>
          Ver todos {rest.length}
        </button>
      ) : null}
      {dues ? (
        <Block
          title="Certificados"
          icon="award"
          area={certificatesArea}
          count={expiring.length}
          rows={expiring.slice(0, 2).map(({ row, late }) => ({ id: row.id, title: row.recipient_name, detail: `${late ? "Venció" : "Vence"} ${shortDay(row.expires_at)} · ${row.achievement_name}`, late }))}
          onOpen={(id) => onTarget({ kind: "certificates", id })}
          onAll={() => onCertificates(dues.expired.length > 0 ? "expired" : "expiring")}
        />
      ) : null}
      {!customers && !quotes && !overview && dues && expiring.length === 0 ? done : null}
      {customers || quotes ? <WorkHome access={access} base={base} customers={customers} quotes={quotes} clear={overview && first === null && rest.length === 0 && expiring.length === 0 ? done : !overview && expiring.length === 0 ? done : null} onOpen={onRecord} onView={onView} /> : null}
    </div>
  );
}
