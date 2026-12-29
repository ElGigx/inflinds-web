import { choice } from "./choice";
import { esc } from "./escape";
import {
  action,
  amounts,
  apartLine,
  laterLine,
  reasonsMarkup,
  spaceLabel,
  spaceOf,
  termKey,
  type ChatSelection,
  type ChatSolution,
  type OfferLinks,
  type PlanView,
  type SelectionInput,
} from "./offer";
import { DEFAULT_TERMS } from "./solution";
import { formatPesos, plural } from "./text";
import { termTimeline } from "./timeline";
import type { ComposerCatalog, ComposerPlan, ComposerStage, ComposerStageModule, ComposerTerm } from "./types";

const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 13l5 5L20 6"/></svg>';
const INFO = '<svg class="mzb-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 11v5M12 8h.01"/></svg>';

const NEXT_SIZES = 3;

export type Draft = {
  plan: string | null;
  term: string | null;
  space: number | null;
  picks: Map<string, "agent" | "person">;
  touched: boolean;
  refused: Set<string>;
  stage: number;
  notice: string;
  spot: string | null;
  raise: Raise | null;
  undo: Draft | null;
};

export type Raise = { module: string } | { space: number };

export type Quote = {
  plan: ComposerPlan;
  term: ComposerTerm;
  space: number;
  planAmount: number;
  spaceAmount: number;
  total: number;
  later: number;
  included: ComposerStageModule[];
  apart: ComposerStageModule[];
};

export function emptyDraft(): Draft {
  return { plan: null, term: null, space: null, picks: new Map(), touched: false, refused: new Set(), stage: 0, notice: "", spot: null, raise: null, undo: null };
}

export function stagesOf(catalog: ComposerCatalog | null): ComposerStage[] {
  return catalog?.stages ?? [];
}

export function moduleNamed(catalog: ComposerCatalog, key: string): ComposerStageModule | undefined {
  return stagesOf(catalog)
    .flatMap((stage) => stage.modules)
    .find((item) => item.key === key);
}

export function hasDraft(draft: Draft): boolean {
  return draft.picks.size > 0 || draft.plan !== null || !!draft.space;
}

export function stageCount(stage: ComposerStage, draft: Draft): number {
  return stage.modules.filter((item) => draft.picks.has(item.key)).length;
}

export function takeProposal(catalog: ComposerCatalog, draft: Draft, proposal: ChatSolution | null): boolean {
  const before = [...draft.picks.keys()].sort().join();
  const untouched = !draft.touched && !draft.refused.size;
  const top = draft.plan === null ? catalog.plans.length - 1 : rankOf(catalog, draft.plan);
  const covered = catalog.plans.slice(0, top + 1).map((plan) => plan.key);
  for (const [key, by] of [...draft.picks]) if (by === "agent") draft.picks.delete(key);
  for (const key of proposal?.modules ?? []) {
    const fits = moduleNamed(catalog, key)?.plans.some((plan) => covered.includes(plan));
    if (fits && !draft.picks.has(key) && !draft.refused.has(key)) draft.picks.set(key, "agent");
  }
  if (untouched && draft.picks.size) {
    const counts = stagesOf(catalog).map((stage) => stageCount(stage, draft));
    draft.stage = counts.indexOf(Math.max(...counts));
  }
  const changed = before !== [...draft.picks.keys()].sort().join();
  if (changed) draft.undo = null;
  return draft.touched && changed;
}

export function selectionOf(catalog: ComposerCatalog, draft: Draft): SelectionInput {
  return {
    plan: draft.plan,
    term_months: (catalog.terms ?? DEFAULT_TERMS).find((term) => term.key === draft.term)?.months ?? null,
    modules: draft.touched ? [...draft.picks.keys()] : null,
    storage_total_gb: draft.space,
  };
}

export function isBlank(selection: SelectionInput): boolean {
  return selection.plan === null && selection.term_months === null && selection.storage_total_gb === null && !selection.modules?.length;
}

export function adoptSelection(catalog: ComposerCatalog, draft: Draft, proposal: ChatSolution | null, selection: ChatSelection): void {
  const keys = [...selection.modules, ...selection.separate_modules].filter((key) => moduleNamed(catalog, key));
  if (keys.length) {
    draft.picks = new Map(keys.map((key) => [key, proposal?.modules?.includes(key) ? "agent" : "person"]));
    draft.refused = new Set(proposal?.modules?.filter((key) => !keys.includes(key)));
    draft.touched = true;
  }
  if (!keys.length || quoteDraft(catalog, draft, proposal).plan.key !== selection.plan.key) draft.plan = selection.plan.key;
  const quote = quoteDraft(catalog, draft, proposal);
  if (selection.term_months !== null && quote.term.key !== termKey(selection.term_months)) draft.term = termKey(selection.term_months);
  const space = spaceOf(selection) ?? 0;
  if (quoteDraft(catalog, draft, proposal).space !== space) draft.space = space;
}

