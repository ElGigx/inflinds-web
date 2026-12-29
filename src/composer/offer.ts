import { esc } from "./escape";
import { formatPesos } from "./text";
import { pickedCount, solutionParts, totalText, type Solution } from "./solution";
import type { ComposerProposal } from "./types";

export type ChatFact = { key: string; label: string; value?: string };

export type ChatProgress = { known: ChatFact[]; missing: ChatFact[]; ready: boolean };

export type ChatAmounts = {
  plan: { key: string; name: string; price_cop: number; term_cop: number | null };
  term_months: number | null;
  extras: { kind: string; total_gb?: number; amount_cop: number }[];
  total_cop: number | null;
};

export type ChatSelection = ChatAmounts & { modules: string[]; separate_modules: string[] };

export type SelectionInput = { plan: string | null; term_months: number | null; modules: string[] | null; storage_total_gb: number | null };

export type ChatSolution = ChatAmounts & {
  reasons: { because: string; gives: string }[];
  not_available: string[];
  modules?: string[];
};

export type OfferLinks = {
  signup?: string;
  checkout?(plan: string, term: string, space?: number): string;
  contact: string;
};

export type PlanView = { name: string; figure: string; action: string; body: string; foot: string; kicker?: string; bar?: string };

const ORDER = ["sells", "orders", "blocker", "team_size"];
const CHECK = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 13l5 5L20 6"/></svg>';

export const chevron = (up: boolean) =>
  `<svg class="mzb-ico mzb-chevron" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${up ? "M6 15l6-6 6 6" : "M6 9l6 6 6-6"}"/></svg>`;

const rank = (key: string) => {
  const at = ORDER.indexOf(key);
  return at < 0 ? ORDER.length : at;
};

export function factsOf(progress: ChatProgress): ChatFact[] {
  return [...progress.known, ...progress.missing].sort((a, b) => rank(a.key) - rank(b.key));
}

export function knowledgeMarkup(progress: ChatProgress, open: boolean): string {
  const facts = factsOf(progress);
  const left = progress.missing.length;
  const status = !left ? "Completo" : progress.ready ? `Para afinar: ${left}` : "Por completar";
  const marks = facts.map((fact) => `<span class="mzb-mark"${fact.value ? " data-ok" : ""}>${fact.value ? CHECK : ""}${esc(fact.label)}</span>`).join("");
  const rows = facts
    .map(
      (fact) =>
        `<button type="button" class="mzb-fact" data-fact="${esc(fact.key)}"><span><small>${esc(fact.label)}</small>${esc(fact.value ?? "Por completar")}</span><b>${fact.value ? "Cambiar" : "Completar"}</b></button>`,
    )
    .join("");
  return `<button type="button" class="mzb-know-sum" data-know aria-expanded="${open}" aria-controls="mzb-facts"><span class="mzb-know-top"><b>Lo que ya sé</b><span>${status}${chevron(open)}</span></span><span class="mzb-marks">${marks}</span></button>
<div class="mzb-facts" id="mzb-facts"${open ? "" : " hidden"}>${rows}</div>`;
}

export const action = (href: string, label: string) => `<a class="mzb-go" href="${esc(href)}" data-mzb-link>${label}</a>`;

export const amounts = (rows: [string, string][], total?: [string, string]) => {
  const row = ([name, value]: [string, string], mark = "") => `<div${mark}><dt>${esc(name)}</dt><dd>${value}</dd></div>`;
  return `<dl>${rows.map((item) => row(item)).join("")}${total ? row(total, " data-total") : ""}</dl>`;
};

export const termKey = (months: number | null) => (months === 6 ? "semiannual" : "annual");

const termName = (months: number | null) => (months === 6 ? "6 meses" : "1 año");

export const spaceOf = (current: ChatAmounts) => current.extras.find((extra) => extra.total_gb)?.total_gb;

export const spaceLabel = (space: number) => `${space} GB en total`;

export const apartLine = (names: string) => `<p><b>Se cotiza aparte:</b> ${esc(names)}</p>`;

export const laterLine = (space: number) => `<p><b>${space} GB en total:</b> se suma después, desde tu cuenta.</p>`;

export function reasonsMarkup(solution: ChatSolution): string {
  const reasons = solution.reasons.length
    ? `<div><h3>Porque me contaste</h3><ul>${solution.reasons.map((reason) => `<li><b>${esc(reason.because)}:</b> ${esc(reason.gives)}</li>`).join("")}</ul></div>`
    : "";
  const missing = solution.not_available.length ? `<p><b>Hoy no existe:</b> ${esc(solution.not_available.join(", "))}</p>` : "";
  return `${reasons}${missing}`;
}

