import { dueText, type Project } from "./projects.ts";
import { formatDay, type ProjectStart } from "./rules.ts";

export interface ProjectSummary {
  id: number;
  number: string | null;
  name: string;
  status: string;
  pause_reason: string | null;
  waiting_for_you: boolean;
  due_on: string | null;
  stages_total: number;
  stages_approved: number;
  current_stage: string | null;
  delivered_at: string | null;
}

export interface ProjectPage {
  rows: ProjectSummary[];
  last: number;
  total: number;
}

export function readProjectPage(payload: unknown): ProjectPage | null {
  const body = payload && typeof payload === "object" ? (payload as { data?: unknown; meta?: { last_page?: unknown; total?: unknown } }) : {};
  if (!Array.isArray(body.data)) return null;
  const rows = body.data.filter((row): row is ProjectSummary => typeof row?.id === "number" && typeof row?.name === "string");
  const count = (value: unknown, fallback: number) => (typeof value === "number" ? value : fallback);
  return { rows, last: count(body.meta?.last_page, 1), total: count(body.meta?.total, rows.length) };
}

export function mergePage(known: ProjectSummary[], next: ProjectSummary[]): ProjectSummary[] {
  const fresh = new Map(next.map((row) => [row.id, row]));
  const seen = new Set(known.map((row) => row.id));
  return [...known.map((row) => fresh.get(row.id) ?? row), ...next.filter((row) => !seen.has(row.id))];
}

export function joinWorks(starts: ProjectStart[], summaries: ProjectSummary[] | null): ProjectStart[] {
  if (!summaries) return starts;
  const byProject = new Map(starts.flatMap((start) => (start.project ? [[start.project.id, start] as const] : [])));
  const listed = new Set(summaries.map((row) => row.id));
  const works = summaries.map((summary): ProjectStart => {
    const project = { id: summary.id, number: summary.number, name: summary.name, status: summary.status };
    const start = byProject.get(summary.id);
    return start ? { ...start, project, summary } : { id: -summary.id, quote_id: 0, status: "started", start_condition: "", next_step: null, project, materials: [], summary };
  });
  return [...starts.filter((start) => !start.project), ...works, ...starts.filter((start) => start.project && !listed.has(start.project.id))];
}

export function summaryText(row: ProjectSummary): string {
  if (row.delivered_at) return `Entregado el ${formatDay(row.delivered_at)}`;
  if (row.waiting_for_you) return "Te toca responder";
  if (row.status === "paused") return "En pausa";
  if (row.status === "cancelled") return "Cancelado";
  const stage = row.stages_total === 0 ? "" : row.stages_approved >= row.stages_total ? "Todas las etapas aprobadas" : `Etapa ${row.stages_approved + 1} de ${row.stages_total}`;
  const due = dueText(row as unknown as Project);
  return [stage, due ? `Entrega: ${due.toLowerCase()}` : "Terminado"].filter(Boolean).join(" · ");
}