function rankOf(catalog: ComposerCatalog, key: string | null | undefined): number {
  return catalog.plans.findIndex((plan) => plan.key === key);
}

export function quoteDraft(catalog: ComposerCatalog, draft: Draft, proposal: ChatSolution | null, confirmed: ChatSelection | null = null): Quote {
  const plans = catalog.plans;
  const all = catalog.terms ?? DEFAULT_TERMS;
  const named = (keys: Iterable<string>) => [...keys].map((key) => moduleNamed(catalog, key)).filter((item): item is ComposerStageModule => !!item);
  const picked = named(draft.picks.keys());
  const settled = confirmed ?? (isBlank(selectionOf(catalog, draft)) ? proposal : null);
  const known = plans.find((plan) => plan.key === settled?.plan.key);
  const settledTerm = all.find((item) => item.key === termKey(settled?.term_months ?? null)) ?? all[0];
  const settledSpace = (settled && spaceOf(settled)) ?? 0;
  const sold = !settledSpace || !!known?.space?.some((row) => row.total === settledSpace && row.amounts[settledTerm.key]);
  if (settled && known && sold && settled.total_cop != null) {
    return {
      plan: known,
      term: settledTerm,
      space: settledSpace,
      planAmount: settled.plan.term_cop ?? 0,
      spaceAmount: settled.extras.reduce((sum, extra) => sum + extra.amount_cop, 0),
      total: settled.total_cop,
      later: confirmed && !settledSpace ? (draft.space ?? 0) : 0,
      included: confirmed ? named(confirmed.modules) : picked.filter((item) => item.plans.includes(known.key)),
      apart: confirmed ? named(confirmed.separate_modules) : [],
    };
  }
  const needs = draft.touched ? picked.map((item) => plans.findIndex((plan) => item.plans.includes(plan.key))) : [];
  const chosen = rankOf(catalog, draft.plan);
  const floor = chosen >= 0 ? chosen : rankOf(catalog, proposal?.plan.key);
  const plan = plans[Math.max(0, floor, ...needs)];
  const wanted = draft.term ?? (proposal ? termKey(proposal.term_months) : null);
  const term = plan.free ? all[0] : (all.find((item) => item.key === wanted) ?? all[0]);
  const asked = draft.space ?? (proposal ? spaceOf(proposal) : 0) ?? 0;
  const space = asked > (plan.included ?? 0) ? asked : 0;
  const spaceAmount = plan.space?.find((row) => row.total === space)?.amounts[term.key] ?? 0;
  const same = !plan.free && proposal?.plan.key === plan.key && termKey(proposal.term_months) === term.key;
  const planAmount = plan.free ? 0 : same && proposal.plan.term_cop != null ? proposal.plan.term_cop : plan.totals[term.key];
  return {
    plan,
    term,
    space: spaceAmount ? space : 0,
    planAmount,
    spaceAmount,
    total: planAmount + spaceAmount,
    later: spaceAmount ? 0 : space,
    included: picked.filter((item) => item.plans.includes(plan.key)),
    apart: picked.filter((item) => !item.plans.length),
  };
}

const copyOf = (draft: Draft): Draft => ({ ...draft, picks: new Map(draft.picks), refused: new Set(draft.refused), notice: "", raise: null, undo: null });

function settle(draft: Draft, notice = "", spot: string | null = null, undo: Draft | null = null): void {
  Object.assign(draft, { notice, spot, undo, raise: null });
}

function put(draft: Draft, raise: Raise): void {
  if ("module" in raise) {
    draft.touched = true;
    draft.picks.set(raise.module, "person");
    draft.refused.delete(raise.module);
    return;
  }
  draft.space = raise.space;
}

function moreSpace(catalog: ComposerCatalog, quote: Quote): { plan: ComposerPlan; sizes: number[] } | null {
  const sizesOf = (plan: ComposerPlan) => (plan.space ?? []).filter((row) => row.amounts[quote.term.key]).map((row) => row.total);
  const top = Math.max(quote.plan.included ?? 0, quote.space, ...sizesOf(quote.plan));
  for (const plan of catalog.plans.slice(catalog.plans.indexOf(quote.plan) + 1)) {
    const sizes = sizesOf(plan).filter((size) => size > top);
    if (sizes.length) return { plan, sizes: sizes.slice(0, NEXT_SIZES) };
  }
  return null;
}

