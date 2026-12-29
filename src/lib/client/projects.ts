import { formatDay, fromCents, missingMaterials, type ProjectStart } from "./rules.ts";

export interface Proof {
  title?: string;
  type?: string;
  url?: string;
  text?: string;
  file_id?: number;
  file_name?: string;
}

export interface NextService {
  name: string;
  amount_cents: number;
  interval: string;
  first_charge_days?: number;
}

export interface Review {
  status: string;
  report: string | null;
  proofs: Proof[];
  photo_ids: number[];
  billing_cents: number | null;
  next_services: NextService[];
  requires_code: boolean;
  expires_at: string | null;
}

export interface Stage {
  id: number;
  name: string;
  status: string;
  rounds: { included: number | null; used: number };
  review: Review | null;
  change_quote: { amount_cents: number; reason?: string; round?: number } | null;
  changes_in_review: boolean;
}

export interface Delivery {
  delivered_at: string;
  stages: { name: string; report: string | null; accepted_at: string | null; accepted_by: string | null; proofs: Proof[] }[];
  next_services: NextService[];
}

export interface Project {
  id: number;
  number: string | null;
  name: string;
  status: string;
  waiting_for_you: boolean;
  due_on: string | null;
  stages: Stage[];
  delivery: Delivery | null;
}

export type Wait =
  | { kind: "review"; start: ProjectStart; stage: Stage }
  | { kind: "price"; start: ProjectStart; stage: Stage }
  | { kind: "materials"; start: ProjectStart; missing: number };

export type Decision = "approve" | "changes" | "price";

export const CHANGES_MAX = 500;
export const STATEMENT = "Acepto este documento en los términos descritos. Entiendo que mi aceptación queda registrada con mi nombre, la fecha y la huella de mi conexión.";

const APPROVED = ["accepted", "billed", "paid"];

export function secureLink(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.username === "" && url.password === "" ? url.href : null;
  } catch {
    return null;
  }
}

export function readProject(value: unknown): Project | null {
  const row = value && typeof value === "object" ? (value as Project) : null;
  return row && typeof row.id === "number" && Array.isArray(row.stages) ? row : null;
}

export function canReview(stage: Stage): boolean {
  return stage.status === "submitted" && stage.review?.status === "pending";
}

export function reviewExpired(stage: Stage): boolean {
  return stage.status === "submitted" && stage.review?.status === "expired";
}

export function isApproved(stage: Stage): boolean {
  return APPROVED.includes(stage.status);
}

export function roundsLeft(stage: Stage): number | null {
  return stage.rounds.included === null ? null : Math.max(0, stage.rounds.included - stage.rounds.used);
}

export function fingerprint(stage: Stage): string {
  const review = stage.review;
  return JSON.stringify([
    stage.name,
    stage.status,
    stage.rounds.included,
    stage.rounds.used,
    review && [review.status, review.report, review.proofs, review.photo_ids, review.billing_cents, review.next_services, review.requires_code, review.expires_at],
    stage.change_quote && [stage.change_quote.amount_cents, stage.change_quote.reason ?? null, stage.change_quote.round ?? null],
  ]);
}

export function pauseOf(project: Project): "silence" | "team" | null {
  if (project.status !== "paused") return null;
  return project.waiting_for_you ? "silence" : "team";
}

export function takesMaterials(start: ProjectStart, project: Project | null): boolean {
  const status = project?.status ?? start.project?.status;
  return status === "active" || (project !== null && pauseOf(project) === "silence");
}

export function waitOf(start: ProjectStart, project: Project | null): Wait | null {
  if (project && (project.status === "active" || pauseOf(project) === "silence")) {
    const review = project.stages.find(canReview);
    if (review) return { kind: "review", start, stage: review };
    const price = project.stages.find((stage) => stage.change_quote);
    if (price) return { kind: "price", start, stage: price };
  }
  const missing = missingMaterials(start);
  return missing > 0 && takesMaterials(start, project) ? { kind: "materials", start, missing } : null;
}

export function currentStage(project: Project): Stage | null {
  return project.stages.find((stage) => !isApproved(stage)) ?? null;
}

export function stageText(stage: Stage): string {
  if (isApproved(stage)) return "Aprobada";
  if (reviewExpired(stage)) return "Venció el plazo";
  if (stage.status === "submitted") return "Espera tu revisión";
  if (stage.change_quote) return "Espera tu respuesta";
  if (stage.changes_in_review) return "Revisamos tus cambios";
  if (stage.status === "in_progress") return stage.rounds.used > 0 ? "Aplicamos tus cambios" : "En curso";
  return "Sigue después";
}

