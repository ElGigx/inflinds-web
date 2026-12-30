import { TERM_NOTE, termTimeline } from "./timeline";
import { choice, choiceKeyDown } from "./choice";
import { esc } from "./escape";
import { icon } from "./icons";
import { createSearch } from "./search";
import {
  buildSolution,
  describeSolution,
  initialSelection,
  pickExtra,
  planTitle,
  quantityOf, unitPrice,
  stepScale,
  totalText,
  visiblePlans,
  type Selection,
  type Solution,
} from "./solution";
import { formatPesos, isFirstPerson, plural } from "./text";
import type { ComposerCatalog, ComposerConfig, ComposerCopy, ComposerExtra, ComposerPlan, EntryKind, IndexEntry } from "./types";

export type EngineContext = {
  config: ComposerConfig;
  viewHost: HTMLElement;
  open(): void;
  close(restore?: boolean): void;
  showTotal(text: string): void;
  announce(text: string): void;
  askAgent(text: string): void;
  embedded?: boolean;
  changed?(solution: Solution): void;
  group?(): number;
};

export type ComposerEngine = {
  warm(): void;
  cancel(): void;
  search(query: string, focus?: boolean): void;
  show(view: "prices" | "builder", preset?: Partial<Selection>): void;
};

const GROUPS: [EntryKind, string][] = [
  ["page", "Páginas"],
  ["answer", "Respuestas"],
  ["module", "Módulos"],
  ["case", "Casos de uso"],
  ["article", "Artículos"],
  ["tool", "Herramientas"],
];

const COPY: ComposerCopy = {
  title: "Arma tu plan",
  start: "Parte de un plan",
  variant: "Qué incluye",
  extras: "Sumar algo más",
  unavailable: "No pudimos cargar los planes",
  once: "Pagos únicos",
  review: "",
};