function raised(catalog: ComposerCatalog, draft: Draft, proposal: ChatSolution | null, confirmed: ChatSelection | null, raise: Raise): { from: Quote; to: Quote; next: Draft } | null {
  const from = quoteDraft(catalog, draft, proposal, confirmed);
  const next = copyOf(draft);
  put(next, raise);
  if ("space" in raise) {
    const seller = moreSpace(catalog, from);
    if (!seller?.sizes.includes(raise.space)) return null;
    next.plan = seller.plan.key;
  }
  const to = quoteDraft(catalog, next, proposal);
  return catalog.plans.indexOf(to.plan) > catalog.plans.indexOf(from.plan) ? { from, to, next } : null;
}

const priced = ({ total, term }: Quote) => (total ? `${formatPesos(total)} por ${term.label}` : "Gratis");

function raiseMarkup(catalog: ComposerCatalog, draft: Draft, proposal: ChatSolution | null, confirmed: ChatSelection | null): string {
  const step = draft.raise && raised(catalog, draft, proposal, confirmed, draft.raise);
  if (!step || !draft.raise) return "";
  const { from, to } = step;
  const more = to.total - from.total;
  const part = "module" in draft.raise ? from.plan.partial?.[draft.raise.module] : undefined;
  const whole = part ? `${from.plan.name} ya trae ${part}. El módulo completo viene en ${to.plan.name}.` : `Viene en ${to.plan.name}.`;
  const what = "space" in draft.raise ? `${draft.raise.space} GB se venden con ${to.plan.name}.` : whole;
  const cost = more > 0 ? ` Pagarías ${formatPesos(more)} más por ${to.term.label}.` : "";
  return `<div class="mzb-raise" role="group" aria-labelledby="mzb-raise-text" tabindex="-1" data-raise><p id="mzb-raise-text">${esc(what)}${esc(cost)}</p><div><button type="button" data-raise-to="up" data-keep="raise-up">Pasar a ${esc(to.plan.name)}</button><button type="button" data-raise-to="stay" data-keep="raise-stay">Dejar ${esc(from.plan.name)}</button></div></div>`;
}

export function toggleModule(catalog: ComposerCatalog, draft: Draft, proposal: ChatSolution | null, key: string, confirmed: ChatSelection | null = null): boolean {
  const again = !!draft.raise && "module" in draft.raise && draft.raise.module === key;
  settle(draft);
  if (again) return false;
  if (!draft.picks.has(key)) {
    if (raised(catalog, draft, proposal, confirmed, { module: key })) {
      draft.raise = { module: key };
      return false;
    }
    put(draft, { module: key });
    return true;
  }
  const kept = copyOf(draft);
  const before = quoteDraft(catalog, draft, proposal, confirmed).plan;
  draft.touched = true;
  draft.picks.delete(key);
  draft.refused.add(key);
  const after = quoteDraft(catalog, draft, proposal);
  if (catalog.plans.indexOf(after.plan) < catalog.plans.indexOf(before)) settle(draft, `Ahora te alcanza con ${after.plan.name}: ${priced(after)}.`, key, kept);
  return true;
}

export function chooseSpace(catalog: ComposerCatalog, draft: Draft, proposal: ChatSolution | null, space: number, confirmed: ChatSelection | null = null): boolean {
  const again = !!draft.raise && "space" in draft.raise && draft.raise.space === space;
  settle(draft);
  if (again) return false;
  if (raised(catalog, draft, proposal, confirmed, { space })) {
    draft.raise = { space };
    return false;
  }
  draft.space = space;
  return true;
}

export function acceptRaise(catalog: ComposerCatalog, draft: Draft, proposal: ChatSolution | null, confirmed: ChatSelection | null = null): boolean {
  const step = draft.raise && raised(catalog, draft, proposal, confirmed, draft.raise);
  if (!step || !draft.raise) return false;
  const spot = "module" in draft.raise ? draft.raise.module : null;
  Object.assign(draft, step.next);
  settle(draft, `Pasaste a ${step.to.plan.name}: ${priced(step.to)}.`, spot);
  return true;
}

export function undoChange(draft: Draft): boolean {
  if (!draft.undo) return false;
  const { stage } = draft;
  Object.assign(draft, draft.undo, { stage });
  return true;
}