export function progressText(project: Project): string {
  if (project.stages.length === 0) return "";
  const at = project.stages.findIndex((stage) => !isApproved(stage));
  return at < 0 ? "Todas las etapas aprobadas" : `Etapa ${at + 1} de ${project.stages.length}`;
}

export function nowText(project: Project): string {
  if (pauseOf(project) === "team") return "El trabajo está en pausa por ahora. Si tienes dudas, escríbenos por el chat.";
  if (project.status === "finished") return "Este trabajo ya terminó.";
  if (project.status === "cancelled") return "Este trabajo se canceló.";
  const stage = currentStage(project);
  if (!stage) return "Ya aprobaste todas las etapas. Estamos cerrando la entrega.";
  if (reviewExpired(stage)) return `Venció el plazo para responder «${stage.name}». Escríbenos por el chat y te la enviamos de nuevo.`;
  if (pauseOf(project) === "silence") return "El trabajo está en pausa. Escríbenos por el chat y lo retomamos con una fecha nueva.";
  if (stage.changes_in_review) return `Estamos revisando los cambios que pediste en «${stage.name}». Aquí verás cómo siguen.`;
  if (stage.status === "in_progress" && stage.rounds.used > 0) return `Estamos aplicando tus cambios en «${stage.name}». Cuando estén listos, los revisas aquí.`;
  if (stage.status === "in_progress") return `Estamos trabajando en «${stage.name}». Cuando esté lista, la revisas aquí.`;
  return `Sigue «${stage.name}».`;
}

export function dueText(project: Project, today = new Date()): string | null {
  if (["finished", "cancelled"].includes(project.status)) return null;
  if (project.status === "paused") return "por confirmar al retomar";
  return project.due_on ? formatDay(project.due_on, today) : "por confirmar";
}

export function serviceText(service: NextService): string {
  const every: Record<string, string> = { monthly: "al mes", quarterly: "cada tres meses", yearly: "al año" };
  return `${service.name}, ${fromCents(service.amount_cents)} ${every[service.interval] ?? ""}`.trim();
}

export function firstCharge(service: NextService): string {
  const days = service.first_charge_days;
  if (typeof days !== "number") return "";
  return days <= 1 ? "Primer cobro al día siguiente de la entrega" : `Primer cobro ${days} días después de la entrega`;
}

export function approvalLines(stage: Stage): string[] {
  const lines: string[] = [];
  const cents = stage.review?.billing_cents ?? null;
  const extra = stage.rounds.included !== null && stage.rounds.used > stage.rounds.included;
  if (cents !== null && cents > 0) lines.push(`Al aprobar se genera un cobro de ${fromCents(cents)}.`);
  else if (cents === null) lines.push("Aprobar puede generar un cobro. Si no tienes claro el valor, pregúntanos antes por el chat.");
  else if (!extra) lines.push("Esta etapa no tiene un valor por cobrar.");
  if (extra) lines.push("También se cobran los cambios adicionales que hayas aceptado en esta etapa.");
  for (const service of stage.review?.next_services ?? []) lines.push([`Después sigue ${serviceText(service)}.`, firstCharge(service) && `${firstCharge(service)}.`].filter(Boolean).join(" "));
  return lines;
}

export function roundText(stage: Stage): string {
  const left = roundsLeft(stage);
  if (left === null) return "";
  if (left === 0) return "Ya usaste las rondas incluidas: otros cambios se cotizan aparte.";
  return left === 1 ? `Te queda 1 ronda de cambios de ${stage.rounds.included}.` : `Te quedan ${left} rondas de cambios de ${stage.rounds.included}.`;
}

export function sendingText(stage: Stage): string {
  const left = roundsLeft(stage);
  if (left === null) return "Los recibimos juntos, como una sola lista.";
  if (left === 0) return "Se cotizan aparte. Verás el valor aquí y decides antes de que los hagamos.";
  if (left === 1) return "Es tu última ronda incluida. Lo que pidas después se cotiza aparte.";
  return `Usas 1 ronda. Después te ${left === 2 ? "queda 1" : `quedan ${left - 1}`}.`;
}

export function changesProblem(text: string): string | null {
  const size = text.trim().length;
  if (size < 3) return "Escribe qué quieres cambiar.";
  return size > CHANGES_MAX ? `La lista pasa de ${CHANGES_MAX} letras. Acórtala un poco.` : null;
}

export function settled(kind: Decision, shown: Stage, fresh: Stage): boolean {
  if (kind === "approve") return isApproved(fresh);
  if (kind === "changes") return fresh.rounds.used > shown.rounds.used;
  return shown.change_quote !== null && fresh.change_quote === null;
}
