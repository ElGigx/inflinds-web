import { formatDay, fromCents, missingMaterials, parseDay, type ProjectStart } from "./rules.ts";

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

export interface CodeState {
  channels: { channel: string; to: string }[];
  sends_left: number;
  next_send_at: string | null;
  expires_at: string | null;
  attempts_left: number | null;
}

export interface Charge {
  total_cents: number;
  lines: { kind: string; name: string; amount_cents: number }[];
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
  pauses_on?: string | null;
  code?: CodeState | null;
  version?: string;
  charge?: Charge;
}

export interface Stage {
  id: number;
  name: string;
  status: string;
  rounds: { included: number | null; used: number };
  review: Review | null;
  change_quote: { amount_cents: number; reason?: string; round?: number; version?: string } | null;
  changes_in_review: boolean;
  change_price_rejected?: boolean;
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
  pause_reason?: string | null;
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

export function answerBy(review: Review | null, today = new Date()): string {
  const pause = parseDay(review?.pauses_on);
  if (pause && pause <= today) return "En pausa hasta que respondas";
  const limit = pause ? review?.pauses_on : review?.expires_at;
  return limit ? `Responde antes del ${formatDay(limit, today)}` : "Te toca responder";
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
    review && [review.status, review.report, review.proofs, review.photo_ids, review.billing_cents, review.next_services, review.requires_code, review.expires_at, review.version ?? null, review.charge ?? null],
    stage.change_quote && [stage.change_quote.amount_cents, stage.change_quote.reason ?? null, stage.change_quote.round ?? null, stage.change_quote.version ?? null],
  ]);
}

export function whatChanged(shown: Stage, fresh: Stage): string[] {
  if (isApproved(fresh) && !isApproved(shown)) return ["Esta etapa ya se aprobó."];
  const lines: string[] = [];
  const differs = (first: unknown, second: unknown) => JSON.stringify(first ?? null) !== JSON.stringify(second ?? null);
  const before = shown.review;
  const after = fresh.review;
  if (before && after) {
    if (before.report !== after.report) lines.push("Cambió lo que te contamos de la etapa.");
    if (differs(before.proofs, after.proofs) || differs(before.photo_ids, after.photo_ids)) lines.push("Cambiaron las pruebas que puedes abrir.");
    const cost = (review: Review) => review.charge?.total_cents ?? review.billing_cents;
    const [was, is] = [cost(before), cost(after)];
    if (was !== is && typeof was === "number" && typeof is === "number") lines.push(`Al aprobar ahora se cobran ${fromCents(is)}, antes ${fromCents(was)}.`);
    else if (differs(before.charge, after.charge)) lines.push("Cambió de dónde sale el cobro.");
    if (differs(before.next_services, after.next_services)) lines.push("Cambió lo que sigue después.");
    if (answerBy(before) !== answerBy(after)) lines.push(`Cambió tu plazo: ${answerBy(after).toLowerCase()}.`);
  }
  if (differs(shown.rounds, fresh.rounds)) lines.push("Cambiaron tus rondas de cambios.");
  const quote = shown.change_quote;
  if (quote && fresh.change_quote) {
    if (quote.amount_cents !== fresh.change_quote.amount_cents) lines.push(`El cambio ahora vale ${fromCents(fresh.change_quote.amount_cents)}, antes ${fromCents(quote.amount_cents)}.`);
    if (differs(quote.reason, fresh.change_quote.reason)) lines.push("Cambió la lista que cotizamos.");
  }
  return lines;
}

export type Answer = { kind: "approve"; stage: Stage; signer: string; code?: string } | { kind: "changes"; stage: Stage; text: string } | { kind: "price"; stage: Stage; accept: boolean };

export function decisionBody(answer: Answer): Record<string, unknown> {
  const version = answer.kind === "price" ? answer.stage.change_quote?.version : answer.stage.review?.version;
  const seen = version ? { version } : {};
  if (answer.kind === "approve") return { signer_name: answer.signer, consent: true, ...(answer.code ? { code: answer.code } : {}), ...seen };
  if (answer.kind === "changes") return { text: answer.text.trim(), ...seen };
  return { decision: answer.accept ? "accept" : "reject", amount_cents: answer.stage.change_quote?.amount_cents, ...seen };
}

export type CodeStep = "none" | "elsewhere" | "write" | "spent" | "nowhere" | "choose" | "send";

export const CODE_WAIT_MAX = 60;

export function codeStep(stage: Stage, now = new Date()): CodeStep {
  if (!stage.review?.requires_code) return "none";
  const code = stage.review.code;
  if (!code) return "elsewhere";
  if (code.expires_at && Date.parse(code.expires_at) > now.getTime() && (code.attempts_left ?? 0) > 0) return "write";
  if (code.sends_left <= 0) return "spent";
  if (code.channels.length === 0) return "nowhere";
  return code.channels.length > 1 ? "choose" : "send";
}

