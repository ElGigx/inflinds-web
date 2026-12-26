export type MascotState = "rest" | "think" | "talk" | "joy" | "sleep";

export type MascotMood = {
  think(): () => void;
  talk(active: boolean): void;
  joy(): void;
  destroy(): void;
};

export const JOY_MS = 1500;
export const SLEEP_MS = 120000;

const ACTIVITY = ["pointerdown", "pointermove", "keydown", "input", "wheel", "touchstart", "scroll"];
const OPTIONS = { capture: true, passive: true };

export function createMascotMood(root: Element): MascotMood {
  const doc = root.ownerDocument;
  const win = doc.defaultView as Window;
  let requests = 0;
  let talking = false;
  let asleep = false;
  let joyTimer = 0;
  let idleTimer = 0;
  let last = Date.now();

  const paint = () => {
    const state: MascotState = talking ? "talk" : requests ? "think" : joyTimer ? "joy" : asleep ? "sleep" : "rest";
    for (const element of Array.from(root.querySelectorAll<SVGElement>(".mascot"))) {
      element.dataset.state = state;
      element.toggleAttribute("data-paused", doc.hidden);
    }
  };

  const stop = () => {
    win.clearTimeout(idleTimer);
    win.clearTimeout(joyTimer);
    idleTimer = 0;
    joyTimer = 0;
  };

  const doze = () => {
    idleTimer = 0;
    if (Date.now() - last < SLEEP_MS) {
      wait();
      return;
    }
    asleep = true;
    paint();
  };

  const wait = () => {
    if (!idleTimer && !doc.hidden) idleTimer = win.setTimeout(doze, SLEEP_MS - (Date.now() - last));
  };

  const stir = () => {
    last = Date.now();
    wait();
    if (!asleep) return;
    asleep = false;
    paint();
  };

  const visibility = () => {
    if (doc.hidden) stop();
    else {
      asleep = false;
      last = Date.now();
      wait();
    }
    paint();
  };

  for (const type of ACTIVITY) doc.addEventListener(type, stir, OPTIONS);
  doc.addEventListener("visibilitychange", visibility);
  wait();
  paint();

  return {
    think() {
      let pending = true;
      requests += 1;
      paint();
      return () => {
        if (!pending) return;
        pending = false;
        requests -= 1;
        paint();
      };
    },
    talk(active) {
      talking = active;
      paint();
    },
    joy() {
      if (doc.hidden) return;
      win.clearTimeout(joyTimer);
      joyTimer = win.setTimeout(() => {
        joyTimer = 0;
        paint();
      }, JOY_MS);
      paint();
    },
    destroy() {
      stop();
      for (const type of ACTIVITY) doc.removeEventListener(type, stir, OPTIONS);
      doc.removeEventListener("visibilitychange", visibility);
    },
  };
}
