import { formatPesos } from "./text";
import type { ComposerCatalog, ComposerExtra, ComposerPlan, ComposerProposal, ComposerScale, ComposerTerm, PlanTerm } from "./types";

export type Selection = {
  plan: string;
  term: PlanTerm;
  variant?: string;
  quantities: Record<string, number>;
};

export type SolutionLine = { id: string; label: string; quantity: number; amount: number | null; once: boolean; yearly?: boolean; note: string | null; quote?: string };

export type Solution = {
  plan: ComposerPlan;
  term: PlanTerm;
  terms: ComposerTerm[];
  current: ComposerTerm;
  lines: SolutionLine[];
  total: number;
  once: number;
  yearly: number;
  quoted: number;
  action: "pay" | "quote" | "signup" | "none";
};

export const DEFAULT_TERMS: ComposerTerm[] = [
  { key: "annual", label: "1 año", months: 12 },
  { key: "semiannual", label: "6 meses", months: 6 },
];

export function initialSelection(catalog: ComposerCatalog): Selection {
  return {
    plan: catalog.defaultPlan,
    term: (catalog.terms ?? DEFAULT_TERMS)[0].key,
    ...(catalog.variants?.length ? { variant: catalog.variants[0].key } : {}),
    quantities: {},
  };
}

export function scaleOptions(scale: ComposerScale): { value: number; price: number }[] {
  const top = scale.steps[scale.steps.length - 1];
  if (!top) return [];
  const multiples = Array.from({ length: Math.max(0, scale.multiplierMax - 1) }, (_, index) => ({
    value: top.value * (index + 2),
    price: top.price * (index + 2),
  }));
  return [...scale.steps, ...multiples];
}

export function stepScale(scale: ComposerScale, current: number, delta: number): number {
  const values = [0, ...scaleOptions(scale).map((option) => option.value)];
  const index = Math.max(0, values.indexOf(current));
  return values[Math.min(values.length - 1, Math.max(0, index + delta))];
}

export function visiblePlans(catalog: ComposerCatalog, variant?: string): ComposerPlan[] {
  return catalog.plans.filter((plan) => !plan.variant || !variant || plan.variant === variant);
}

export function quantityOf(plan: ComposerPlan, selection: Selection, id: string): number {
  return Math.max(plan.starting?.[id] ?? 0, selection.quantities[id] ?? 0);
}

export function unitPrice(extra: ComposerExtra, quantity: number): number | null {
  if (!extra.tiers?.length) return extra.price;
  const reached = extra.tiers.filter((tier) => tier.from <= Math.max(1, quantity));
  return reached.length ? reached[reached.length - 1].price : extra.price;
}

function priceOf(extra: ComposerExtra, quantity: number): number | null {
  if (quantity <= 0) return 0;
  if (extra.scale) {
    const option = scaleOptions(extra.scale).find((item) => item.value === quantity);
    return option ? Math.trunc(option.price) : null;
  }
  const unit = unitPrice(extra, quantity);
  return unit == null ? null : Math.trunc(unit) * quantity;
}

export function buildSolution(catalog: ComposerCatalog, selection: Selection): Solution {
  const shown = visiblePlans(catalog, selection.variant);
  const plan = shown.find((item) => item.key === selection.plan) ?? shown[0];
  const all = catalog.terms ?? DEFAULT_TERMS;
  const terms = plan.terms ? all.filter((item) => plan.terms?.includes(item.key)) : all;
  const current = terms.find((item) => item.key === selection.term) ?? terms[0];
  const base = plan.free || plan.custom ? 0 : plan.totals[current.key];
  const factor = current.factor ?? 1;
  const lines: SolutionLine[] = [];
  for (const extra of catalog.extras) {
    const quantity = quantityOf(plan, selection, extra.id);
    if (quantity <= 0 || extra.link || extra.includedIn?.includes(plan.key)) continue;
    const once = extra.billing === "once";
    const period = extra.billing === "yearly" ? { yearly: true } : {};
    const note = extra.note ?? null;
    const quote = extra.quote ? { quote: extra.quote } : {};
    const price = priceOf(extra, quantity);
    if (price == null && extra.scale) continue;
    const starting = priceOf(extra, plan.starting?.[extra.id] ?? 0) ?? 0;
    const amount = price == null ? null : (price - starting) * (once || period.yearly ? 1 : factor);
    if (extra.scale) {
      lines.push({ id: extra.id, label: `${extra.label}: ${quantity} ${extra.scale.unit}`, quantity: 1, amount, once, note, ...period, ...quote });
    } else {
      lines.push({ id: extra.id, label: extra.label, quantity, amount, once, note, ...period, ...quote });
    }
  }
  const sum = (rows: SolutionLine[]) => rows.reduce((value, line) => value + (line.amount ?? 0), 0);
  const total = base + sum(lines.filter((line) => !line.once && !line.yearly));
  const once = sum(lines.filter((line) => line.once));
  const yearly = sum(lines.filter((line) => line.yearly));
  const quoted = lines.filter((line) => line.amount == null).length;
  const idle = plan.custom ? (lines.length ? "quote" : "none") : plan.free ? "signup" : "none";
  const action = quoted > 0 ? "quote" : total + once + yearly > 0 ? "pay" : idle;
  return { plan, term: current.key, terms, current, lines, total, once, yearly, quoted, action };
}