export function codeWait(code: CodeState, now = new Date()): number {
  const left = code.next_send_at ? Math.ceil((Date.parse(code.next_send_at) - now.getTime()) / 1000) : 0;
  return Math.min(CODE_WAIT_MAX, Math.max(0, left || 0));
}

export function codeProblem(reason: unknown, code: CodeState | null): string | null {
  const left = code?.attempts_left ?? null;
  if (reason === "code_wrong") {
    if (left === null) return "Ese código no es correcto.";
    if (left === 0) return "Ese código no es correcto y ya no quedan intentos. Pide otro.";
    return `Ese código no es correcto. Te ${left === 1 ? "queda 1 intento" : `quedan ${left} intentos`}.`;
  }
  const texts: Record<string, string> = {
    code_locked: "Se acabaron los intentos de este código. Pide otro.",
    code_missing: "Ese código ya no sirve. Pide uno nuevo.",
    cooldown: "Espera un minuto para pedir otro código.",
    too_many_codes: "Ya enviamos todos los códigos posibles. Escríbenos por el chat.",
    no_channel: "No podemos enviarlo por ese medio. Elige otro o escríbenos por el chat.",
    no_code: "Esta etapa ya no pide código. Apruébala de nuevo.",
    delivery_failed: "No pudimos enviar el código. Inténtalo de nuevo en un momento.",
  };
  return typeof reason === "string" ? (texts[reason] ?? null) : null;
}

export function pauseOf(project: Project): "silence" | "materials" | "team" | null {
  if (project.status !== "paused") return null;
  if (typeof project.pause_reason === "string") return project.pause_reason === "silence" || project.pause_reason === "materials" ? project.pause_reason : "team";
  return project.waiting_for_you ? "silence" : "team";
}

export function resumable(project: Project): boolean {
  return ["silence", "materials"].includes(pauseOf(project) ?? "");
}

export function takesMaterials(start: ProjectStart, project: Project | null): boolean {
  const status = project?.status ?? start.project?.status;
  return status === "active" || (project !== null && resumable(project));
}

export function waitOf(start: ProjectStart, project: Project | null): Wait | null {
  if (project && (project.status === "active" || resumable(project))) {
    const review = project.stages.find(canReview);
    if (review) return { kind: "review", start, stage: review };
    const price = project.stages.find((stage) => stage.change_quote);
    if (price) return { kind: "price", start, stage: price };
  }
  const missing = missingMaterials(start);
  return missing > 0 && takesMaterials(start, project) ? { kind: "materials", start, missing } : null;
}

export function inProgress(project: Project | null): boolean {
  return project !== null && !project.delivery && ["active", "paused"].includes(project.status);
}

export function currentStage(project: Project): Stage | null {
  return project.stages.find((stage) => !isApproved(stage)) ?? null;
}

export function stageText(stage: Stage): string {
  if (isApproved(stage)) return "Aprobada";
  if (reviewExpired(stage)) return "Venció el plazo";
  if (stage.status === "submitted") return "Espera tu revisión";
  if (stage.change_quote) return "Espera tu respuesta";
  if (stage.change_price_rejected) return "No aceptaste el valor";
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
  if (pauseOf(project) === "materials") return "El trabajo está en pausa mientras llegan tus materiales.";
  if (pauseOf(project) === "silence") return "El trabajo está en pausa. Escríbenos por el chat y lo retomamos con una fecha nueva.";
  if (stage.change_price_rejected) return `No aceptaste el valor de los cambios en «${stage.name}». Te escribimos para ver cómo seguir.`;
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

export function chargeOf(stage: Stage): Charge | null {
  const charge = stage.review?.charge;
  return charge && typeof charge.total_cents === "number" && Array.isArray(charge.lines) ? charge : null;
}

export function chargesOnApproval(stage: Stage): boolean {
  return (chargeOf(stage)?.total_cents ?? stage.review?.billing_cents ?? 0) > 0;
}

function chargeLines(stage: Stage): string[] {
  const charge = chargeOf(stage);
  if (charge) return charge.total_cents > 0 ? [] : ["Esta etapa no tiene un valor por cobrar."];
  const lines: string[] = [];
  const cents = stage.review?.billing_cents ?? null;
  const extra = stage.rounds.included !== null && stage.rounds.used > stage.rounds.included;
  if (cents !== null && cents > 0) lines.push(`Al aprobar se genera un cobro de ${fromCents(cents)}.`);
  else if (cents === null) lines.push("Aprobar puede generar un cobro. Si no tienes claro el valor, pregúntanos antes por el chat.");
  else if (!extra) lines.push("Esta etapa no tiene un valor por cobrar.");
  if (extra) lines.push("También se cobran los cambios adicionales que hayas aceptado en esta etapa.");
  return lines;
}

export function approvalLines(stage: Stage): string[] {
  const lines = chargeLines(stage);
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
