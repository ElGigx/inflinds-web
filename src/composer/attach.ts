import type { ComposerEngine } from "./engine";
import { createMascotMood } from "./mascot";
import type { Selection } from "./solution";
import type { ComposerConfig, ComposerInvitation } from "./types";

export type ComposerHandle = {
  closeView(restore?: boolean): void;
  refresh(invitation?: ComposerInvitation): void;
  build(preset?: Partial<Selection>): void;
  destroy(): void;
};

export function attachComposer(root: HTMLElement, viewHost: HTMLElement, config: ComposerConfig): ComposerHandle {
  const doc = root.ownerDocument;
  const win = doc.defaultView as Window & typeof globalThis;
  const html = doc.documentElement;
  const find = <T extends Element>(selector: string) => root.querySelector(selector) as unknown as T;
  const input = find<HTMLInputElement>("#mzb-input");
  const note = find<HTMLElement>("[data-mzb-note]");
  const noteText = find<HTMLElement>("[data-mzb-note-text]");
  const line = find<HTMLElement>("[data-mzb-line]");
  const live = find<HTMLElement>("[data-mzb-live]");
  const total = find<HTMLButtonElement>(".mzb-total");
  const invitationPill = root.querySelector<HTMLButtonElement>(".mzb-pill");
  const wideScreen = config.pillOn === "desktop" ? win.matchMedia?.("(min-width: 768px)") : undefined;
  let pill = wideScreen && !wideScreen.matches ? null : invitationPill;
  const slot = find<HTMLElement>("[data-mzb-slot]");
  let wrote = false;
  let fields: IntersectionObserver | null = null;
  const cleanups: (() => void)[] = [];
  let engine: Promise<ComposerEngine> | null = null;
  let mode: "search" | "agent" = "search";
  let viewOpen = false;
  let scrollBefore = 0;
  let focusBefore: HTMLElement | null = null;
  let typing = 0;
  let lastY = win.scrollY;

  const listen = (target: EventTarget, type: string, handler: (event: Event) => void, options?: AddEventListenerOptions) => {
    target.addEventListener(type, handler, options);
    cleanups.push(() => target.removeEventListener(type, handler, options));
  };

  const popoverOpen = () =>
    Array.from(root.querySelectorAll<HTMLElement>("[popover]")).some((pop) => typeof pop.showPopover === "function" && pop.matches(":popover-open"));
  const folded = () => root.hasAttribute("data-compact");
  const heldInside = () => {
    const active = doc.activeElement;
    return !!active && root.contains(active) && !slot.contains(active) && !note.contains(active);
  };

  const unfold = () => {
    if (!pill || !folded()) return;
    wrote = false;
    lastY = win.scrollY;
    root.removeAttribute("data-compact");
    pill.setAttribute("aria-expanded", "true");
    config.track?.("open");
  };

  const fold = () => {
    if (!pill || folded() || viewOpen || input.value || popoverOpen()) return;
    const inside = heldInside();
    root.setAttribute("data-compact", "");
    root.setAttribute("data-moved", "");
    root.removeAttribute("data-open");
    pill.setAttribute("aria-expanded", "false");
    if (inside) pill.focus({ preventScroll: true });
  };

  const watchFields = () => {
    fields?.disconnect();
    fields = null;
    const found = pill && config.ownFieldSelector ? Array.from(doc.querySelectorAll(config.ownFieldSelector)) : [];
    if (!found.length || typeof win.IntersectionObserver !== "function") {
      root.removeAttribute("data-covered");
      return;
    }
    const seen = new Set<Element>();
    fields = new win.IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) seen.add(entry.target);
        else seen.delete(entry.target);
      }
      root.toggleAttribute("data-covered", seen.size > 0);
    });
    for (const element of found) fields.observe(element);
  };

  const jump = (top: number) => win.scrollTo({ top, behavior: "instant" });
  const onViewEntry = () => !!(win.history.state as { mzbView?: boolean } | null)?.mzbView;
  const pushViewEntry = () => {
    if (!onViewEntry()) win.history.pushState({ mzbView: true }, "");
  };
  let popping = false;

  const setView = (open: boolean, restore = true) => {
    if (open === viewOpen) return;
    viewOpen = open;
    root.toggleAttribute("data-viewing", open);
    if (open) {
      scrollBefore = win.scrollY;
      focusBefore = doc.activeElement as HTMLElement | null;
      pushViewEntry();
      if (pill) unfold();
      viewHost.parentElement?.setAttribute("data-mzb-viewing", "");
      jump(0);
    } else {
      viewHost.parentElement?.removeAttribute("data-mzb-viewing");
      viewHost.textContent = "";
      if (restore) {
        jump(scrollBefore);
        if (onViewEntry()) {
          popping = true;
          win.history.back();
        }
      }
    }
  };

  const closeView = (restore = true) => {
    win.clearTimeout(typing);
    if (!viewOpen) return;
    const hadFocus = viewHost.contains(doc.activeElement);
    setView(false, restore);
    input.value = "";
    root.removeAttribute("data-typed");
    const inside = !!pill && heldInside();
    if (restore) fold();
    if (!(hadFocus || inside || doc.activeElement === doc.body) || !restore) return;
    const usable = focusBefore && focusBefore !== input && focusBefore !== doc.body && !(pill && root.contains(focusBefore));
    const back = usable ? focusBefore : (pill ?? viewHost.closest("main"));
    back?.focus({ preventScroll: true });
  };

  const mood = createMascotMood(root);
  let handover: (() => void) | null = null;
  const requestQuote: ComposerConfig["requestQuote"] = async (request) => {
    const done = mood.think();
    try {
      const sent = await config.requestQuote(request);
      if (sent) mood.joy();
      return sent;
    } finally {
      done();
    }
  };

  const toAgent = (text: string) => {
    handover?.();
    handover = mood.think();
    config.navigate(config.links.agent(text), viewOpen);
  };

  const load = () => {
    if (!engine) {
      engine = import("./engine").then((module) =>
        module.createEngine({
          config: { ...config, requestQuote },
          viewHost,
          open: () => setView(true),
          close: closeView,
          announce: (text) => {
            live.textContent = text;
          },
          showTotal: (text) => {
            total.hidden = !text;
            total.textContent = text;
            total.setAttribute("aria-label", `Tu solución: ${text}. Abrir el constructor`);
            root.toggleAttribute("data-solution", !!text);
          },
          askAgent: toAgent,
        }),
      );
      engine.catch(() => {
        engine = null;
      });
    }
    return engine;
  };

  const run = (task: (ready: ComposerEngine) => void) => {
    load().then(task, () => {
      root.setAttribute("data-open", "");
      line.textContent = "No pudimos cargar. Revisa tu conexión e inténtalo de nuevo";
    });
  };

  const hidePopovers = () => {
    for (const pop of Array.from(root.querySelectorAll<HTMLElement>("[popover]"))) {
      if (typeof pop.hidePopover === "function" && pop.matches(":popover-open")) pop.hidePopover();
    }
  };

  const setMode = (next: "search" | "agent") => {
    mode = next;
    root.dataset.mode = next;
    line.textContent = next === "agent" ? config.agentLine ?? `${config.agentName} · al enviar pasas al asesor con IA` : "Buscar · al instante";
    input.enterKeyHint = next === "agent" ? "send" : "search";
    for (const option of Array.from(root.querySelectorAll("[data-mzb-mode]"))) {
      option.setAttribute("aria-pressed", String(option.getAttribute("data-mzb-mode") === next));
    }
  };

  const search = () => {
    if (mode !== "search") return;
    const query = input.value.trim();
    if (query.length >= 2) run((ready) => ready.search(input.value.trim()));
    else if (viewOpen && !query) setView(false);
  };

  listen(input, "focus", () => {
    unfold();
    root.setAttribute("data-open", "");
    root.removeAttribute("data-away");
    root.removeAttribute("data-compact");
    void load().then(
      (ready) => ready.warm(),
      () => undefined,
    );
  });

  listen(root, "focusout", (event) => {
    const next = (event as FocusEvent).relatedTarget as Node | null;
    if (!next || !root.contains(next)) root.removeAttribute("data-open");
  });

  listen(root, "pointerdown", (event) => {
    if ((event.target as Element).closest("[data-mzb-suggestion], .mzb-send")) event.preventDefault();
  });

  listen(input, "input", () => {
    if (pill && !wrote && input.value) {
      wrote = true;
      config.track?.("write");
    }
    root.toggleAttribute("data-typed", !!input.value);
    win.clearTimeout(typing);
    typing = win.setTimeout(search, 160);
  });

  listen(find<HTMLFormElement>("[data-mzb-form]"), "submit", (event) => {
    event.preventDefault();
    win.clearTimeout(typing);
    const query = input.value.trim();
    if (!query) return;
    if (mode === "agent") {
      toAgent(query);
      return;
    }
    run((ready) => ready.search(query, true));
    input.blur();
    root.removeAttribute("data-open");
  });

  listen(root, "click", (event) => {
    const element = event.target as Element;
    if (element.closest("[data-mzb-open]")) {
      unfold();
      input.focus({ preventScroll: true });
      return;
    }
    const target = element.closest<HTMLElement>(
      "[data-mzb-consent], [data-mzb-view], [data-mzb-mode], [data-mzb-agent], [data-mzb-suggestion], [data-mzb-link]",
    );
    if (!target) {
      if (root.hasAttribute("data-compact") && element.closest(".mzb-field")) {
        root.removeAttribute("data-compact");
        input.focus();
      }
      return;
    }
    const { mzbConsent, mzbView, mzbMode } = target.dataset;
    if (mzbConsent) {
      config.consent.set(mzbConsent as "accepted" | "rejected");
    } else if (mzbView) {
      hidePopovers();
      root.removeAttribute("data-open");
      input.blur();
      input.value = "";
      root.removeAttribute("data-typed");
      win.clearTimeout(typing);
      run((ready) => ready.show(mzbView as "prices" | "builder"));
    } else if (mzbMode) {
      hidePopovers();
      setMode(mzbMode as "search" | "agent");
      input.focus();
    } else if (target.hasAttribute("data-mzb-agent")) {
      toAgent("");
    } else if (target.hasAttribute("data-mzb-suggestion")) {
      input.value = target.textContent ?? "";
      root.setAttribute("data-typed", "");
      setMode("search");
      run((ready) => ready.search(input.value, true));
      input.blur();
      root.removeAttribute("data-open");
    } else {
      const mouse = event as MouseEvent;
      if (mouse.metaKey || mouse.ctrlKey || mouse.shiftKey || mouse.button !== 0) return;
      event.preventDefault();
      hidePopovers();
      const replace = viewOpen;
      closeView(false);
      config.navigate(target.getAttribute("href") ?? "/", replace);
    }
  });

  listen(doc, "keydown", (event) => {
    const key = event as KeyboardEvent;
    if (key.defaultPrevented) return;
    const active = doc.activeElement as HTMLElement | null;
    const writing = !!active && (active.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName));
    const slash = key.key === "/" && !writing && !key.ctrlKey && !key.metaKey && !key.altKey;
    const combo = key.key.toLowerCase() === "k" && (key.ctrlKey || key.metaKey) && !key.altKey;
    if (slash || combo) {
      key.preventDefault();
      unfold();
      input.focus();
      return;
    }
    if (key.key !== "Escape") return;
    if (popoverOpen()) return;
    const inNote = !!active && note.contains(active);
    if (inNote && config.consent.status() !== "unset") {
      key.preventDefault();
      config.consent.close();
    } else if (pill && !folded() && !viewOpen && !input.value && (heldInside() || active === doc.body)) {
      key.preventDefault();
      fold();
    } else if (active === input) {
      key.preventDefault();
      input.blur();
      root.removeAttribute("data-open");
    } else if (viewOpen) {
      key.preventDefault();
      closeView();
    }
  });

  if (invitationPill) {
    listen(doc, "pointerdown", (event) => {
      if (!root.contains(event.target as Node)) fold();
    });
    listen(
      doc,
      "wheel",
      (event) => {
        const wheel = event as WheelEvent;
        if (Math.abs(wheel.deltaY) >= 24 && !root.contains(wheel.target as Node)) fold();
      },
      { passive: true },
    );
  }

  let wasReopened = false;
  const paintConsent = () => {
    const status = config.consent.status();
    const reopened = config.consent.reopened();
    const visible = status === "unset" || (reopened && status !== "pending");
    note.hidden = !visible;
    const current =
      status === "accepted" ? " Hoy las tienes aceptadas." : status === "rejected" ? " Hoy las tienes rechazadas." : "";
    noteText.textContent = `${config.consentText}${current}`;
    if (visible && reopened && !wasReopened && status !== "unset") note.focus();
    wasReopened = reopened;
  };
  listen(win, "popstate", () => {
    if (popping) {
      popping = false;
      if (viewOpen) pushViewEntry();
      return;
    }
    if (viewOpen && !onViewEntry()) closeView();
  });

  cleanups.push(config.consent.subscribe(paintConsent));
  paintConsent();

  listen(
    win,
    "scroll",
    () => {
      const y = Math.max(win.scrollY, 0);
      if (Math.abs(y - lastY) < 24) return;
      const down = y > lastY && y > 140;
      lastY = y;
      const away = down && !viewOpen && !root.contains(doc.activeElement);
      root.toggleAttribute("data-away", away);
      html.toggleAttribute("data-mzb-away", away);
      if (pill) {
        if (!root.contains(doc.activeElement)) fold();
      } else if (!config.pillOn) {
        root.toggleAttribute("data-compact", away && note.hidden && !!doc.querySelector("[data-surface-reading]"));
      }
    },
    { passive: true },
  );

  const viewport = win.visualViewport;
  if (viewport) {
    const lift = () => {
      const covered = win.innerHeight - viewport.height - viewport.offsetTop;
      root.style.setProperty("--mzb-kb", `${covered > 120 ? Math.round(covered) : 0}px`);
    };
    listen(viewport, "resize", lift);
    listen(viewport, "scroll", lift);
  }

  if (typeof win.ResizeObserver === "function") {
    const measure = new win.ResizeObserver(() => {
      if (root.hasAttribute("data-open")) return;
      if (!pill) {
        if (!root.hasAttribute("data-away")) html.style.setProperty("--mzb-h", `${Math.ceil(root.offsetHeight)}px`);
        return;
      }
      if (!folded() || !root.offsetHeight || (root.hasAttribute("data-covered") && !slot.childElementCount)) return;
      html.style.setProperty("--mzb-h", `${Math.ceil(win.innerHeight - root.getBoundingClientRect().top)}px`);
    });
    measure.observe(root);
    cleanups.push(() => measure.disconnect());
  }

  const arrange = () => {
    if (pill) {
      root.setAttribute("data-pill", "");
      if (!viewOpen && !root.contains(doc.activeElement)) root.setAttribute("data-compact", "");
    } else {
      for (const name of ["data-pill", "data-compact", "data-covered", "data-moved"]) root.removeAttribute(name);
    }
    watchFields();
  };
  if (pill) arrange();
  if (wideScreen && invitationPill) {
    listen(wideScreen, "change", () => {
      pill = wideScreen.matches ? invitationPill : null;
      arrange();
    });
  }
  html.setAttribute("data-mzb", "");
  root.dataset.mode = mode;
  root.setAttribute("data-ready", "");

  return {
    closeView,
    refresh(invitation) {
      handover?.();
      if (!pill) return;
      if (invitation) {
        pill.querySelector(".mzb-pill-wide")!.textContent = invitation.wide;
        pill.querySelector(".mzb-pill-narrow")!.textContent = invitation.narrow ?? invitation.wide;
      }
      input.value = "";
      root.removeAttribute("data-typed");
      if (heldInside() && doc.activeElement !== pill) (doc.activeElement as HTMLElement).blur();
      fold();
      watchFields();
    },
    build(preset) {
      run((ready) => ready.show("builder", preset));
    },
    destroy() {
      win.clearTimeout(typing);
      mood.destroy();
      fields?.disconnect();
      setView(false, false);
      for (const cleanup of cleanups) cleanup();
      root.removeAttribute("data-ready");
      html.removeAttribute("data-mzb");
      html.removeAttribute("data-mzb-away");
      html.style.removeProperty("--mzb-h");
    },
  };
}