export function choosePlan(catalog: ComposerCatalog, draft: Draft, key: string): void {
  const rank = rankOf(catalog, key);
  if (rank < 0) return;
  const kept = copyOf(draft);
  const covered = catalog.plans.slice(0, rank + 1).map((plan) => plan.key);
  const out = [...draft.picks.keys()]
    .map((id) => moduleNamed(catalog, id))
    .filter((item): item is ComposerStageModule => !!item?.plans.length && !item.plans.some((plan) => covered.includes(plan)));
  for (const item of out) {
    draft.picks.delete(item.key);
    draft.refused.add(item.key);
  }
  draft.plan = key;
  settle(draft, out.length ? `Quité ${joined(out.map((item) => item.name))}: ${catalog.plans[rank].name} no lo trae.` : "", null, out.length ? kept : null);
}

export function joined(names: string[]): string {
  return names.join(", ").replace(/, ([^,]*)$/, " y $1");
}

const included = (plan: ComposerPlan) => plan.includedLabel ?? "Lo que trae";

export function stagesMarkup(catalog: ComposerCatalog, draft: Draft): string {
  const tabs = [...stagesOf(catalog).map((stage) => ({ key: stage.key, label: stage.label, count: stageCount(stage, draft) })), { key: "space", label: "Espacio", count: 0 }];
  return tabs
    .map((tab, at) => {
      const count = tab.count ? `<i>${tab.count}<span class="mzb-sr"> marcados</span></i>` : "";
      const on = at === draft.stage;
      return `<button type="button" role="tab" id="mzb-stage-${esc(tab.key)}" data-stage="${at}" data-keep="stage-${at}" aria-controls="mzb-stage-panel" aria-selected="${on}" tabindex="${on ? 0 : -1}">${esc(tab.label)}${count}</button>`;
    })
    .join("");
}

function spaceMarkup(quote: Quote, catalog: ComposerCatalog, note: string, asked: number | null): string {
  const { plan, term } = quote;
  const plans = choice(
    "data-build-plan",
    "Plan",
    plan.key,
    catalog.plans.map((item) => ({ value: item.key, label: item.name, detail: item.free ? "Gratis" : formatPesos(item.totals[term.key]) })),
  );
  const rows = (plan.space ?? []).filter((row) => row.amounts[term.key]);
  const sizes = rows.length
    ? choice("data-build-space", "Espacio total", String(quote.space), [
        { value: "0", label: included(plan), detail: "Incluido" },
        ...rows.map((row) => ({ value: String(row.total), label: `${row.total} GB`, detail: formatPesos(row.amounts[term.key] as number) })),
      ])
    : `<p>${esc(included(plan))}, incluido. Si necesitas más, se suma después, desde tu cuenta.</p>`;
  const span = ` <span>por ${esc(term.label)}</span>`;
  const bigger = moreSpace(catalog, quote);
  const more = bigger
    ? `<h4>Más espacio, con ${esc(bigger.plan.name)}</h4><div class="mzb-more">${bigger.sizes.map((size) => `<button type="button" data-build-more="${size}" data-keep="more-${size}" aria-expanded="${size === asked}">${size} GB</button>`).join("")}</div>`
    : "";
  return `<h3>Tu plan y cuánto guarda</h3><h4>Plan${span}</h4>${plans}${plan.note ? `<p>${esc(plan.note)}</p>` : ""}<h4>Espacio total${rows.length ? span : ""}</h4>${sizes}${more}${note}`;
}

export function panelMarkup(catalog: ComposerCatalog, draft: Draft, proposal: ChatSolution | null, agent: string, confirmed: ChatSelection | null = null): string {
  const stages = stagesOf(catalog);
  const stage = stages[draft.stage];
  const undo = draft.undo ? `<button type="button" data-undo data-keep="undo">Deshacer</button>` : "";
  const note = draft.notice ? `<div class="mzb-notice"><p>${esc(draft.notice)}</p>${undo}</div>` : "";
  const asking = raiseMarkup(catalog, draft, proposal, confirmed);
  const asked = asking ? draft.raise : null;
  if (!stage) return spaceMarkup(quoteDraft(catalog, draft, proposal, confirmed), catalog, asked && "space" in asked ? asking : note, asked && "space" in asked ? asked.space : null);
  const placed = stage.modules.some((item) => item.key === draft.spot);
  const cells = stage.modules
    .map((item) => {
      const by = draft.picks.get(item.key);
      const key = esc(item.key);
      const tag = by === "agent" ? `<em data-by>Propuesto<span class="mzb-sr"> por ${esc(agent)}</span></em>` : `<em>${esc(item.from)}</em>`;
      const open = !!asked && "module" in asked && asked.module === item.key;
      return `<div class="mzb-cell"><button type="button" role="checkbox" class="mzb-tick" aria-checked="${!!by}" data-module="${key}" data-keep="module-${key}"${open ? ' aria-expanded="true"' : ""}><span class="mzb-box">${CHECK}</span><b>${esc(item.name)}</b>${tag}<small>${esc(item.line)}</small></button><button type="button" class="mzb-about" data-about="${key}" data-keep="about-${key}" aria-label="Qué hace ${esc(item.name)}">${INFO}</button>${open ? asking : item.key === draft.spot ? note : ""}</div>`;
    })
    .join("");
  const soon = stage.soon.length ? `<p class="mzb-soon">Pronto: ${esc(joined(stage.soon))}</p>` : "";
  const next = stages[draft.stage + 1]?.label ?? "Espacio";
  return `<h3>${esc(stage.hint)}</h3>${cells}${placed ? "" : note}${soon}<button type="button" class="mzb-next" data-stage="${draft.stage + 1}" data-keep="next">Sigue ${esc(next)} ›</button>`;
}

