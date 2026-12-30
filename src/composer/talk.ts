import { CASTOR, COLIBRI, mascotSvg } from "./mascot";
import { pixelArt } from "./mascot/items";
import { artSvg } from "./mascot/stage";
import { sanitizeHtml } from "./sanitize";
import { solveChallenge } from "./challenge";
import { contactProblem, suggestEmail } from "./contact";
import {
  authorLabel,
  CHAT_LIMIT,
  createChatSession,
  readStored,
  splitContact,
  statusOf,
  unanswered,
  WAITING_NOTE,
  type ChatMessage,
  type ChatReply,
  type ChatState,
} from "./conversation";
import type { ComposerEngine } from "./engine";
import { esc } from "./escape";
import { createFinder, typesIn } from "./finder";
import { icon } from "./icons";
import {
  aboutMarkup,
  acceptRaise,
  adoptSelection,
  choosePlan,
  chooseSpace,
  draftPlan,
  emptyDraft,
  hasDraft,
  isBlank,
  moduleNamed,
  panelMarkup,
  selectionOf,
  stagesMarkup,
  stagesOf,
  takeProposal,
  toggleModule,
  undoChange,
} from "./builder";
import { choiceKeyDown } from "./choice";
import {
  apartLine,
  builtPlan,
  chevron,
  emptyCard,
  factsOf,
  knowledgeMarkup,
  proposedPlan,
  servicesPlan,
  type ChatProgress,
  type ChatSelection,
  type ChatSolution,
  type PlanView,
  type SelectionInput,
} from "./offer";
import { describeProposal, pickedCount, pickedLines, totalText, type Selection, type Solution } from "./solution";
import type { BusinessDirectory, BusinessType, ChatPerson as Identity, ComposerCatalog, ComposerChat, ComposerConfig, ComposerOffer } from "./types";

export const TALK_DRAFT = "merez.chat.draft";
const TALK_FACTS = "merez.chat.facts";

const SPEAKING_MS = 1600;
const DIRECTORY_MS = 1500;
const SIMILAR_LIMIT = 4;
const STALLED_LIMIT = 2;
const ARMING = "Marca lo que necesitas. Si dudas, pregúntame aquí.";
const EMPTY_PLAN = "Aquí verás tu plan y lo que pagarás.";
const FOLD = '<svg class="mzb-ico" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 6l-6 6 6 6M19 6l-6 6 6 6"/></svg>';
const CONSENT = "Autorizo el tratamiento de mis datos para que me contacten, según la política de datos.";
const DECLINED = "Listo, no guardo tus datos. Sin ellos no puedo usar la IA, pero puedes buscar, ver precios y armar tu solución.";
const UNSENT = "No pudimos enviar tu mensaje. Intenta de nuevo en un momento.";
const UNREAD = "No pudimos traer la conversación. Revisa tu conexión.";

type Step = "name" | "contact" | "company";

type Fix = { key: string; draft: string };

type Ask = { mode: "first" | "later"; steps: Step[]; at: number; values: Partial<Record<Step, string>>; consent: boolean; draft: string; proposed: string };

const STEPS: Record<Step, { label: string; note: string; autocomplete: string }> = {
  name: { label: "Tu nombre", note: "Para saber con quién hablo", autocomplete: "name" },
  contact: { label: "WhatsApp o correo", note: "Para responderte y retomar", autocomplete: "on" },
  company: { label: "Tu negocio (opcional)", note: "Para entender lo que necesitas", autocomplete: "organization" },
};

export type TalkHooks = {
  think(): () => void;
  speak(active: boolean): void;
  celebrate(): void;
};

export type Talk = {
  element: HTMLElement;
  show(text?: string, quiet?: boolean): void;
  escape(): boolean;
  build(preset?: Partial<Selection>): void;
  welcome(steps: string[]): void;
  hide(): void;
  destroy(): void;
};

const keeper = (name: string) => ({
  get(): string {
    try {
      return sessionStorage.getItem(name) ?? "";
    } catch {
      return "";
    }
  },
  set(value: string): void {
    try {
      if (value) sessionStorage.setItem(name, value);
      else sessionStorage.removeItem(name);
    } catch {
      return;
    }
  },
});

const stored = keeper(TALK_DRAFT);
const facts = keeper(TALK_FACTS);

function keptFacts(): Record<string, string> {
  try {
    const value: unknown = JSON.parse(facts.get() || "{}");
    return value && typeof value === "object" ? (value as Record<string, string>) : {};
  } catch {
    return {};
  }
}

async function fingerprint(text: string): Promise<string | undefined> {
  try {
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
    return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
  } catch {
    return undefined;
  }
}

