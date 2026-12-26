import { COLIBRI, mascotSvg } from "./mascot";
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
} from "./conversation";
import { esc } from "./escape";
import { icon } from "./icons";
import type { ComposerChat, ComposerConfig } from "./types";

export const TALK_DRAFT = "merez.chat.draft";

const SPEAKING_MS = 1600;
const CONSENT = "Autorizo el tratamiento de mis datos para que me contacten, según la política de datos.";
const DECLINED = "Listo, no guardo tus datos. Sin ellos no puedo usar la IA, pero puedes buscar, ver precios y armar tu solución.";
const UNSENT = "No pudimos enviar tu mensaje. Intenta de nuevo en un momento.";
const UNREAD = "No pudimos traer la conversación. Revisa tu conexión.";

type Identity = { name: string; email?: string; phone?: string; hash?: string };

export type TalkHooks = {
  think(): () => void;
  speak(active: boolean): void;
};

export type Talk = {
  element: HTMLElement;
  show(text?: string, quiet?: boolean): void;
  hide(): void;
  destroy(): void;
};

const stored = {
  get(): string {
    try {
      return sessionStorage.getItem(TALK_DRAFT) ?? "";
    } catch {
      return "";
    }
  },
  set(value: string): void {
    try {
      if (value) sessionStorage.setItem(TALK_DRAFT, value);
      else sessionStorage.removeItem(TALK_DRAFT);
    } catch {
      return;
    }
  },
};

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
  const policy = () => new URL(config.privacyHref, win.location.origin).href;
  const policyLink = `<a href="${esc(config.privacyHref)}" target="_blank" rel="noopener">política de datos</a>`;
  const avatar = `<span class="mzb-avatar">${mascotSvg(COLIBRI, { wear: config.mascotWear })}</span>`;

  const element = doc.createElement("section");
  element.className = "mzb-talk";
  element.hidden = true;
  element.setAttribute("aria-label", `Conversación con ${agent}`);
  element.innerHTML = `<div class="mzb-talk-top">
  <button type="button" class="mzb-talk-icon" data-mzb-talk="back" aria-label="Volver a la página">${icon("back")}</button>
  ${avatar}
  <p class="mzb-talk-who"><b>${esc(agent)}</b><span role="status" data-talk-state>En línea</span></p>
  <button type="button" class="mzb-talk-icon" popovertarget="mzb-talk-menu" aria-label="Más opciones">⋯</button>
</div>
<div class="mzb-talk-log" role="log" aria-label="Mensajes" tabindex="0"></div>
<div class="mzb-talk-check" hidden></div>
<form class="mzb-talk-form" novalidate>
  <label class="mzb-sr" for="mzb-talk-input">Tu mensaje</label>
  <textarea id="mzb-talk-input" rows="1" maxlength="${CHAT_LIMIT}" placeholder="Escribe tu mensaje" enterkeyhint="send"></textarea>
  <input class="mzb-talk-trap" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">
  <button type="submit" class="mzb-talk-send" aria-label="Enviar">${icon("up")}</button>
</form>
<p class="mzb-talk-legal">Respuestas con IA. Al escribir aceptas la ${policyLink}.</p>
<div id="mzb-talk-menu" class="mzb-pop" popover>
  <h2>Más opciones</h2>
  <a class="mzb-option" href="${esc(config.links.contact)}" data-mzb-link>Hablar con una persona</a>
  ${chat.clientHref ? `<a class="mzb-option" href="${esc(chat.clientHref)}" data-mzb-link>Soy cliente</a>` : ""}
  <button type="button" class="mzb-option" data-mzb-talk="reset">Empezar de nuevo</button>
  <button type="button" class="mzb-option" data-mzb-talk="erase" hidden>Sí, borrar de este equipo</button>
</div>`;
  root.appendChild(element);

  const find = <T extends Element>(selector: string) => element.querySelector(selector) as unknown as T;
  const log = find<HTMLElement>(".mzb-talk-log");
  const check = find<HTMLElement>(".mzb-talk-check");
  const form = find<HTMLFormElement>(".mzb-talk-form");
  const input = find<HTMLTextAreaElement>("textarea");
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

  const rest = () => {
    state.textContent = person ? `Te atiende ${person}` : "En línea";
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

  const write = (node: HTMLElement, body: string) => {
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
      who.textContent = label;
      node.append(who);
    }
    write(node, message.body);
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

  const render = (messages: ChatMessage[], live = true) => {
    let answered = false;
    for (const message of messages) {
      if (!session.accept(message)) continue;
      bubble(message);
      if (message.mine || message.system) continue;
      noted = false;
      answered = true;
      person = message.author === "human" ? authorLabel(message) : "";
    }
    if (answered && live) speak();
    else if (answered) rest();
  };

  const greet = () => {
    bubble({ id: 0, mine: false, system: false, author: "ai", body: chat.greeting, created_at: null });
  };

  const listen = () => {
    if (element.hidden || busy || doc.hidden) session.stop();
    else session.listen((messages) => render(messages));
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

  const card = (mode: "first" | "later") => {
    const existing = log.querySelector<HTMLFormElement>(".mzb-card-form");
    if (existing) {
      existing.querySelector<HTMLInputElement>("input")?.focus();
      return;
    }
    const node = add("form", "mzb-card-form");
    node.noValidate = true;
    node.innerHTML = `<p><b>${mode === "first" ? "Antes de seguir, tus datos" : "Déjanos tus datos"}</b></p>
      <label>Tu nombre<input name="name" autocomplete="name" maxlength="150"></label>
      <label>WhatsApp o correo<input name="contact" autocomplete="on" maxlength="150" autocapitalize="off" spellcheck="false"></label>
      <button type="button" class="mzb-suggest" hidden></button>
      ${mode === "later" ? '<label>Tu negocio (opcional)<input name="company" autocomplete="organization" maxlength="150"></label>' : ""}
      <label class="mzb-consent"><input type="checkbox" name="consent"><span>Autorizo el tratamiento de mis datos para que me contacten, según la ${policyLink}.</span></label>
      <p class="mzb-talk-error" role="alert"></p>
      <div class="mzb-talk-actions"><button type="submit">${mode === "first" ? "Enviar" : "Enviar mis datos"}</button><button type="button" data-later>Ahora no</button></div>`;
    const field = (name: string) => node.querySelector<HTMLInputElement>(`input[name="${name}"]`);
    const error = node.querySelector(".mzb-talk-error") as HTMLElement;
    const suggestion = node.querySelector(".mzb-suggest") as HTMLButtonElement;
    const contact = field("contact") as HTMLInputElement;
    let proposed = "";

    contact.addEventListener("change", () => {
      proposed = suggestEmail(contact.value) ?? "";
      suggestion.hidden = !proposed;
      suggestion.textContent = proposed ? `¿Quisiste decir ${proposed.slice(proposed.indexOf("@") + 1)}?` : "";
    });
    suggestion.addEventListener("click", () => {
      contact.value = proposed;
      suggestion.hidden = true;
      contact.focus();
    });
    node.querySelector("[data-later]")!.addEventListener("click", () => {
      node.remove();
      if (mode === "later") {
        input.focus();
        return;
      }
      restore(pending);
      pending = "";
      stored.set("");
      log.querySelector("[data-held]")?.remove();
      notice(DECLINED, [["Volver a buscar", () => element.dispatchEvent(new CustomEvent("mzb:search", { bubbles: true, detail: input.value }))]]);
      input.focus();
    });
    node.addEventListener("submit", (event) => {
      event.preventDefault();
      const name = field("name")!.value.trim();
      const invalid = !name ? "Escribe tu nombre." : contactProblem(contact.value);
      const problem = invalid ?? (field("consent")!.checked ? null : "Marca la autorización para continuar.");
      error.textContent = problem ?? "";
      for (const control of Array.from(node.querySelectorAll("[aria-invalid]"))) control.removeAttribute("aria-invalid");
      if (problem) {
        const wrong = field(!name ? "name" : invalid ? "contact" : "consent")!;
        wrong.setAttribute("aria-invalid", "true");
        wrong.focus();
        return;
      }
      void identify(node, mode, { name, ...splitContact(contact.value) }, field("company")?.value.trim());
    });
    log.scrollTop += node.getBoundingClientRect().top - log.getBoundingClientRect().top - 8;
    field("name")!.focus({ preventScroll: true });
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

  const identify = async (node: HTMLFormElement, mode: "first" | "later", identity: Identity, company?: string) => {
    const button = node.querySelector("button[type=submit]") as HTMLButtonElement;
    const error = node.querySelector(".mzb-talk-error") as HTMLElement;
    if (busy) return;
    button.disabled = true;
    if (mode === "first" && !session.token) {
      const text = pending;
      node.hidden = true;
      log.querySelector("[data-held]")?.remove();
      const sent = await deliver(text, identity);
      if (sent) {
        node.remove();
        pending = "";
        stored.set("");
      } else {
        hold(text);
        node.hidden = false;
        button.disabled = false;
        log.appendChild(node);
        bottom();
      }
      return;
    }
    const mine = generation;
    try {
      const reply = await session.contact({ ...(await evidence(identity)), ...(company ? { company } : {}), website: trap.value });
      if (mine !== generation) return;
      node.remove();
      unidentified(null);
      render(reply.messages, false);
      if (mode === "first" && pending) {
        const text = pending;
        pending = "";
        stored.set("");
        log.querySelector("[data-held]")?.remove();
        await deliver(text);
      }
      input.focus();
    } catch (cause) {
      button.disabled = false;
      error.textContent = (cause as { readable?: boolean }).readable ? (cause as Error).message : "No se pudo enviar. Inténtalo de nuevo.";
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
    const done = hooks.think();
    state.textContent = "Pensando";
    try {
      const body: Record<string, unknown> = { ...extra, ...(identity ? await evidence(identity) : {}) };
      if (fresh) {
        body.website = trap.value;
        if (chat.turnstileKey) body.challenge = (await solveChallenge(chat.turnstileKey, check)) ?? undefined;
      }
      const reply: ChatReply = await session.send(text, body);
      const wait = Math.min(reply.typing_ms ?? 0, 2500);
      if (wait > 0) await new Promise((resolve) => win.setTimeout(resolve, wait));
      if (mine !== generation) return true;
      done();
      optimistic.remove();
      rest();
      render(reply.messages);
      if (unanswered(reply.messages) && !noted) {
        noted = true;
        bubble({ id: 0, mine: false, system: true, body: WAITING_NOTE, created_at: null });
      }
      if (reply.ask_contact) card("later");
      if (reply.intake?.ask === "consent") askConsent();
      return true;
    } catch (cause) {
      done();
      if (mine !== generation) return false;
      optimistic.remove();
      rest();
      if (statusOf(cause) === 404) session.keep(null);
      if (!identity) restore(text);
      notice((cause as { readable?: boolean }).readable ? (cause as Error).message : UNSENT);
      return false;
    } finally {
      if (mine === generation) {
        lock(false);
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
        if (reply.messages.length > 0) unidentified(legacy);
      }
      render(reply.messages, false);
    } catch (cause) {
      if (mine !== generation) return;
      if (statusOf(cause) === 404) {
        if (!legacy) session.keep(null);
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
        const draft = stored.get();
        if (draft && (!session.token || adopted) && !pending) {
          pending = draft;
          hold(draft);
          card("first");
        }
      });
    }
    return loading;
  };

  const submit = async (raw: string): Promise<void> => {
    const text = raw.trim().slice(0, CHAT_LIMIT);
    if (!text) return;
    await load();
    if (element.hidden && !pending) return;
    if (busy) {
      restore(text);
      return;
    }
    if (!session.token || adopted) {
      pending = pending && pending !== text ? `${pending}\n${text}`.slice(0, CHAT_LIMIT) : text;
      stored.set(pending);
      if (input.value.trim() === text) input.value = "";
      hold(pending);
      card("first");
      return;
    }
    if (input.value.trim() === text) input.value = "";
    await deliver(text);
  };

  const open = async (): Promise<void> => {
    await load();
    listen();
  };

  const reset = () => {
    generation += 1;
    session.stop();
    session.keep(null);
    session.rewind();
    stored.set("");
    pending = "";
    unidentified(null);
    loading = null;
    chat.forgotten?.();
    lock(false);
    input.value = "";
    check.hidden = true;
    check.replaceChildren();
    void load();
  };

  const hideMenu = () => {
    erase.hidden = true;
    if (typeof menu.hidePopover === "function" && menu.matches(":popover-open")) menu.hidePopover();
  };

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!busy) void submit(input.value);
  });
  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    if (!busy) void submit(input.value);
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
  menu.addEventListener("toggle", () => {
    if (!menu.matches(":popover-open")) erase.hidden = true;
  });
  doc.addEventListener("visibilitychange", listen);

  return {
    element,
    show(text, quiet) {
      element.hidden = false;
      if (text) {
        void submit(text).then(listen);
      } else {
        void open();
      }
      if (!quiet && !log.querySelector(".mzb-card-form")) input.focus({ preventScroll: true });
      bottom();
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