export function createEngine(context: EngineContext): ComposerEngine {
  const { config, viewHost } = context;
  const doc = viewHost.ownerDocument;
  let index: Promise<IndexEntry[]> | null = null;
  let catalog: Promise<ComposerCatalog | null> | null = null;
  let selection: Selection | null = null;
  let resolved: ComposerCatalog | null = null;
  let current = "";
  let request = 0;
  let copy = COPY;
  let preset: Partial<Selection> | null = null;

  const loadIndex = () => {
    if (!index) {
      index = fetch(config.indexUrl).then((res) => {
        if (!res.ok) throw new Error(String(res.status));
        return res.json() as Promise<IndexEntry[]>;
      });
      index.catch(() => {
        index = null;
      });
    }
    return index;
  };

  const loadCatalog = async (): Promise<ComposerCatalog | null> => {
    if (!catalog) catalog = config.loadCatalog().catch(() => null);
    const value = await catalog;
    if (!value?.plans.length) {
      catalog = null;
      return null;
    }
    resolved = value;
    copy = { ...COPY, ...value.copy };
    return value;
  };

  const link = (url: string, label: string, className = "mzb-link") =>
    `<a class="${className}" href="${esc(url)}" ${context.embedded ? "data-mzb-link" : "data-mzb-go"}>${label}</a>`;

  const paint = (view: string, inner: string, focusHeading: boolean) => {
    const moved = current !== view;
    current = view;
    const back = context.embedded ? "" : `<button type="button" class="mzb-back" data-mzb-back>${icon("back")}Volver a la página</button>`;
    viewHost.innerHTML = `<div class="mzb-view-inner" data-view="${view}">${back}${inner}</div>`;
    context.open();
    if (context.embedded) return;
    const page = viewHost.ownerDocument.defaultView;
    if (moved && page && page.scrollY > 0) page.scrollTo({ top: 0, behavior: "instant" });
    if (focusHeading) viewHost.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
  };

  const exits = (query: string) =>
    `<div class="mzb-actions">
      <button type="button" class="btn-ink mzb-main" data-mzb-ask="${esc(query)}">Preguntarle a ${esc(config.agentName)}</button>
      ${link(config.links.contact, "Hablar con una persona", "link-text mzb-text")}
      ${link(config.links.pricing, "Ver precios", "link-text mzb-text")}
    </div>`;

  const priceSentence = (plans: ComposerPlan[]) => {
    const parts = plans.map((plan) =>
      plan.free
        ? `${plan.name} es gratis.`
        : `${plan.name}: ${formatPesos(plan.perMonth.annual)} al mes si pagas 1 año y ${formatPesos(plan.perMonth.semiannual)} si pagas 6 meses.`,
    );
    return `${parts.join(" ")} Se paga todo el plazo de una vez. ${config.totalLine}`;
  };

  const renderResults = async (query: string, focus: boolean) => {
    const mine = ++request;
    let entries: IndexEntry[];
    try {
      entries = await loadIndex();
    } catch {
      if (mine !== request) return;
      paint("search", `<h2 tabindex="-1">No pudimos buscar</h2><p>Revisa tu conexión e inténtalo de nuevo.</p>${exits(query)}`, false);
      return;
    }
    const engine = createSearch(entries);
    const results = engine.find(query);
    const top = results.find((entry) => entry.answer || entry.live);
    const plans = top?.live ? (await loadCatalog())?.plans : undefined;
    if (mine !== request) return;

    const count = results.length ? plural(results.length, "resultado", "resultados") : "Sin resultados";
    context.announce(count);
    let body = `<p class="mzb-kicker">${count}</p><h2 tabindex="-1">«${esc(query)}»</h2>`;

    if (!results.length) {
      body += `<div class="mzb-card"><h3>No encontré eso escrito</h3><p>Prueba con otras palabras o sigue por aquí.</p>${exits(query)}</div>`;
      paint("search", body, focus);
      return;
    }

    if (isFirstPerson(query)) {
      body += `<div class="mzb-hint"><p>¿Lo revisamos con tu negocio?</p><button type="button" class="link-text mzb-text" data-mzb-ask="${esc(query)}">Preguntarle a ${esc(config.agentName)}</button></div>`;
    }

    if (top && (top.answer || plans)) {
      const related = engine.related(top, results);
      const answer = top.live && plans ? priceSentence(plans) : (top.answer ?? top.summary);
      body += `<article class="mzb-card"><h3>${esc(top.title)}</h3><p>${esc(answer)}</p>
        <p class="mzb-source">Fuente: ${esc(top.source ?? top.title)}</p>${link(top.url, "Ver la página")}
        ${
          related.length
            ? `<p class="mzb-kicker">Relacionado</p><ul class="mzb-list">${related.map((entry) => `<li>${link(entry.url, `<span><b>${esc(entry.title)}</b></span>${icon("go")}`, "mzb-result")}</li>`).join("")}</ul>`
            : ""
        }</article>`;
    }

    for (const [kind, label] of GROUPS) {
      const rows = results.filter((entry) => entry.kind === kind && entry !== top);
      if (!rows.length) continue;
      body += `<h3 class="mzb-kicker">${label}</h3><ul class="mzb-list">${rows
        .map(
          (entry) =>
            `<li>${link(entry.url, `<span><b>${esc(entry.title)}</b><small>${esc(entry.summary)}</small></span>${icon("go")}`, "mzb-result")}</li>`,
        )
        .join("")}</ul>`;
    }
    paint("search", body, focus);
  };

  const unavailable = () =>
    `<h2 tabindex="-1">${esc(copy.unavailable)}</h2><p>Inténtalo de nuevo en un momento.</p><div class="mzb-actions">${link(config.links.pricing, "Ver la página de precios", "btn-ink mzb-main")}</div>`;

  const renderPrices = async () => {
    const mine = ++request;
    const data = await loadCatalog();
    if (mine !== request) return;
    if (!data) {
      paint("prices", unavailable(), true);
      return;
    }
    const cards = data.plans
      .map(
        (plan) => `<li class="mzb-card"><h3>${esc(plan.name)}</h3>
          <p class="mzb-figure">${plan.free ? "Gratis" : `${formatPesos(plan.perMonth.annual)}<small> al mes</small>`}</p>
          ${plan.free ? "" : `<p>Pagando 1 año. ${formatPesos(plan.perMonth.semiannual)} al mes pagando 6 meses.</p>`}
          ${plan.note ? `<p>${esc(plan.note)}</p>` : ""}
          <button type="button" class="link-text mzb-text" data-mzb-plan="${esc(plan.key)}">Armar con ${esc(plan.name)}</button></li>`,
      )
      .join("");
    paint(
      "prices",
      `<p class="mzb-kicker">Solo lo que pediste</p><h2 tabindex="-1">Planes</h2><ul class="mzb-cards">${cards}</ul>
       <p>${esc(config.totalLine)}</p>${link(config.links.pricing, "Ver toda la página de precios")}`,
      true,
    );
  };

  const extraRow = (extra: ComposerExtra, solution: Solution) => {
    const picks = selection as Selection;
    const note = extra.note ? `<small>${esc(extra.note)}</small>` : "";
    if (extra.link) {
      return `<li><span><b>${esc(extra.label)}</b><small>${esc(extra.link.detail)}</small>${note}</span>${link(extra.link.href, esc(extra.link.label), "link-text mzb-text")}</li>`;
    }
    const quantity = quantityOf(solution.plan, picks, extra.id);
    const starting = solution.plan.starting?.[extra.id];
    const chosen = solution.lines.find((line) => line.id === extra.id)?.amount;
    const from = extra.scale?.steps[0]?.price ?? unitPrice(extra, quantity);
    const each = from === 0 ? "Gratis" : from == null ? esc(extra.quote ?? "Se cotiza") : `${extra.scale ? "Desde " : ""}${formatPesos(from)}${extra.suffix ? ` ${esc(extra.suffix)}` : ""}`;
    const cost = starting
      ? `Ya trae ${starting}${chosen ? ` · suma ${formatPesos(chosen)}` : ""}`
      : chosen != null && chosen > 0 && extra.scale
        ? formatPesos(chosen)
        : each;
    const included = extra.included?.[solution.plan.key];
    const price = included ? `${cost} · Tu plan trae ${esc(included)}` : cost;
    const amount = extra.scale && quantity ? `${quantity} ${esc(extra.scale.unit)}` : String(quantity);
    const control =
      extra.scale || extra.stepper
        ? `<span class="mzb-step"><button type="button" data-mzb-step="-1" data-id="${esc(extra.id)}" aria-label="Quitar ${esc(extra.label)}">−</button><output>${amount}</output><button type="button" data-mzb-step="1" data-id="${esc(extra.id)}" aria-label="Sumar ${esc(extra.label)}">+</button></span>`
        : `<button type="button" class="mzb-switch" role="switch" aria-checked="${quantity > 0}" data-mzb-toggle="${esc(extra.id)}" aria-label="${esc(extra.label)}"></button>`;
    return `<li><span><b>${esc(extra.label)}</b><small>${price}</small>${note}</span>${control}</li>`;
  };

  const termBlock = (data: ComposerCatalog, picks: Selection, solution: Solution) => {
    const savings = solution.plan.savings;
    const months = solution.current.months;
    const heading = `<h3 class="mzb-kicker">Plazo</h3>`;
    if (!months || !solution.terms.every((term) => term.months)) {
      const options = solution.terms.map((term) => {
        const total = buildSolution(data, { ...picks, term: term.key }).total;
        return { value: term.key, label: term.label, detail: total ? formatPesos(total) : undefined };
      });
      const line = solution.term === "annual" && savings ? `<p class="mzb-savings">${esc(savings)}</p>` : "";
      return `${heading}${choice("data-mzb-term", "Plazo", solution.term, options)}${line}`;
    }
    const monthly = Math.round(solution.total / months / 100) * 100;
    const saving = !savings ? "" : solution.term === "annual" || savings.startsWith("Con el año") ? savings : `Con 1 año: ${savings.charAt(0).toLowerCase()}${savings.slice(1)}`;
    const exact = monthly * months === solution.total;
    return `${heading}
      <p class="mzb-figure">${formatPesos(solution.total)}</p>
      <p>${exact ? "" : "Cerca de "}${formatPesos(monthly)} al mes · un solo pago</p>
      ${saving ? `<p class="mzb-savings">${esc(saving)}</p>` : ""}
      ${termTimeline({
        attribute: "data-mzb-term",
        label: "Plazo",
        selected: solution.term,
        options: solution.terms.map((term) => ({ value: term.key, label: term.label, months: term.months as number })),
      })}
      <p class="term-note">${TERM_NOTE}</p>`;
  };

  const builderMarkup = (data: ComposerCatalog, solution: Solution) => {
    const picks = selection as Selection;
    const group = context.embedded ? data.groups?.[context.group?.() ?? 0] : undefined;
    const variants = data.variants?.length
      ? `<h3 class="mzb-kicker">${esc(copy.variant)}</h3>${choice(
          "data-mzb-variant",
          copy.variant,
          picks.variant ?? data.variants[0].key,
          data.variants.map((variant) => ({ value: variant.key, label: variant.label })),
        )}`
      : "";
    const planDetail = (plan: ComposerPlan) =>
      plan.detail ?? (plan.free ? "Gratis" : `${formatPesos(plan.perMonth[solution.term])} al mes`);
    const plans = choice(
      "data-mzb-pick",
      copy.start,
      solution.plan.key,
      visiblePlans(data, picks.variant).map((plan) => ({ value: plan.key, label: plan.name, detail: planDetail(plan) })),
    );
    const terms = solution.plan.free || solution.terms.length < 2 ? "" : termBlock(data, picks, solution);
    const open = data.extras.filter((extra) => !extra.hidden && !extra.includedIn?.includes(solution.plan.key));
    const extras = open.map((extra) => extraRow(extra, solution)).join("");
    if (group) {
      const rows = open.filter((extra) => extra.group === group.key);
      const notes = solution.terms.filter((term) => term.note).map((term) => `<p>${esc(term.note as string)}</p>`).join("");
      const levels = group.plans
        ? `${variants}<h3 class="mzb-kicker">${esc(copy.start)}</h3>${plans}${solution.plan.note ? `<p>${esc(solution.plan.note)}</p>` : ""}${terms}${terms ? notes : ""}`
        : "";
      return `${group.hint ? `<p>${esc(group.hint)}</p>` : ""}${levels}${rows.length ? `<div class="mzb-extras"><ul>${rows.map((extra) => extraRow(extra, solution)).join("")}</ul></div>` : ""}`;
    }
    const extrasOpen = viewHost.querySelector("details")?.open || solution.plan.custom ? " open" : "";
    const picked = solution.lines.filter((line) => line.amount !== 0 && open.some((extra) => extra.id === line.id)).length;
    const action =
      solution.action === "quote" || (solution.action === "pay" && !config.links.checkout)
        ? `<button type="button" class="btn-ink mzb-main mzb-pay" data-mzb-quote>Pedir mi cotización</button>`
        : solution.action === "signup" && config.links.signup
          ? link(config.links.signup, "Empezar gratis", "btn-ink mzb-main")
          : solution.action === "pay" && config.links.checkout
            ? link(config.links.checkout(solution.plan.key, solution.term), `Pagar ${formatPesos(solution.total)}`, "btn-ink mzb-main mzb-pay")
            : "";
    const base = solution.plan.custom
      ? ""
      : `<li><span>${esc(planTitle(solution.plan))}${solution.plan.free ? "" : ` · ${esc(solution.current.label)}`}</span><span>${solution.plan.free ? "Gratis" : formatPesos(solution.plan.totals[solution.term])}</span></li>`;
    const row = (line: Solution["lines"][number]) =>
      `<li><span>${esc(line.label)}${line.quantity > 1 ? ` × ${line.quantity}` : ""}</span><span>${line.amount == null ? "Se cotiza" : line.amount === 0 ? (line.once ? "Gratis" : "Incluido") : formatPesos(line.amount)}</span></li>`;
    const notes = solution.lines
      .filter((line) => line.note && line.once)
      .map((line) => `<p>${esc(line.note as string)}</p>`)
      .join("");
    const single = solution.lines.some((line) => line.once && line.amount != null) ? solution.lines.filter((line) => line.once) : [];
    const grand = !single.length
      ? `<p class="mzb-grand"><span>Total</span><strong>${totalText(solution)}</strong></p>`
      : `${solution.total ? `<p class="mzb-grand"><span>Total</span><strong>${formatPesos(solution.total)}${solution.current.suffix ?? ""}</strong></p>` : ""}
        <ul>${single.map(row).join("")}</ul>
        <p class="mzb-grand"><span>${esc(copy.once)}</span><strong>${solution.once ? formatPesos(solution.once) : "Gratis"}</strong></p>
        ${solution.yearly ? `<ul>${solution.lines.filter((line) => line.yearly).map(row).join("")}</ul><p class="mzb-grand"><span>Al año</span><strong>${formatPesos(solution.yearly)}</strong></p>` : ""}`;
    const heading = context.embedded ? "" : `<p class="mzb-kicker">Constructor</p><h2 tabindex="-1">${esc(copy.title)}</h2>`;
    return `${heading}
      ${variants}
      <h3 class="mzb-kicker">${esc(copy.start)}</h3>${plans}
      ${solution.plan.note ? `<p>${esc(solution.plan.note)}</p>` : ""}
      ${terms}
      ${solution.terms.filter((term) => term.note && !solution.plan.free).map((term) => `<p>${esc(term.note as string)}</p>`).join("")}
      ${open.length ? `<details class="mzb-extras"${extrasOpen}><summary>${esc(copy.extras)}${picked ? ` · ${picked}` : ""}</summary><ul>${extras}</ul></details>` : ""}
      ${context.embedded ? "" : `<section class="mzb-summary" aria-label="Resumen">
        <ul>
          ${base}
          ${solution.lines.filter((line) => !single.includes(line) && !(single.length && line.yearly)).map(row).join("")}
        </ul>
        ${grand}
        ${solution.quoted ? `<p>Y ${plural(solution.quoted, "cosa por cotizar", "cosas por cotizar")}. Te llega con su precio antes de que pagues nada.</p>` : ""}
        ${notes}
        ${solution.action === "pay" ? `<p>${esc(config.totalLine)}</p>` : ""}
        <div class="mzb-actions">${action}<button type="button" class="link-text mzb-text" data-mzb-ask="${esc(`Revisa mi solución:\n${describeSolution(solution)}`)}">${esc(copy.review || `Que la revise ${config.agentName}`)}</button></div>
      </section>`}`;
  };

  const selectorOf = (element: HTMLElement) => {
    const attribute = Array.from(element.attributes).find((item) => item.name.startsWith("data-mzb-"));
    if (!attribute) return element.tagName === "SUMMARY" ? "summary" : "";
    const id = element.dataset.id ? `[data-id="${element.dataset.id}"]` : "";
    return `[${attribute.name}="${attribute.value}"]${id}`;
  };

  const revealChosen = (row: Element) => {
    const chosen = row.querySelector('[aria-checked="true"]');
    if (!chosen) return;
    const box = chosen.getBoundingClientRect();
    const frame = row.getBoundingClientRect();
    if (box.left < frame.left + 4) row.scrollLeft -= frame.left + 4 - box.left;
    else if (box.right > frame.right - 4) row.scrollLeft += box.right - frame.right + 4;
  };

  const renderBuilder = async (focusHeading: boolean) => {
    const mine = ++request;
    const data = await loadCatalog();
    if (mine !== request) return;
    if (!data) {
      paint("builder", unavailable(), true);
      return;
    }
    if (!selection || preset) {
      const held = data.groups ? selection : null;
      selection = { ...(held ?? initialSelection(data)), ...preset };
      selection.quantities = { ...held?.quantities, ...selection.quantities };
      preset = null;
    }
    const solution = buildSolution(data, selection);
    const active = doc.activeElement;
    const focused = !focusHeading && active && viewHost.contains(active) ? selectorOf(active as HTMLElement) : "";
    const scrolls = Array.from(viewHost.querySelectorAll(".mzb-scroll"), (item) => item.scrollLeft);
    paint("builder", builderMarkup(data, solution), focusHeading);
    viewHost.querySelectorAll(".mzb-scroll").forEach((item, at) => {
      item.scrollLeft = scrolls[at] ?? 0;
      revealChosen(item);
    });
    if (focused) viewHost.querySelector<HTMLElement>(focused)?.focus({ preventScroll: true });
    context.changed?.(solution);
    context.showTotal(totalText(solution));
    context.announce(`Total ${totalText(solution)}`);
  };

  const renderQuote = async () => {
    const data = await loadCatalog();
    if (!data || !selection) return;
    const solution = buildSolution(data, selection);
    paint(
      "quote",
      `<p class="mzb-kicker">Cotización</p><h2 tabindex="-1">Tus datos</h2>
      <p class="mzb-pre">${esc(describeSolution(solution))}</p>
      <form class="mzb-form" data-mzb-quote-form novalidate>
        <label>Nombre<input name="name" autocomplete="name" required></label>
        <label>Correo<input name="email" type="email" autocomplete="email" required></label>
        <label>Algo que debamos saber (opcional)<textarea name="notes" rows="3"></textarea></label>
        <label class="mzb-check"><input type="checkbox" name="consent" required><span>Autorizo usar mis datos para atenderme, según la ${link(config.privacyHref, "política de datos")}.</span></label>
        <label class="mzb-check"><input type="checkbox" name="marketing"><span>Quiero recibir novedades (opcional).</span></label>
        <p class="mzb-error" role="alert"></p>
        <button type="submit" class="btn-ink mzb-main">Enviar solicitud</button>
      </form>`,
      true,
    );
  };

  const sendQuote = async (form: HTMLFormElement) => {
    const data = new FormData(form);
    const error = form.querySelector(".mzb-error") as HTMLElement;
    const button = form.querySelector("button[type=submit]") as HTMLButtonElement;
    const value = (key: string) => String(data.get(key) ?? "").trim();
    const invalid = !value("name")
      ? ["name", "Escribe tu nombre."]
      : !/^\S+@\S+\.\S+$/.test(value("email"))
        ? ["email", "Escribe un correo válido."]
        : !data.get("consent")
          ? ["consent", "Para enviarla necesitamos tu autorización."]
          : null;
    for (const field of Array.from(form.querySelectorAll("[aria-invalid]"))) field.removeAttribute("aria-invalid");
    error.textContent = invalid ? invalid[1] : "";
    if (invalid) {
      const field = form.querySelector(`[name="${invalid[0]}"]`) as HTMLElement;
      field.setAttribute("aria-invalid", "true");
      field.focus();
      return;
    }
    const catalogData = await loadCatalog();
    if (!catalogData || !selection) return;
    const built = buildSolution(catalogData, selection);
    const solution = [describeSolution(built), catalogData.describeTotals ? `Total: ${totalText(built)}` : ""].filter(Boolean).join("\n");
    button.disabled = true;
    const sent = await config
      .requestQuote({
        name: value("name"),
        email: value("email"),
        message: [solution, value("notes")].filter(Boolean).join("\n\n"),
        marketing: !!data.get("marketing"),
      })
      .catch(() => false);
    if (current !== "quote") return;
    if (!sent) {
      button.disabled = false;
      error.textContent = "No pudimos registrar tu solicitud. Inténtalo de nuevo en unos minutos.";
      return;
    }
    paint("quote", `<h2 tabindex="-1">Recibido</h2><p role="status">Te escribimos con el precio de lo que se cotiza antes de que pagues nada.</p>`, true);
  };

  const update = (change: (picks: Selection) => void) => {
    if (!selection) return;
    change(selection);
    void renderBuilder(false);
  };

  const leave = (restore = true) => {
    request += 1;
    current = "";
    context.close(restore);
  };

  viewHost.addEventListener("keydown", choiceKeyDown);

  viewHost.addEventListener("click", (event) => {
    const target = (event.target as Element).closest<HTMLElement>(
      "[data-mzb-back], [data-mzb-go], [data-mzb-ask], [data-mzb-plan], [data-mzb-pick], [data-mzb-variant], [data-mzb-term], [data-mzb-toggle], [data-mzb-step], [data-mzb-quote]",
    );
    if (!target) return;
    const { mzbAsk, mzbPlan, mzbPick, mzbVariant, mzbTerm, mzbToggle, mzbStep, id } = target.dataset;
    if (target.hasAttribute("data-mzb-back")) {
      leave();
    } else if (target.hasAttribute("data-mzb-go")) {
      const mouse = event as MouseEvent;
      if (mouse.metaKey || mouse.ctrlKey || mouse.shiftKey || mouse.button !== 0) return;
      event.preventDefault();
      const href = target.getAttribute("href") ?? "/";
      leave(false);
      config.navigate(href, true);
    } else if (mzbAsk !== undefined) {
      context.askAgent(mzbAsk);
    } else if (mzbPlan) {
      void loadCatalog().then((data) => {
        if (!data) return;
        if (!selection) selection = initialSelection(data);
        selection.plan = mzbPlan;
        void renderBuilder(true);
      });
    } else if (mzbPick) {
      update((picks) => {
        picks.plan = mzbPick;
      });
    } else if (mzbVariant) {
      update((picks) => {
        picks.variant = mzbVariant;
      });
    } else if (mzbTerm) {
      update((picks) => {
        picks.term = mzbTerm;
      });
    } else if (mzbToggle) {
      update((picks) => {
        pickExtra(resolved, picks.quantities, mzbToggle);
      });
    } else if (mzbStep && id) {
      update((picks) => {
        const scale = resolved?.extras.find((extra) => extra.id === id)?.scale;
        const plan = resolved ? buildSolution(resolved, picks).plan : null;
        const current = plan ? quantityOf(plan, picks, id) : (picks.quantities[id] ?? 0);
        const next = scale ? stepScale(scale, current, Number(mzbStep)) : Math.max(0, current + Number(mzbStep));
        picks.quantities[id] = Math.max(plan?.starting?.[id] ?? 0, next);
      });
    } else if (target.hasAttribute("data-mzb-quote")) {
      void renderQuote();
    }
  });

  viewHost.addEventListener("submit", (event) => {
    event.preventDefault();
    void sendQuote(event.target as HTMLFormElement);
  });

  return {
    cancel() {
      request += 1;
    },
    warm() {
      void loadIndex().catch(() => undefined);
    },
    search(query, focus = false) {
      void renderResults(query, focus);
    },
    show(view, next) {
      preset = next ?? null;
      void (view === "prices" ? renderPrices() : renderBuilder(true));
    },
  };
}