export function createTalk(root: HTMLElement, config: ComposerConfig, hooks: TalkHooks): Talk {
  const chat = config.chat as ComposerChat;
  const doc = root.ownerDocument;
  const win = doc.defaultView as Window;
  const agent = config.agentName;
  const session = createChatSession({
    key: chat.key,
    api: chat.api.replace(/\/$/, ""),
    fields: () => chat.fields?.() ?? {},
    failure: (cause) => cause,
  });
  const marker = `merez.chat.unidentified.${chat.key.slice(0, 16)}`;
  const unidentified = (token: string | null) => {
    adopted = !!token;
    try {
      if (token) localStorage.setItem(marker, token);
      else localStorage.removeItem(marker);
    } catch {
      return;
    }
  };
  const dropSession = () => {
    session.keep(null);
    chat.identified?.(null);
  };
  const policy = () => new URL(config.privacyHref, win.location.origin).href;
  const policyLink = `<a href="${esc(config.privacyHref)}" target="_blank" rel="noopener">política de datos</a>`;
  const avatar = `<span class="mzb-avatar">${mascotSvg(COLIBRI, { wear: config.mascotWear })}</span>`;

  const element = doc.createElement("section");
  element.className = "mzb-talk";
  element.hidden = true;
  element.setAttribute("aria-label", `Conversación con ${agent}`);
  element.dataset.view = "talk";
  const blank = (): ChatProgress | null => {
    if (!chat.facts?.length) return null;
    const kept = chat.keepsFacts ? keptFacts() : {};
    const entries = chat.facts.map(({ key, label }) => ({ key, label, ...(typeof kept[key] === "string" && kept[key] ? { value: kept[key] } : {}) }));
    return { known: entries.filter((fact) => fact.value), missing: entries.filter((fact) => !fact.value), ready: false };
  };
  const brand = chat.brand ? `<div class="mzb-brand"><a href="${esc(chat.brand.href)}" aria-label="${esc(chat.brand.label)}" data-mzb-link>${chat.brand.logo}</a></div>` : "";
  element.innerHTML = `${brand}<div class="mzb-talk-top">
  <button type="button" class="mzb-talk-icon" data-mzb-talk="back" aria-label="Volver a la página">${icon("back")}</button>
  ${avatar}
  <p class="mzb-talk-who"><b>${esc(agent)}</b><span role="status" data-talk-state>En línea</span></p>
  <div class="mzb-views" role="group" aria-label="Vistas"><button type="button" data-view-tab="talk" aria-pressed="true">${esc(agent)}</button><button type="button" data-view-tab="build" aria-pressed="false">Armar <i hidden></i></button></div>
  ${chat.brand?.mark ? `<span class="mzb-talk-mark">${chat.brand.mark}</span>` : ""}
  <button type="button" class="mzb-talk-icon" popovertarget="mzb-talk-menu" aria-label="Más opciones">⋯</button>
</div>
<div class="mzb-know" hidden></div>
<div class="mzb-talk-log" role="log" aria-label="Mensajes" tabindex="0"></div>
<section class="mzb-build" aria-label="Arma tu plan">
  <button type="button" class="mzb-fold" data-fold aria-expanded="false"><span data-fold-name>Armar</span><small><span>Comprimir</span>${FOLD}</small></button>
  <div class="mzb-stages" role="tablist" aria-label="Etapas" hidden></div>
  <p class="mzb-sr" role="status" data-build-live></p>
  <div class="mzb-panel" id="mzb-stage-panel" role="tabpanel" tabindex="0" hidden></div>
  <div class="mzb-build-host"></div>
</section>
<aside class="mzb-plan" id="mzb-plan" aria-label="Tu plan" hidden></aside>
<div class="mzb-planbar" hidden></div>
<button type="button" class="mzb-peek" data-view-tab="talk"><span data-said></span><b>Ver chat</b></button>
<div class="mzb-talk-dock">
<div class="mzb-talk-check" hidden></div>
<form class="mzb-talk-form" data-ask="chat" novalidate>
  <label class="mzb-sr" for="mzb-talk-input">Tu mensaje</label>
  <span class="mzb-ask-step" hidden></span>
  <textarea id="mzb-talk-input" rows="1" maxlength="${CHAT_LIMIT}" placeholder="Escribe tu mensaje" enterkeyhint="send" aria-describedby="mzb-ask-error"></textarea>
  <button type="submit" class="mzb-talk-send" aria-label="Enviar">${icon("up")}</button>
  <p class="mzb-talk-error" id="mzb-ask-error" role="alert"></p>
  <button type="button" class="mzb-suggest" hidden></button>
  <div class="mzb-ask-consent" role="group" aria-labelledby="mzb-ask-question" tabindex="-1" hidden>
    <p id="mzb-ask-question">${esc(CONSENT.replace("la política de datos.", ""))}la ${policyLink}.</p>
    <div><button type="button" data-ask-consent="yes">Sí, autorizo</button><button type="button" data-ask-consent="no">No</button></div>
  </div>
</form>
<input class="mzb-talk-trap" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
<div class="mzb-talk-under"><p class="mzb-talk-legal"></p><button type="button" data-ask-later hidden>Ahora no</button></div>
</div>
<div id="mzb-talk-menu" class="mzb-pop" popover>
  <h2>Más opciones</h2>
  <a class="mzb-option" href="${esc(config.links.contact)}" data-mzb-link>Hablar con una persona</a>
  ${chat.clientHref ? `<a class="mzb-option" href="${esc(chat.clientHref)}" data-mzb-link>Soy cliente</a>` : ""}
  <button type="button" class="mzb-option" data-mzb-talk="reset">Empezar de nuevo</button>
  <button type="button" class="mzb-option" data-mzb-talk="erase" hidden>Sí, borrar de este equipo</button>
</div>
<div class="mzb-pop mzb-about-card" popover role="dialog" aria-labelledby="mzb-about-title"></div>`;
  root.appendChild(element);

  const find = <T extends Element>(selector: string) => element.querySelector(selector) as unknown as T;
  const log = find<HTMLElement>(".mzb-talk-log");
  const check = find<HTMLElement>(".mzb-talk-check");
  const form = find<HTMLFormElement>(".mzb-talk-form");
  const message = find<HTMLTextAreaElement>("textarea");
  const single = doc.createElement("input");
  single.id = message.id;
  single.maxLength = 150;
  single.setAttribute("aria-describedby", "mzb-ask-error");
  let input: HTMLTextAreaElement | HTMLInputElement = message;
  const label = find<HTMLLabelElement>(".mzb-talk-form label");
  const stepCount = find<HTMLElement>(".mzb-ask-step");
  const problemLine = find<HTMLElement>(".mzb-talk-error");
  const suggestion = find<HTMLButtonElement>(".mzb-suggest");
  const consentBox = find<HTMLElement>(".mzb-ask-consent");
  const legal = find<HTMLElement>(".mzb-talk-legal");
  const later = find<HTMLButtonElement>("[data-ask-later]");
  const trap = find<HTMLInputElement>(".mzb-talk-trap");
  const send = find<HTMLButtonElement>(".mzb-talk-send");
  const state = find<HTMLElement>("[data-talk-state]");
  const menu = find<HTMLElement>("#mzb-talk-menu");
  const erase = find<HTMLButtonElement>('[data-mzb-talk="erase"]');

  let loading: Promise<void> | null = null;
  let busy = false;
  let noted = false;
  let adopted = false;
  let pending = "";
  let person = "";
  let speaking = 0;
  let generation = 0;
  let asking: Ask | null = null;
  let known: Identity | null = null;
  let picked: { key: string; name: string } | null = null;
  let progress: ChatProgress | null = blank();
  let guessed = !!progress && !chat.keepsFacts;
  let catalog: ComposerCatalog | null = null;
  let services: (ComposerCatalog & Required<Pick<ComposerCatalog, "groups" | "proposal">>) | null = null;
  let group = 0;
  let waiting: Partial<Selection> | undefined;
  let awaiting = "";
  const guided = new Set<string>();
  let proposing = "";
  let proposed = "";
  let toLevels = false;
  let draft = emptyDraft();
  let directory: Promise<BusinessDirectory> | null = null;
  let stalled = 0;
  let prompted: string[] = [];
  let proposal: ChatSolution | null = null;
  let selection: ChatSelection | null = null;
  let unsent = false;
  let revision = 0;
  let painted = "";
  let built: Solution | null = null;
  let manual = false;
  let factsOpen = false;
  let fixing: Fix | null = null;
  let engine: Promise<ComposerEngine> | null = null;

  const knowledge = find<HTMLElement>(".mzb-know");
  const planCard = find<HTMLElement>(".mzb-plan");
  const planBar = find<HTMLElement>(".mzb-planbar");
  let buildHost = find<HTMLElement>(".mzb-build-host");
  const fold = find<HTMLButtonElement>("[data-fold]");
  const count = find<HTMLElement>(".mzb-views i");
  const tab = find<HTMLButtonElement>('.mzb-views [data-view-tab="talk"]');
  const said = find<HTMLElement>("[data-said]");
  const stageTabs = find<HTMLElement>(".mzb-stages");
  const panel = find<HTMLElement>(".mzb-panel");
  const live = find<HTMLElement>("[data-build-live]");
  const about = find<HTMLElement>(".mzb-about-card");
  const foldName = find<HTMLElement>("[data-fold-name]");
  const staged = () => stagesOf(catalog).length > 0;

  const rest = () => {
    state.textContent = person ? `Te atiende ${person}` : "En línea";
    tab.textContent = person || agent;
  };

  const peek = () => {
    const replies = log.querySelectorAll(".mzb-msg:not(.mzb-mine):not([data-thinking])");
    if (replies.length < 2) {
      said.textContent = ARMING;
      return;
    }
    const last = replies[replies.length - 1].cloneNode(true) as HTMLElement;
    last.querySelector("small")?.remove();
    said.textContent = last.textContent;
  };

  const confirmed = () => (unsent ? null : selection);

  const touch = () => {
    revision += 1;
    unsent = true;
  };

  const carry = (): { selection?: SelectionInput } => (unsent && catalog ? { selection: selectionOf(catalog, draft) } : {});

  const acknowledge = (sent: SelectionInput | undefined, at: number, next: ChatState) => {
    if (!sent || next.selection === undefined || at !== revision) return;
    if (isBlank(sent) === (next.selection === null)) unsent = false;
  };

  const settleDraft = () => {
    if (!catalog || !staged()) return;
    if (takeProposal(catalog, draft, proposal)) touch();
    if (selection && !unsent && !draft.touched && isBlank(selectionOf(catalog, draft))) adoptSelection(catalog, draft, proposal, selection);
  };

  const paintPlan = () => {
    const links = { signup: config.links.signup, checkout: config.links.checkout, contact: config.links.contact };
    const drafted = catalog && staged() && (hasDraft(draft) || proposal) && [proposal, confirmed()].every((item) => !item || catalog?.plans.some((plan) => plan.key === item.plan.key));
    let shown: PlanView | null = null;
    if (services) shown = manual && built ? servicesPlan(built, services.proposal) : null;
    else     if (catalog && drafted) shown = draftPlan(catalog, draft, proposal, links, confirmed());
    else if (manual && built) shown = builtPlan(built, links);
    else {
      const current = confirmed() ?? proposal;
      const apart = confirmed()?.separate_modules.length ? apartLine("los módulos que no trae tu plan") : "";
      if (current) shown = proposedPlan(proposal, current, links, chat.planNotes?.[current.plan.key] ?? null, apart);
    }
    planBar.hidden = !shown;
    planCard.hidden = false;
    planCard.toggleAttribute("data-empty", !shown);
    if (!shown) {
      element.removeAttribute("data-plan-open");
      planBar.replaceChildren();
      const blank = services ? emptyCard(services.proposal.name, services.proposal.title, services.proposal.empty) : emptyCard("Tu plan", "Aún vacío", EMPTY_PLAN);
      planCard.innerHTML = sanitizeHtml(blank);
      return;
    }
    const open = element.hasAttribute("data-plan-open");
    const reading = planCard.querySelector(".mzb-plan-body")?.scrollTop ?? 0;
    const held = planCard.contains(doc.activeElement) ? (doc.activeElement as HTMLElement).dataset.planTerm : undefined;
    planCard.innerHTML = sanitizeHtml(`<div class="mzb-plan-head"><h2><small>${esc(shown.kicker ?? "Tu plan")}</small>${esc(shown.name)}</h2><button type="button" data-view-tab="build">Cambiar</button></div><div class="mzb-plan-body">${shown.body}</div><div class="mzb-plan-foot">${shown.foot}</div>`);
    planBar.innerHTML = sanitizeHtml(`<button type="button" data-plan-toggle aria-expanded="${open}" aria-controls="mzb-plan">${shown.bar ? (open ? "" : shown.bar) : `<b>${esc(shown.name)} · ${esc(shown.figure)}</b>`}<small>${open ? "Volver" : "Ver qué trae"}${chevron(!open)}</small></button>${shown.action}`);
    (planCard.querySelector(".mzb-plan-body") as HTMLElement).scrollTop = reading;
    if (held) planCard.querySelector<HTMLElement>(`[data-plan-term="${held}"]`)?.focus({ preventScroll: true });
  };

  const paintGroups = (loaded: NonNullable<typeof services>) => {
    const focused = stageTabs.contains(doc.activeElement);
    const picked = (key: string) => {
      if (!built) return 0;
      const lines = pickedLines(built).filter((line) => loaded.extras.some((extra) => extra.id === line.id && extra.group === key)).length;
      return lines + (loaded.groups.some((item) => item.key === key && item.plans) && !built.plan.custom ? 1 : 0);
    };
    stageTabs.hidden = false;
    panel.hidden = true;
    buildHost.hidden = false;
    foldName.textContent = element.dataset.view === "build" ? (loaded.copy?.title ?? "Armar") : "Armar";
    stageTabs.innerHTML = sanitizeHtml(loaded.groups
      .map((item, at) => {
        const marked = picked(item.key);
        const on = at === group;
        return `<button type="button" role="tab" id="mzb-group-${esc(item.key)}" data-stage="${at}" aria-controls="mzb-group-panel" aria-selected="${on}" tabindex="${on ? 0 : -1}">${esc(item.label)}${marked ? `<i>${marked}<span class="mzb-sr"> marcados</span></i>` : ""}</button>`;
      })
      .join(""));
    const current = stageTabs.querySelector<HTMLElement>('[aria-selected="true"]');
    buildHost.id = "mzb-group-panel";
    buildHost.setAttribute("role", "tabpanel");
    buildHost.setAttribute("aria-labelledby", current?.id ?? "");
    if (current && stageTabs.scrollWidth > stageTabs.clientWidth) stageTabs.scrollLeft = current.offsetLeft - stageTabs.offsetLeft - (stageTabs.clientWidth - current.offsetWidth) / 2;
    if (focused) current?.focus({ preventScroll: true });
  };

  const paintCount = () => {
    const marked = built ? pickedCount(built) : 0;
    count.textContent = String(marked);
    count.hidden = !marked;
  };

  const openLevels = () => {
    const levels = services?.groups.findIndex((item) => item.plans) ?? -1;
    if (!toLevels || levels < 0) return;
    toLevels = false;
    group = levels;
  };

  const paintStages = () => {
    if (services) {
      paintGroups(services);
      return;
    }
    const active = doc.activeElement as HTMLElement | null;
    const keep = active && (stageTabs.contains(active) || panel.contains(active)) ? active.dataset.keep : undefined;
    const group = active && panel.contains(active) ? ["data-build-plan", "data-build-space"].find((name) => active.hasAttribute(name)) : undefined;
    stageTabs.hidden = panel.hidden = !catalog || !staged();
    buildHost.hidden = !stageTabs.hidden;
    foldName.textContent = !stageTabs.hidden && element.dataset.view === "build" ? "Arma tu plan" : "Armar";
    if (!catalog || stageTabs.hidden) return;
    const row = stageTabs.scrollLeft;
    stageTabs.innerHTML = sanitizeHtml(stagesMarkup(catalog, draft));
    panel.innerHTML = sanitizeHtml(panelMarkup(catalog, draft, proposal, agent, confirmed()));
    const current = stageTabs.querySelector<HTMLElement>('[aria-selected="true"]');
    panel.setAttribute("aria-labelledby", current?.id ?? "");
    stageTabs.scrollLeft = row;
    if (current && stageTabs.scrollWidth > stageTabs.clientWidth) {
      const middle = current.offsetLeft - stageTabs.offsetLeft - (stageTabs.clientWidth - current.offsetWidth) / 2;
      if (current.offsetLeft - stageTabs.offsetLeft < row || current.offsetLeft - stageTabs.offsetLeft + current.offsetWidth > row + stageTabs.clientWidth) stageTabs.scrollLeft = middle;
    }
    count.textContent = String(draft.picks.size);
    count.hidden = !draft.picks.size;
    if (keep) element.querySelector<HTMLElement>(`.mzb-build [data-keep="${keep}"]`)?.focus({ preventScroll: true });
    else if (group) panel.querySelector<HTMLElement>(`[${group}][aria-checked="true"]`)?.focus({ preventScroll: true });
  };

  const focusBuilt = (keep: string | null) => panel.querySelector<HTMLElement>(keep ? `[data-keep="${keep}"]` : '[data-build-plan][aria-checked="true"]')?.focus();

  const rebuilt = (changed: boolean) => {
    if (changed) touch();
    live.textContent = draft.notice;
    paintStages();
    if (changed) paintPlan();
  };

  const answerRaise = (up: boolean) => {
    const { raise } = draft;
    if (!raise || !catalog) return;
    const accepted = up && acceptRaise(catalog, draft, proposal, confirmed());
    draft.raise = null;
    rebuilt(accepted);
    focusBuilt("module" in raise ? `module-${raise.module}` : accepted ? null : `more-${raise.space}`);
  };

  const goStage = (at: number, focus: boolean) => {
    if (services) {
      group = Math.min(Math.max(0, at), services.groups.length - 1);
      if (element.dataset.view !== "build") view("build");
      paintGroups(services);
      void loadEngine().then((ready) => ready.show("builder"));
      buildHost.scrollTop = 0;
      if (focus) stageTabs.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
      return;
    }
    draft.stage = Math.min(Math.max(0, at), stagesOf(catalog).length);
    Object.assign(draft, { notice: "", raise: null, undo: null });
    if (element.dataset.view !== "build") view("build");
    else paintStages();
    panel.scrollTop = 0;
    if (focus) stageTabs.querySelector<HTMLElement>('[aria-selected="true"]')?.focus({ preventScroll: true });
  };

  const showAbout = (key: string) => {
    const item = catalog ? moduleNamed(catalog, key) : undefined;
    if (!item || typeof about.showPopover !== "function") return;
    about.innerHTML = sanitizeHtml(aboutMarkup(item));
    about.showPopover();
  };

  const loadStages = () => {
    config.loadCatalog().then(
      (loaded) => {
        if (loaded?.groups?.length && loaded.proposal) {
          services = { ...loaded, groups: loaded.groups, proposal: loaded.proposal };
          find<HTMLElement>(".mzb-build").setAttribute("aria-label", loaded.copy?.title ?? "Armar");
          planCard.setAttribute("aria-label", loaded.proposal.name);
          openLevels();
          paintStages();
          paintCount();
          paintPlan();
          if (element.dataset.view === "build") void loadEngine().then((ready) => {
            ready.show("builder", waiting);
            waiting = undefined;
          });
          return;
        }
        if (!loaded?.stages?.length) return;
        catalog = loaded;
        settleDraft();
        paintStages();
        paintPlan();
      },
      () => undefined,
    );
  };

  const paintKnowledge = () => {
    knowledge.hidden = !progress;
    if (progress) knowledge.innerHTML = sanitizeHtml(knowledgeMarkup(progress, factsOpen));
    else knowledge.replaceChildren();
  };

  const loadEngine = () => {
    if (!engine) {
      engine = import("./engine").then((module) =>
        module.createEngine({
          config,
          viewHost: buildHost,
          embedded: true,
          open: () => undefined,
          close: () => undefined,
          showTotal: () => undefined,
          announce: () => undefined,
          askAgent: () => undefined,
          group: () => group,
          changed: (solution) => {
            built = solution;
            if (services) {
              paintCount();
              paintGroups(services);
              paintPlan();
              live.textContent = manual ? totalText(solution) : "";
              return;
            }
            const marked = solution.lines.filter((line) => line.id.startsWith("module:")).length;
            count.textContent = String(marked);
            count.hidden = !marked;
            if (manual) paintPlan();
          },
        }),
      );
      engine.catch(() => {
        engine = null;
      });
    }
    return engine;
  };

  const renderBuild = () => {
    if (manual && buildHost.childElementCount) return;
    const preset = !manual && proposal ? { plan: proposal.plan.key, term: proposal.term_months === 6 ? "semiannual" : "annual" } : undefined;
    void loadEngine().then((ready) => ready.show("builder", preset));
  };

  const view = (next: "talk" | "build") => {
    element.dataset.view = next;
    element.removeAttribute("data-plan-open");
    fold.setAttribute("aria-expanded", String(next === "build"));
    paintStages();
    element.querySelectorAll<HTMLElement>(".mzb-views [data-view-tab]").forEach((button) => button.setAttribute("aria-pressed", String(button.dataset.viewTab === next)));
    paintPlan();
    if (next === "build") {
      peek();
      if (!staged()) renderBuild();
    } else bottom();
  };

  const apply = (next: ChatState, live: boolean): boolean => {
    if (!next.progress || !Array.isArray(next.progress.known) || !Array.isArray(next.progress.missing)) {
      if (guessed) {
        guessed = false;
        progress = null;
        paintKnowledge();
      }
      return false;
    }
    guessed = false;
    if (JSON.stringify(next.progress) !== JSON.stringify(progress)) {
      progress = next.progress;
      paintKnowledge();
    }
    const picked = next.selection === undefined ? selection : next.selection;
    const arrived = live && !proposal && !!next.solution;
    proposal = next.solution ?? null;
    selection = picked;
    const shown = JSON.stringify([proposal, confirmed()]);
    if (shown === painted) return false;
    painted = shown;
    settleDraft();
    paintStages();
    paintPlan();
    if (!manual && !staged() && element.dataset.view === "build") renderBuild();
    if (arrived) hooks.celebrate();
    return arrived;
  };

  const bottom = () => {
    log.scrollTop = log.scrollHeight;
  };

  const add = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text = ""): HTMLElementTagNameMap[K] => {
    const node = doc.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    log.appendChild(node);
    bottom();
    return node;
  };

  const write = (node: HTMLElement, body: string, listed = false) => {
    if (listed && /^- /m.test(body)) {
      let list: HTMLUListElement | null = null;
      for (const line of body.split("\n")) {
        const item = line.startsWith("- ");
        if (item && !list) {
          list = doc.createElement("ul");
          node.append(list);
        }
        if (!item) list = null;
        if (!line) continue;
        const holder = doc.createElement(item ? "li" : "span");
        const lead = item ? /^- ([^:\n]{1,40}:)(?!\/)(.*)$/.exec(line) : null;
        if (lead) {
          const strong = doc.createElement("b");
          strong.textContent = lead[1];
          holder.append(strong);
        }
        write(holder, lead ? lead[2] : item ? line.slice(2) : line);
        (list ?? node).append(holder);
      }
      return;
    }
    body.split(/(https?:\/\/[^\s<>()]*[^\s<>().,;:!?])/g).forEach((part, at) => {
      if (at % 2 === 0) {
        node.append(doc.createTextNode(part));
        return;
      }
      const link = doc.createElement("a");
      link.href = part;
      link.textContent = part;
      if (link.origin === win.location.origin) link.setAttribute("data-mzb-link", "");
      else {
        link.target = "_blank";
        link.rel = "noopener noreferrer";
      }
      node.append(link);
    });
  };

  const bubble = (message: ChatMessage) => {
    const kind = message.system ? "mzb-msg mzb-system" : message.mine ? "mzb-msg mzb-mine" : "mzb-msg";
    const node = add("div", kind);
    const label = authorLabel(message, agent);
    if (label) {
      const who = doc.createElement("small");
      if (message.author !== "human") who.className = "mzb-sr";
      who.textContent = message.author === "human" ? label : `${label}: `;
      node.append(who);
    }
    write(node, message.body, !message.mine);
    bottom();
    return node;
  };

  const speak = () => {
    win.clearTimeout(speaking);
    hooks.speak(true);
    state.textContent = "Respondiendo";
    speaking = win.setTimeout(() => {
      hooks.speak(false);
      rest();
    }, SPEAKING_MS);
  };

  const render = (messages: ChatMessage[], live = true, celebrating = false) => {
    let answered = false;
    for (const message of messages) {
      if (!session.accept(message)) continue;
      bubble(message);
      if (message.mine || message.system) continue;
      noted = false;
      answered = true;
      person = message.author === "human" ? authorLabel(message) : "";
    }
    if (answered && live && !celebrating) speak();
    else if (answered) rest();
    if (answered) peek();
  };

  const local = (body: string, mine = false) => bubble({ id: 0, mine, system: false, author: mine ? "customer" : "ai", body, created_at: null });

  const learn = (key: string, value: string) => {
    facts.set(JSON.stringify({ ...keptFacts(), [key]: value }));
    progress = blank();
    paintKnowledge();
  };

  const propose = () => {
    if (!services || !built || busy) return;
    const known = (progress?.known ?? []).map((fact): [string, string] => [fact.label, fact.value ?? ""]);
    const text = describeProposal(built, services.proposal, known);
    if (text === proposed && session.token) {
      view("talk");
      input.focus({ preventScroll: true });
      return;
    }
    if (proposing && pending === proposing) pending = "";
    proposing = text;
    awaiting = "";
    view("talk");
    input.focus({ preventScroll: true });
    void submit(text).then(() => {
      if (!element.hidden && !form.contains(doc.activeElement)) (asking?.consent ? consentBox : input).focus({ preventScroll: true });
    });
  };

  const clearOffers = () => log.querySelectorAll(".mzb-offer").forEach((node) => node.remove());

  const offers = () => (chat.offers ?? []).filter((item) => item.action !== "find" || !!chat.directory);

  const similar = async (text: string): Promise<BusinessType[]> => {
    if (!chat.directory) return [];
    directory ??= chat.directory();
    directory.catch(() => {
      directory = null;
    });
    const late = new Promise<null>((resolve) => win.setTimeout(() => resolve(null), DIRECTORY_MS));
    const data = await Promise.race([directory.catch(() => null), late]);
    return data ? typesIn(data, text) : [];
  };

  const chooseKind = (kinds: BusinessType[]) => {
    const question = local("¿Cuál se parece más a tu negocio?");
    const settle = (type: BusinessType | null) => {
      question.remove();
      clearOffers();
      picked = type ? { key: type.key, name: type.name } : null;
      startAsk("first");
    };
    clearOffers();
    const node = add("div", "mzb-offer");
    for (const type of [...kinds.slice(0, SIMILAR_LIMIT), null]) {
      const button = doc.createElement("button");
      button.type = "button";
      button.textContent = type?.name ?? "Ninguno de estos";
      button.addEventListener("click", () => settle(type));
      node.append(button);
    }
    bottom();
  };

  const suggest = () => {
    if (asking || fixing || person || busy) return;
    if (stalled >= STALLED_LIMIT) {
      offer([
        { action: "build", label: "Armar mi plan" },
        { action: "contact", label: "Hablar con una persona" },
      ]);
      return;
    }
    if (proposal) offer((chat.planPrompts ?? []).filter((label) => !prompted.includes(label)).map((label) => ({ action: "send", label })));
  };

  const offer = (items: ComposerOffer[]) => {
    clearOffers();
    if (!items.length) return;
    const node = add("div", "mzb-offer");
    for (const item of items) {
      if (item.action === "contact") {
        const link = doc.createElement("a");
        link.href = config.links.contact;
        link.textContent = item.label;
        link.setAttribute("data-mzb-link", "");
        node.append(link);
        continue;
      }
      const button = doc.createElement("button");
      button.type = "button";
      button.textContent = item.label;
      button.addEventListener("click", () => {
        if (item.action === "find") {
          openFinder();
          return;
        }
        if (item.action === "build") {
          view("build");
          return;
        }
        if (item.action === "send") {
          prompted.push(item.label);
          void submit(item.label);
          return;
        }
        clearOffers();
        awaiting = "";
        local(item.label, true);
        local(item.reply);
        offer(items.filter((other) => other !== item));
        input.focus({ preventScroll: true });
      });
      node.append(button);
    }
    bottom();
  };

  const paintUnder = () => {
    later.hidden = !fixing && (!asking || asking.consent);
    later.textContent = fixing ? "Dejar así" : "Ahora no";
    if (fixing) legal.textContent = progress?.known.some((fact) => fact.key === fixing?.key) ? "Solo cambia este dato" : chat.keepsFacts ? "Para entender lo que necesitas" : "Para afinar tu plan";
    else if (!asking) {
      legal.innerHTML = sanitizeHtml(session.token && !adopted ? `Respuestas con IA · ${policyLink}` : `Nada sale de aquí sin tu permiso · ${policyLink}`);
    } else if (asking.consent) legal.textContent = "Todavía no he enviado tus datos";
    else legal.textContent = STEPS[asking.steps[asking.at]].note;
  };

  const swap = (next: HTMLTextAreaElement | HTMLInputElement) => {
    if (input === next) return;
    input.replaceWith(next);
    input = next;
  };

  const paint = () => {
    const step = asking && !asking.consent ? asking.steps[asking.at] : null;
    const consent = !!asking?.consent;
    const fact = fixing && progress ? factsOf(progress).find((item) => item.key === fixing?.key) : null;
    form.dataset.ask = consent ? "consent" : fixing ? "correct" : (step ?? "chat");
    consentBox.hidden = !consent;
    problemLine.textContent = "";
    suggestion.hidden = true;
    swap(step || fixing ? single : message);
    input.removeAttribute("aria-invalid");
    input.hidden = send.hidden = label.hidden = consent;
    label.classList.toggle("mzb-sr", !step && !fixing);
    label.textContent = step ? STEPS[step].label : fixing ? (fact?.label ?? "") : "Tu mensaje";
    stepCount.hidden = !step;
    stepCount.textContent = step && asking ? `${asking.at + 1} de ${asking.steps.length}` : "";
    if (step && asking) {
      single.type = "text";
      single.name = step;
      single.setAttribute("autocomplete", STEPS[step].autocomplete);
      single.setAttribute("autocapitalize", step === "contact" ? "off" : "words");
      single.spellcheck = false;
      single.enterKeyHint = asking.at === asking.steps.length - 1 ? "send" : "next";
      single.value = asking.values[step] ?? "";
    }
    if (fixing) {
      single.type = "text";
      single.name = fixing.key;
      single.setAttribute("autocomplete", "off");
      single.setAttribute("autocapitalize", "sentences");
      single.enterKeyHint = "send";
      single.value = fact?.value ?? "";
    }
    paintUnder();
    bottom();
  };

  const stopAsking = () => {
    if (!asking) return;
    const { draft } = asking;
    asking = null;
    log.querySelector("[data-asking]")?.remove();
    paint();
    if (draft && !message.value) message.value = draft;
  };

  const stopFixing = () => {
    if (!fixing) return;
    const { draft } = fixing;
    fixing = null;
    paint();
    if (draft && !message.value) message.value = draft;
  };

  const startFix = (key: string) => {
    if (asking || busy) return;
    if (!session.token || adopted) {
      const prompt = chat.facts?.find((item) => item.key === key);
      if (!prompt) return;
      if (chat.keepsFacts) awaiting = key;
      factsOpen = false;
      paintKnowledge();
      if (key === "sells" && finder) {
        openFinder();
        return;
      }
      local(prompt.ask);
      if (!pending) offer(offers().filter((item) => item.action !== "reply"));
      input.focus({ preventScroll: true });
      return;
    }
    factsOpen = false;
    paintKnowledge();
    stopFixing();
    if (key === "sells" && finder) {
      openFinder();
      return;
    }
    finder?.close();
    fixing = { key, draft: message.value };
    message.value = "";
    paint();
    input.focus({ preventScroll: true });
  };

  const answerFix = async () => {
    if (!fixing || busy) return;
    const value = single.value.trim().slice(0, 200);
    if (!value) {
      problemLine.textContent = "Escribe el dato o toca «Dejar así».";
      single.setAttribute("aria-invalid", "true");
      single.focus();
      return;
    }
    const key = fixing.key;
    if (chat.keepsFacts) {
      const label = chat.facts?.find((item) => item.key === key)?.label ?? key;
      learn(key, value);
      stopFixing();
      await deliver(`${label}: ${value}`);
      return;
    }
    const mine = generation;
    lock(true);
    try {
      const extra = carry();
      const at = revision;
      const reply = await session.correct({ key, value }, extra);
      if (mine !== generation) return;
      lock(false);
      stopFixing();
      acknowledge(extra.selection, at, reply);
      stalled = reply.not_understood ? stalled + 1 : 0;
      render(reply.messages, true, apply(reply, true));
      suggest();
    } catch (cause) {
      if (mine !== generation) return;
      lock(false);
      problemLine.textContent = failed(cause);
    }
  };

  const startAsk = (mode: "first" | "later") => {
    stopFixing();
    view("talk");
    clearOffers();
    finder?.close();
    if (!asking) {
      asking = { mode, steps: mode === "first" ? ["name", "contact"] : ["name", "contact", "company"], at: 0, values: {}, consent: false, draft: message.value, proposed: "" };
      message.value = "";
      if (mode === "first") local("Con gusto. ¿Con quién hablo?").setAttribute("data-asking", "");
      paint();
    }
    if (!element.hidden) (asking.consent ? consentBox : input).focus({ preventScroll: true });
  };

  const proposeEmail = () => {
    if (!asking || form.dataset.ask !== "contact") return;
    const proposed = suggestEmail(single.value) ?? "";
    asking.proposed = proposed;
    suggestion.hidden = !proposed;
    suggestion.textContent = proposed ? `¿Quisiste decir ${proposed.slice(proposed.indexOf("@") + 1)}?` : "";
  };

  const answerStep = () => {
    if (!asking || asking.consent || busy) return;
    const step = asking.steps[asking.at];
    const value = single.value.trim();
    const problem = step === "name" && !value ? "Escribe tu nombre." : step === "contact" ? contactProblem(value) : null;
    problemLine.textContent = problem ?? "";
    if (problem) {
      single.setAttribute("aria-invalid", "true");
      single.focus();
      return;
    }
    if (step === "contact") {
      const proposed = suggestEmail(value) ?? "";
      if (proposed && asking.proposed !== proposed) {
        proposeEmail();
        return;
      }
    }
    asking.values[step] = value;
    if (asking.at < asking.steps.length - 1) asking.at += 1;
    else asking.consent = true;
    paint();
    (asking.consent ? consentBox : input).focus({ preventScroll: true });
  };

  const decline = () => {
    if (!asking) return;
    const { mode } = asking;
    stopAsking();
    if (mode === "later") {
      input.focus();
      return;
    }
    restore(pending);
    pending = "";
    picked = null;
    stored.set("");
    log.querySelector("[data-held]")?.remove();
    notice(DECLINED, [["Volver a buscar", () => element.dispatchEvent(new CustomEvent("mzb:search", { bubbles: true, detail: input.value }))]]);
    offer(offers().filter((item) => item.action === "build"));
    input.focus();
  };

  const authorize = () => {
    if (!asking) return;
    const { mode, values } = asking;
    const identity: Identity = { name: values.name ?? "", ...splitContact(values.contact ?? ""), ...(values.company ? { company: values.company } : {}) };
    stopAsking();
    input.focus({ preventScroll: true });
    void identify(mode, identity);
  };

  const openFinder = () => {
    if (!finder || asking) return;
    stopFixing();
    view("talk");
    element.setAttribute("data-finding", "");
    log.hidden = true;
    message.placeholder = "O escríbelo aquí";
    finder.show();
  };

  const finder = chat.directory
    ? createFinder(doc, {
        load: () => (chat.directory as NonNullable<ComposerChat["directory"]>)(),
        query: () => message.value,
        clearQuery: () => {
          message.value = "";
        },
        pick: (type) => {
          finder?.close();
          message.value = "";
          picked = { key: type.key, name: type.name };
          void submit(type.name);
          input.focus({ preventScroll: true });
        },
        other: () => {
          finder?.close();
          clearOffers();
          local("Cuéntame en una frase qué vendes y a quién.");
          input.focus({ preventScroll: true });
        },
        closed: () => {
          element.removeAttribute("data-finding");
          log.hidden = false;
          message.placeholder = "Escribe tu mensaje";
          bottom();
        },
        dismiss: () => {
          finder?.close();
          input.focus({ preventScroll: true });
        },
      })
    : null;
  if (finder) log.after(finder.element);

  const greet = () => {
    bubble({ id: 0, mine: false, system: false, author: "ai", body: chat.greeting, created_at: null });
  };

  const listen = () => {
    if (element.hidden || busy || doc.hidden) session.stop();
    else session.listen((messages, next) => {
        const arrived = apply(next, true);
        render(messages, true, arrived);
        if (messages.length || arrived) {
          clearOffers();
          suggest();
        }
      });
  };

  const notice = (text: string, actions: [string, () => void][] = [], contact = true) => {
    const node = add("div", "mzb-msg mzb-system");
    node.append(doc.createTextNode(text));
    const row = doc.createElement("span");
    row.className = "mzb-talk-actions";
    for (const [label, run] of actions) {
      const button = doc.createElement("button");
      button.type = "button";
      button.textContent = label;
      button.addEventListener("click", () => {
        node.remove();
        run();
      });
      row.append(button);
    }
    if (contact) {
      const link = doc.createElement("a");
      link.href = config.links.contact;
      link.textContent = "Hablar con una persona";
      link.setAttribute("data-mzb-link", "");
      row.append(link);
    }
    node.append(row);
    bottom();
    return node;
  };

  const lock = (value: boolean) => {
    busy = value;
    send.disabled = value;
  };

  const restore = (text: string) => {
    if (!input.value) input.value = text;
  };

  const askConsent = () => {
    check.hidden = false;
    check.innerHTML = `<p>¿Autorizas el uso de tus datos? <a href="${esc(config.privacyHref)}" target="_blank" rel="noopener">Ver política</a></p>
      <div class="mzb-talk-actions"><button type="button" data-consent="yes">Sí, autorizo</button><button type="button" data-consent="no">No</button></div>`;
    check.querySelectorAll<HTMLButtonElement>("[data-consent]").forEach((button) =>
      button.addEventListener("click", () => {
        const granted = button.dataset.consent === "yes";
        check.hidden = true;
        check.replaceChildren();
        input.focus();
        void deliver(granted ? "sí" : "no", undefined, { consent_granted: granted, consent_policy_version: chat.policyVersion });
      }),
    );
  };

  const evidence = async (identity: Identity) => {
    const url = policy();
    return {
      name: identity.name,
      ...(identity.email ? { email: identity.email } : {}),
      ...(identity.phone ? { phone: identity.phone } : {}),
      consent_granted: true,
      consent_policy_version: chat.policyVersion,
      consent_policy_url: url,
      consent_text_hash: await fingerprint(`${CONSENT} ${url}`),
    };
  };

  const failed = (cause: unknown) => ((cause as { readable?: boolean }).readable ? (cause as Error).message : UNSENT);

  const sendFirst = async (identity: Identity) => {
    const text = pending;
    const mine = generation;
    known = identity;
    pending = "";
    log.querySelector("[data-held]")?.remove();
    const sent = await deliver(text, identity);
    if (sent) {
      if (mine === generation) chat.identified?.(identity);
      known = null;
      stored.set("");
      paintUnder();
      return;
    }
    pending = pending ? `${text}\n${pending}`.slice(0, CHAT_LIMIT) : text;
    hold(pending);
  };

  const identify = async (mode: "first" | "later", identity: Identity) => {
    if (busy) return;
    if (mode === "first" && !session.token) {
      await sendFirst(identity);
      return;
    }
    const mine = generation;
    const { company, ...person } = identity;
    lock(true);
    try {
      const reply = await session.contact({ ...(await evidence(person)), ...(company ? { company } : {}), website: trap.value });
      if (mine !== generation) return;
      lock(false);
      unidentified(null);
      chat.identified?.(identity);
      paintUnder();
      render(reply.messages, false);
      if (mode === "first" && pending) {
        const text = pending;
        pending = "";
        stored.set("");
        log.querySelector("[data-held]")?.remove();
        await deliver(text);
      }
    } catch (cause) {
      if (mine !== generation) return;
      lock(false);
      notice(failed(cause), [["Reintentar", () => void identify(mode, identity)]]);
    }
  };

  const hold = (text: string) => {
    log.querySelector("[data-held]")?.remove();
    const node = add("div", "mzb-msg mzb-mine");
    node.setAttribute("data-held", "");
    const label = doc.createElement("small");
    label.textContent = "Sin enviar";
    node.append(label, doc.createTextNode(text));
  };

  const deliver = async (text: string, identity?: Identity, extra: Record<string, unknown> = {}): Promise<boolean> => {
    const mine = generation;
    const fresh = !session.token;
    lock(true);
    session.stop();
    check.hidden = true;
    const optimistic = add("div", "mzb-msg mzb-mine", text);
    optimistic.setAttribute("data-sending", "");
    let done = () => {};
    try {
      const body: Record<string, unknown> = { ...extra, ...(identity ? await evidence(identity) : {}) };
      if (chat.typeField && picked) body[chat.typeField] = picked.key;
      if (fresh) {
        body.website = trap.value;
        if (chat.turnstileKey) body.challenge = (await solveChallenge(chat.turnstileKey, check)) ?? undefined;
      }
      if (!person) {
        const stop = hooks.think();
        state.textContent = "Pensando";
        const dots = add("div", "mzb-msg mzb-dots");
        dots.setAttribute("data-thinking", "");
        dots.setAttribute("aria-hidden", "true");
        dots.append(doc.createElement("i"), doc.createElement("i"), doc.createElement("i"));
        done = () => {
          stop();
          dots.remove();
        };
      }
      const chosen = carry();
      const at = revision;
      const reply: ChatReply = await session.send(text, { ...body, ...chosen });
      const wait = Math.min(reply.typing_ms ?? 0, 2500);
      if (wait > 0) await new Promise((resolve) => win.setTimeout(resolve, wait));
      if (mine !== generation) return true;
      done();
      optimistic.remove();
      picked = null;
      rest();
      acknowledge(chosen.selection, at, reply);
      render(reply.messages, true, apply(reply, true));
      stalled = reply.not_understood ? stalled + 1 : 0;
      if (services && proposing && text.includes(proposing)) {
        proposed = proposing;
        proposing = "";
        bubble({ id: 0, mine: false, system: true, body: services.proposal.sent, created_at: null });
        noted = true;
      }
      if (unanswered(reply.messages) && !noted) {
        noted = true;
        bubble({ id: 0, mine: false, system: true, body: WAITING_NOTE, created_at: null });
      }
      if (reply.ask_contact) startAsk("later");
      if (reply.intake?.ask === "consent") askConsent();
      return true;
    } catch (cause) {
      done();
      if (mine !== generation) return false;
      optimistic.remove();
      rest();
      if (statusOf(cause) === 404) dropSession();
      if (!identity) restore(text);
      notice(failed(cause), identity ? [["Reintentar", () => void (known && pending && sendFirst(known))]] : []);
      return false;
    } finally {
      if (mine === generation) {
        lock(false);
        if (session.token && check.hidden && !pending) suggest();
        listen();
      }
    }
  };

  const resume = async (): Promise<void> => {
    const mine = generation;
    const legacy = session.token ? null : (chat.adopt?.() ?? null);
    const token = session.token ?? legacy;
    if (!token) return;
    session.rewind();
    adopted = readStored(marker) === token;
    try {
      const reply = await session.history(token);
      if (mine !== generation) return;
      if (legacy) {
        session.keep(legacy);
        unidentified(legacy);
      }
      apply(reply, false);
      render(reply.messages, false);
    } catch (cause) {
      if (mine !== generation) return;
      if (statusOf(cause) === 404) {
        if (!legacy) dropSession();
        return;
      }
      if (legacy) return;
      loading = null;
      notice(UNREAD, [["Reintentar", () => void open()]]);
    }
  };

  const load = (): Promise<void> => {
    if (!loading) {
      log.replaceChildren();
      noted = false;
      person = "";
      greet();
      loading = resume().then(() => {
        if (!session.token) {
          speak();
          rest();
        }
        const draft = stored.get();
        if (draft && (!session.token || adopted) && !pending) {
          pending = draft;
          hold(draft);
          startAsk("first");
        } else if (!session.token && !pending) offer(offers());
        else suggest();
        paintUnder();
      });
    }
    return loading;
  };

  const submit = async (raw: string): Promise<void> => {
    const text = raw.trim().slice(0, CHAT_LIMIT);
    if (!text) return;
    const learning = awaiting && !asking ? awaiting : "";
    if (learning) learn(learning, text.slice(0, 200));
    awaiting = "";
    stopFixing();
    await load();
    const orientation = !learning && !asking && !pending && !session.token ? chat.guide?.(text) : null;
    if (orientation && !guided.has(orientation)) {
      guided.add(orientation);
      if (message.value.trim() === text) message.value = "";
      clearOffers();
      local(text, true);
      local(orientation);
      offer(offers());
      return;
    }
    if (element.hidden && !pending) return;
    finder?.close();
    if (element.hasAttribute("data-plan-open")) {
      element.removeAttribute("data-plan-open");
      paintPlan();
    }
    clearOffers();
    if (picked && picked.name !== text) picked = null;
    if (busy) {
      restore(text);
      return;
    }
    if (!session.token || adopted) {
      pending = pending && pending !== text ? `${pending}\n${text}`.slice(0, CHAT_LIMIT) : text;
      stored.set(pending);
      if (message.value.trim() === text) message.value = "";
      hold(pending);
      if (known && !session.token) {
        await sendFirst(known);
        return;
      }
      if (!asking && !picked && !session.token && chat.directory) {
        const mine = generation;
        const kinds = await similar(pending);
        if (mine !== generation || asking || picked || session.token || log.querySelector("[data-held]")?.lastChild?.textContent !== pending) return;
        if (kinds.length > 1) {
          chooseKind(kinds);
          return;
        }
      }
      startAsk("first");
      return;
    }
    if (message.value.trim() === text) message.value = "";
    await deliver(text);
  };

  const open = async (): Promise<void> => {
    await load();
    listen();
  };

  const reset = () => {
    generation += 1;
    session.stop();
    dropSession();
    session.rewind();
    stored.set("");
    pending = "";
    known = null;
    picked = null;
    stopAsking();
    stopFixing();
    finder?.close();
    unidentified(null);
    facts.set("");
    awaiting = proposing = proposed = "";
    guided.clear();
    group = 0;
    progress = blank();
    guessed = !!progress && !chat.keepsFacts;
    proposal = null;
    selection = null;
    unsent = false;
    revision += 1;
    painted = "";
    draft = emptyDraft();
    stalled = 0;
    prompted = [];
    built = null;
    manual = false;
    factsOpen = false;
    engine = null;
    const emptied = buildHost.cloneNode(false) as HTMLElement;
    buildHost.replaceWith(emptied);
    buildHost = emptied;
    count.hidden = true;
    paintKnowledge();
    view("talk");
    loading = null;
    chat.forgotten?.();
    lock(false);
    message.value = "";
    check.hidden = true;
    check.replaceChildren();
    paintUnder();
    void load();
  };

  const hideMenu = () => {
    erase.hidden = true;
    if (typeof menu.hidePopover === "function" && menu.matches(":popover-open")) menu.hidePopover();
  };

  const act = () => {
    if (asking) answerStep();
    else if (fixing) void answerFix();
    else if (!busy) void submit(message.value);
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    act();
  });
  form.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing || !(event.target === message || event.target === single)) return;
    event.preventDefault();
    act();
  });
  form.addEventListener("input", () => {
    if (asking || fixing) {
      problemLine.textContent = "";
      suggestion.hidden = true;
      single.removeAttribute("aria-invalid");
    } else finder?.filter();
  });
  form.addEventListener("change", proposeEmail);
  suggestion.addEventListener("click", () => {
    if (!asking) return;
    single.value = asking.proposed;
    suggestion.hidden = true;
    single.focus();
  });
  consentBox.querySelectorAll<HTMLButtonElement>("[data-ask-consent]").forEach((button) =>
    button.addEventListener("click", () => (button.dataset.askConsent === "yes" ? authorize() : decline())),
  );
  later.addEventListener("click", () => (fixing ? stopFixing() : decline()));
  element.addEventListener(
    "click",
    (event) => {
      if ((event.target as Element).closest(".mzb-build-host :is([data-mzb-pick], [data-mzb-term], [data-mzb-toggle], [data-mzb-step], [data-mzb-variant])")) manual = true;
    },
    true,
  );
  element.addEventListener("click", (event) => {
    const target = event.target as Element;
    const next = target.closest<HTMLElement>("[data-view-tab]")?.dataset.viewTab;
    if (next) view(next as "talk" | "build");
    const { stage, module: ticked, about: asked } = target.closest<HTMLElement>("[data-stage], [data-module], [data-about]")?.dataset ?? {};
    if (stage !== undefined) goStage(Number(stage), true);
    if (asked) showAbout(asked);
    if (target.closest("[data-about-close]")) about.hidePopover();
    const chosen = target.closest<HTMLElement>("[data-build-plan], [data-build-space], [data-build-more], [data-plan-term]")?.dataset;
    if (catalog && (ticked || chosen)) {
      const space = chosen?.buildSpace ?? chosen?.buildMore;
      let changed = true;
      if (ticked) changed = toggleModule(catalog, draft, proposal, ticked, confirmed());
      if (chosen?.buildPlan) choosePlan(catalog, draft, chosen.buildPlan);
      if (space) changed = chooseSpace(catalog, draft, proposal, Number(space), confirmed());
      if (chosen?.planTerm) Object.assign(draft, { term: chosen.planTerm, notice: "", raise: null, undo: null });
      rebuilt(changed);
      if (draft.raise) panel.querySelector<HTMLElement>("[data-raise]")?.focus();
    }
    const answer = target.closest<HTMLElement>("[data-raise-to]")?.dataset.raiseTo;
    if (answer) answerRaise(answer === "up");
    if (target.closest("[data-undo]")) {
      const { spot } = draft;
      if (undoChange(draft)) {
        rebuilt(true);
        live.textContent = "Listo, quedó como estaba.";
      }
      focusBuilt(spot ? `module-${spot}` : null);
    }
    if (target.closest("[data-propose]")) propose();
    if (target.closest("[data-fold]")) view(element.dataset.view === "build" ? "talk" : "build");
    if (target.closest("[data-plan-toggle]")) {
      element.toggleAttribute("data-plan-open");
      paintPlan();
      planBar.querySelector<HTMLElement>("[data-plan-toggle]")?.focus({ preventScroll: true });
    }
    if (target.closest("[data-know]")) {
      factsOpen = !factsOpen;
      paintKnowledge();
      bottom();
      knowledge.querySelector<HTMLElement>("[data-know]")?.focus({ preventScroll: true });
    }
    const fact = target.closest<HTMLElement>("[data-fact]")?.dataset.fact;
    if (fact) startFix(fact);
  });
  element.addEventListener("click", (event) => {
    const action = (event.target as Element).closest<HTMLElement>("[data-mzb-talk]")?.dataset.mzbTalk;
    if (action === "reset") erase.hidden = false;
    if (action === "erase") {
      hideMenu();
      reset();
      input.focus();
    }
  });
  planCard.addEventListener("keydown", choiceKeyDown);
  panel.addEventListener("keydown", choiceKeyDown);
  panel.addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || !draft.raise) return;
    event.preventDefault();
    answerRaise(false);
  });
  stageTabs.addEventListener("keydown", (event) => {
    const last = services ? services.groups.length - 1 : stagesOf(catalog).length;
    const at = services ? group : draft.stage;
    const next = { ArrowRight: at + 1, ArrowDown: at + 1, ArrowLeft: at - 1, ArrowUp: at - 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    goStage((next + last + 1) % (last + 1), true);
  });
  menu.addEventListener("toggle", () => {
    if (!menu.matches(":popover-open")) erase.hidden = true;
  });
  doc.addEventListener("visibilitychange", listen);
  paint();
  paintKnowledge();
  paintPlan();
  loadStages();

  return {
    element,
    show(text, quiet) {
      element.hidden = false;
      if (text) {
        void submit(text).then(listen);
      } else {
        void open();
      }
      if (!quiet && !asking) input.focus({ preventScroll: true });
      bottom();
    },
    build(preset) {
      if (preset) manual = true;
      toLevels = !!preset?.plan;
      waiting = services ? undefined : preset;
      openLevels();
      view("build");
      void loadEngine().then((ready) => ready.show("builder", preset));
      (stageTabs.querySelector<HTMLElement>('[aria-selected="true"]') ?? stageTabs).focus({ preventScroll: true });
    },
    welcome(steps) {
      view("talk");
      const node = add("div", "mzb-castor");
      const figure = doc.createElement("span");
      figure.innerHTML = mascotSvg(CASTOR);
      const sheet = artSvg(doc, pixelArt("sheet"));
      sheet.style.setProperty("--px", "4px");
      figure.prepend(sheet);
      node.append(figure);
      bubble({ id: 0, mine: false, system: false, author: "ai", body: steps.map((step) => `- ${step}`).join("\n"), created_at: null });
      bottom();
    },
    escape() {
      const typing = form.contains(doc.activeElement);
      if (fixing) {
        stopFixing();
        return true;
      }
      if (element.hasAttribute("data-plan-open")) {
        element.removeAttribute("data-plan-open");
        paintPlan();
        if (!typing) planBar.querySelector<HTMLElement>("[data-plan-toggle]")?.focus({ preventScroll: true });
        return true;
      }
      if (element.dataset.view === "build") {
        view("talk");
        if (!typing) (fold.getClientRects().length ? fold : find<HTMLButtonElement>('.mzb-views [data-view-tab="build"]')).focus({ preventScroll: true });
        return true;
      }
      if (!finder?.open) return false;
      finder.close();
      input.focus({ preventScroll: true });
      return true;
    },
    hide() {
      hideMenu();
      element.hidden = true;
      session.stop();
    },
    destroy() {
      generation += 1;
      win.clearTimeout(speaking);
      session.stop();
      doc.removeEventListener("visibilitychange", listen);
      element.remove();
    },
  };
}