export function proposedPlan(solution: ChatSolution | null, current: ChatAmounts, links: OfferLinks, note: string | null, apart = ""): PlanView {
  const total = current.total_cop;
  const free = total === 0;
  const figure = total == null ? "Por confirmar" : free ? "Gratis" : formatPesos(total);
  const space = spaceOf(current);
  const collectable = current.extras.every((extra) => extra.total_gb) && current.extras.length < 2;
  let label = "Hablar con una persona";
  let href = links.contact;
  if (free && links.signup) [label, href] = ["Empezar gratis", links.signup];
  else if (total && links.checkout && collectable) [label, href] = ["Pagar", links.checkout(current.plan.key, termKey(current.term_months), space)];
  const rows: [string, string][] = current.extras.length
    ? [
        [`Plan ${current.plan.name}`, current.plan.term_cop ? formatPesos(current.plan.term_cop) : "Gratis"],
        ...current.extras.map((extra): [string, string] => [extra.total_gb ? spaceLabel(extra.total_gb) : extra.kind, formatPesos(extra.amount_cop)]),
      ]
    : [];
  return {
    name: current.plan.name,
    figure,
    action: action(href, label),
    body: solution ? reasonsMarkup(solution) : "",
    foot: `${amounts(rows, [free ? "Sin vencimiento" : `Total por ${termName(current.term_months)}`, figure])}${apart}${note ? `<p>${esc(note)}</p>` : ""}${action(href, label === "Pagar" ? `Pagar ${figure}` : label)}`,
  };
}

const propose = (label: string) => `<button type="button" class="mzb-go" data-propose>${esc(label)}</button>`;

export function servicesPlan(solution: Solution, proposal: ComposerProposal): PlanView | null {
  if (!pickedCount(solution)) return null;
  const parts = solutionParts(solution, proposal);
  const totals = parts.filter((part) => part.total);
  const quoted = parts.find((part) => !part.total);
  const lines = totals.map((part) => `<div data-total><dt>${esc(part.label)}</dt><dd>${part.total}</dd></div>`).join("");
  const waiting = quoted ? `<div><dt>${esc(quoted.label)}</dt><dd>${quoted.rows.length}</dd></div>` : "";
  const bar = totals.map((part) => `<b>${part.total} <span>${esc(part.label.toLowerCase())}</span></b>`).join("");
  return {
    kicker: proposal.name,
    name: solution.plan.title ?? solution.plan.name,
    figure: "",
    action: propose(proposal.short),
    bar: bar || `<b>${esc(quoted?.label ?? "")}: ${quoted?.rows.length ?? 0}</b>`,
    body: parts.map((part) => `<div><h3>${esc(part.label)}</h3>${amounts(part.rows)}</div>`).join(""),
    foot: `<dl>${lines}${waiting}</dl><p>${esc(proposal.note)}</p>${propose(proposal.action)}`,
  };
}

export const emptyServices = (proposal: ComposerProposal) =>
  `<div class="mzb-plan-head"><h2><small>${esc(proposal.name)}</small>${esc(proposal.title)}</h2></div><div class="mzb-plan-body"><p>${esc(proposal.empty)}</p></div>`;

export function builtPlan(solution: Solution, links: OfferLinks): PlanView {
  const figure = totalText(solution);
  let button = action(links.contact, "Hablar con una persona");
  if (solution.action === "signup" && links.signup) button = action(links.signup, "Empezar gratis");
  else if (solution.action === "pay" && links.checkout) button = action(links.checkout(solution.plan.key, solution.term), "Pagar");
  const price = (amount: number | null) => (amount == null ? "Se cotiza" : amount ? formatPesos(amount) : "Incluido");
  const rows: [string, string][] = [
    ...(solution.plan.free ? [] : ([[`Plan ${solution.plan.name}`, formatPesos(solution.plan.totals[solution.term])]] as [string, string][])),
    ...solution.lines.map((line): [string, string] => [line.label, price(line.amount)]),
  ];
  return {
    name: solution.plan.name,
    figure,
    action: button,
    body: `${solution.plan.note ? `<p>${esc(solution.plan.note)}</p>` : ""}${solution.quoted ? "<p>Lo que se cotiza tiene su precio antes de pagar.</p>" : ""}`,
    foot: `${amounts(rows, [solution.plan.free ? "Total" : `Total por ${solution.current.label}`, figure])}${button}`,
  };
}