export function pickExtra(catalog: ComposerCatalog | null, quantities: Record<string, number>, id: string): void {
  const next = quantities[id] ? 0 : 1;
  const exclusive = catalog?.extras.find((extra) => extra.id === id)?.exclusive;
  if (next && exclusive) {
    for (const extra of catalog?.extras ?? []) if (extra.exclusive === exclusive) quantities[extra.id] = 0;
  }
  quantities[id] = next;
}

export function planTitle(plan: ComposerPlan): string {
  return plan.title ?? `Plan ${plan.name}`;
}

export function totalText(solution: Solution): string {
  const merged = solution.term === "annual" && solution.total > 0;
  const total = solution.total + (merged ? solution.yearly : 0);
  const parts = [
    total > 0 ? `${formatPesos(total)}${solution.current.suffix ?? ""}` : "",
    solution.once > 0 ? `${total > 0 ? "+ " : ""}${formatPesos(solution.once)}` : "",
    !merged && solution.yearly > 0 ? `${total > 0 || solution.once > 0 ? "+ " : ""}${formatPesos(solution.yearly)} al año` : "",
  ].filter(Boolean);
  if (parts.length) return parts.join(" ");
  if (solution.quoted > 0) return "Se cotiza";
  if (solution.lines.length && solution.plan.custom) return "Gratis";
  return solution.plan.free && !solution.plan.custom ? "Gratis" : formatPesos(0);
}

export function describeSolution(solution: Solution): string {
  const title = planTitle(solution.plan);
  const phrase = solution.current.phrase ?? `por ${solution.current.label}`;
  const head = solution.plan.free || solution.plan.custom ? title : `${title} ${phrase}`;
  const rest = solution.lines.map((line) => `${line.label}${line.quantity > 1 ? ` × ${line.quantity}` : ""}${line.yearly ? " (al año)" : ""}`);
  return [head, ...rest].join("\n");
}

export type SolutionPart = { label: string; rows: [string, string][]; total: string | null };

export const pickedLines = (solution: Solution) => solution.lines.filter((line) => line.once || line.amount !== 0);

export const pickedCount = (solution: Solution) => pickedLines(solution).length + (solution.plan.custom || solution.plan.free ? 0 : 1);

export function solutionParts(solution: Solution, proposal: ComposerProposal): SolutionPart[] {
  const name = (line: SolutionLine) => (line.quantity > 1 ? `${line.label} × ${line.quantity}` : line.label);
  const priced = (lines: SolutionLine[], free: string) =>
    lines.filter((line) => line.amount != null).map((line): [string, string] => [name(line), line.amount ? formatPesos(line.amount) : free]);
  const recurring = priced(solution.lines.filter((line) => !line.once && !line.yearly), "Incluido");
  if (!solution.plan.custom && !solution.plan.free) recurring.unshift([planTitle(solution.plan), formatPesos(solution.plan.totals[solution.term])]);
  const once = priced(solution.lines.filter((line) => line.once), "Gratis");
  const yearly = priced(solution.lines.filter((line) => line.yearly), "Incluido");
  const quoted = solution.lines.filter((line) => line.amount == null).map((line): [string, string] => [name(line), line.quote ?? "Se cotiza"]);
  const merged = solution.term === "annual" && recurring.length > 0;
  const rows = merged ? [...recurring, ...yearly] : recurring;
  const apart = merged ? [] : yearly;
  return [
    ...(once.length ? [{ label: proposal.once, rows: once, total: solution.once ? formatPesos(solution.once) : "Gratis" }] : []),
    ...(rows.length ? [{ label: solution.current.total ?? solution.current.label, rows, total: formatPesos(solution.total + (merged ? solution.yearly : 0)) }] : []),
    ...(apart.length ? [{ label: proposal.yearly ?? "Al año", rows: apart, total: formatPesos(solution.yearly) }] : []),
    ...(quoted.length ? [{ label: proposal.quoted, rows: quoted, total: null }] : []),
  ];
}

export function describeProposal(solution: Solution, proposal: ComposerProposal, facts: [string, string][] = []): string {
  const parts = solutionParts(solution, proposal).flatMap((part) => [
    "",
    part.label,
    ...part.rows.map(([label, value]) => `- ${label}: ${value}`),
    ...(part.total && part.rows.length > 1 ? [`Total ${part.label.toLowerCase()}: ${part.total}`] : []),
  ]);
  const known = facts.length ? ["", ...facts.map(([label, value]) => `${label}: ${value}`)] : [];
  return [proposal.request, ...parts, ...known].join("\n");
}
