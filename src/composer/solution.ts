import { formatPesos } from "./text";
import type { ComposerCatalog, ComposerExtra, ComposerPlan, ComposerScale, ComposerTerm, PlanTerm } from "./types";

export type Selection = {
  plan: string;
  term: PlanTerm;
  variant?: string;
  quantities: Record<string, number>;
};

export type SolutionLine = { id: string; label: string; quantity: number; amount: number | null; once: boolean; note: string | null };

export type Solution = {
  plan: ComposerPlan;
  term: PlanTerm;
  terms: ComposerTerm[];
  current: ComposerTerm;
  lines: SolutionLine[];
  total: number;
  once: number;
  quoted: number;
  action: "pay" | "quote" | "signup" | "none";
};

export const DEFAULT_TERMS: ComposerTerm[] = [
  { key: "annual", label: "1 año" },
  { key: "semiannual", label: "6 meses" },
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

function priceOf(extra: ComposerExtra, quantity: number): number | null {
  if (quantity <= 0) return 0;
  if (extra.scale) {
    const option = scaleOptions(extra.scale).find((item) => item.value === quantity);
    return option ? Math.trunc(option.price) : null;
  }
  return extra.price == null ? null : Math.trunc(extra.price) * quantity;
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
    const note = extra.note ?? null;
    const price = priceOf(extra, quantity);
    if (price == null && extra.scale) continue;
    const starting = priceOf(extra, plan.starting?.[extra.id] ?? 0) ?? 0;
    const amount = price == null ? null : (price - starting) * (once ? 1 : factor);
    if (extra.scale) {
      lines.push({ id: extra.id, label: `${extra.label}: ${quantity} ${extra.scale.unit}`, quantity: 1, amount, once, note });
    } else {
      lines.push({ id: extra.id, label: extra.label, quantity, amount, once, note });
    }
  }
  const sum = (once: boolean) => lines.filter((line) => line.once === once).reduce((value, line) => value + (line.amount ?? 0), 0);
  const total = base + sum(false);
  const once = sum(true);
  const quoted = lines.filter((line) => line.amount == null).length;
  const idle = plan.custom ? (lines.length ? "quote" : "none") : plan.free ? "signup" : "none";
  const action = quoted > 0 ? "quote" : total + once > 0 ? "pay" : idle;
  return { plan, term: current.key, terms, current, lines, total, once, quoted, action };
}

export function planTitle(plan: ComposerPlan): string {
  return plan.title ?? `Plan ${plan.name}`;
}

export function totalText(solution: Solution): string {
  const parts = [
    solution.total > 0 ? `${formatPesos(solution.total)}${solution.current.suffix ?? ""}` : "",
    solution.once > 0 ? `${solution.total > 0 ? "+ " : ""}${formatPesos(solution.once)}` : "",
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
  const rest = solution.lines.map((line) => (line.quantity > 1 ? `${line.label} × ${line.quantity}` : line.label));
  return [head, ...rest].join("\n");
}