export function aboutMarkup(item: ComposerStageModule): string {
  const does = item.does.map((line) => `<li>${CHECK}<span>${esc(line)}</span></li>`).join("");
  return `<div class="mzb-about-head"><h2 id="mzb-about-title">${esc(item.name)}</h2><button type="button" class="mzb-talk-icon" data-about-close autofocus aria-label="Cerrar">×</button></div><p>${esc(item.line)}</p><ul>${does}</ul><p><b>${esc(item.note)}</b></p>`;
}

export function draftPlan(catalog: ComposerCatalog, draft: Draft, proposal: ChatSolution | null, links: OfferLinks, confirmed: ChatSelection | null = null): PlanView {
  const quote = quoteDraft(catalog, draft, proposal, confirmed);
  const { plan, term, total } = quote;
  const figure = total ? formatPesos(total) : "Gratis";
  const listed = quote.included.map((item) => item.name);
  const body = [
    listed.length ? `<p><b>${plural(listed.length, "módulo", "módulos")}:</b> ${esc(joined(listed))}</p>` : "",
    proposal ? reasonsMarkup(proposal) : "",
  ].join("");
  const outside = `${quote.apart.length ? apartLine(joined(quote.apart.map((item) => item.name))) : ""}${quote.later ? laterLine(quote.later) : ""}`;
  const terms = (catalog.terms ?? DEFAULT_TERMS).filter((item) => item.months);
  const timeline = plan.free
    ? ""
    : termTimeline({
        attribute: "data-plan-term",
        label: "Plazo",
        selected: term.key,
        options: terms.map((item) => ({ value: item.key, label: item.label, months: item.months as number })),
      });
  const rows: [string, string][] = quote.spaceAmount
    ? [
        [`Plan ${plan.name}`, plan.free ? "Gratis" : formatPesos(quote.planAmount)],
        [spaceLabel(quote.space), formatPesos(quote.spaceAmount)],
      ]
    : [];
  const note = plan.free ? (total ? "El plan es gratis. Pagas solo el espacio." : plan.note) : term.key === terms[0]?.key ? plan.savings : null;
  let label = "Hablar con una persona";
  let href = links.contact;
  if (!total && links.signup) [label, href] = ["Empezar gratis", links.signup];
  else if (total && links.checkout) [label, href] = ["Pagar", links.checkout(plan.key, term.key, quote.space || undefined)];
  return {
    name: plan.name,
    figure,
    action: action(href, label),
    body,
    foot: `${timeline}${amounts(rows, [total ? `Total por ${term.label}` : "Sin vencimiento", figure])}${outside}${note ? `<p>${esc(note)}</p>` : ""}${action(href, label === "Pagar" ? `Pagar ${figure}` : label)}`,
  };
}

export function emptyPlan(catalog: ComposerCatalog, agent: string): string {
  const term = (catalog.terms ?? DEFAULT_TERMS)[0];
  const rows = catalog.plans.map((plan): [string, string] => [plan.name, plan.free ? "Gratis" : formatPesos(plan.totals[term.key])]);
  return `<div class="mzb-plan-head"><h2><small>Tu plan</small>Aún vacío</h2></div><div class="mzb-plan-body"><p>Marca lo que necesitas o cuéntale a ${esc(agent)}. Te decimos con cuál te alcanza.</p>${amounts(rows)}<p>Valor por ${esc(term.label)}.</p></div>`;
}
