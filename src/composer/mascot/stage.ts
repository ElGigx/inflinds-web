import { SPARKS, type MascotDrawing, type MascotRect } from "./data";
import type { PixelArt } from "./items";

export const FPS = 12;

const SVG = "http://www.w3.org/2000/svg";
const START_AT = 0.55;
const KEEP_AT = 0.3;

export type Point = { x: number; y: number };

export type Clip = { length: number; draw(frame: number): void; done?(): void };

export type Pose = {
  beat?: number | boolean;
  mouth?: number | boolean;
  eyes?: "open" | "shut" | "joy";
  look?: [number, number];
  lift?: number;
  sparks?: boolean;
};

export const seg = (frame: number, from: number, to: number) => Math.min(1, Math.max(0, (frame - from) / (to - from)));

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export function along(points: Point[], t: number): Point {
  const lengths = points.slice(1).map((point, index) => Math.hypot(point.x - points[index].x, point.y - points[index].y));
  let left = lengths.reduce((sum, length) => sum + length, 0) * t;
  for (let index = 0; index < lengths.length; index += 1) {
    const length = lengths[index];
    if (left <= length || index === lengths.length - 1) {
      const part = length ? Math.min(1, left / length) : 1;
      return { x: mix(points[index].x, points[index + 1].x, part), y: mix(points[index].y, points[index + 1].y, part) };
    }
    left -= length;
  }
  return points[points.length - 1];
}

function element(doc: Document, tag: string, attributes: Record<string, string | number>): SVGElement {
  const node = doc.createElementNS(SVG, tag) as SVGElement;
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, `${value}`);
  return node;
}

function canvas(doc: Document, width: number, height: number) {
  const svg = element(doc, "svg", { viewBox: `0 0 ${width} ${height}`, "shape-rendering": "crispEdges", "aria-hidden": "true", focusable: "false" }) as SVGSVGElement;
  svg.style.display = "block";
  svg.style.overflow = "visible";
  svg.style.width = `calc(var(--px) * ${width})`;
  svg.style.height = `calc(var(--px) * ${height})`;
  return svg;
}

export function artSvg(doc: Document, art: PixelArt): SVGSVGElement {
  const svg = canvas(doc, art.width, art.height);
  for (const [x, y, width, token] of art.rects) {
    const rect = element(doc, "rect", { x, y, width, height: 1 });
    rect.style.fill = `hsl(var(${token}))`;
    svg.append(rect);
  }
  return svg;
}

export class Piece {
  readonly box: HTMLSpanElement;

  constructor(host: HTMLElement, node: SVGElement, private readonly unit: () => number) {
    this.box = host.ownerDocument.createElement("span");
    this.box.dataset.piece = "";
    this.box.style.cssText = "position:absolute;top:0;left:0;line-height:0;opacity:0";
    this.box.append(node);
    host.append(this.box);
  }

  at(x: number, y: number, flip = false) {
    const u = this.unit();
    this.box.style.transform = `translate(${Math.round(x / u) * u}px, ${Math.round(y / u) * u}px)${flip ? " scaleX(-1)" : ""}`;
    this.box.style.opacity = "1";
  }

  hide() {
    this.box.style.opacity = "0";
  }

  remove() {
    this.box.remove();
  }
}

export class Agent extends Piece {
  private readonly all: SVGElement;
  private readonly face: SVGElement;
  private readonly layers: Record<string, SVGElement> = {};

  constructor(host: HTMLElement, drawing: MascotDrawing, unit: () => number) {
    const doc = host.ownerDocument;
    const svg = canvas(doc, 16, 16);
    super(host, svg, unit);
    this.all = element(doc, "g", {});
    this.face = element(doc, "g", {});
    const layer = (name: string, rects: MascotRect[], parent: SVGElement) => {
      const group = element(doc, "g", {});
      for (const [x, y, width, height, tone] of rects) group.append(element(doc, "rect", { x, y, width, height, class: `mascot-${tone}` }));
      parent.append(group);
      this.layers[name] = group;
    };
    for (const name of ["swing", "swingAlt", "body"] as const) layer(name, drawing[name], this.all);
    this.all.append(this.face);
    for (const name of ["eyes", "lid", "mouth", "mouthAlt"] as const) layer(name, drawing[name], this.face);
    layer("joy", drawing.joy, this.all);
    svg.append(this.all);
    layer("sparks", SPARKS, svg);
    this.pose();
  }

  pose({ beat = false, mouth = false, eyes = "open", look = [0, 0], lift = 0, sparks = false }: Pose = {}) {
    const show: Record<string, boolean> = {
      swing: !beat,
      swingAlt: Boolean(beat),
      body: true,
      eyes: eyes === "open",
      lid: eyes === "shut",
      mouth: !mouth,
      mouthAlt: Boolean(mouth),
      joy: eyes === "joy",
      sparks,
    };
    for (const name in show) this.layers[name].style.display = show[name] ? "" : "none";
    this.face.setAttribute("transform", `translate(${look[0]} ${look[1]})`);
    this.all.setAttribute("transform", `translate(0 ${-lift})`);
  }
}

export type Player = ReturnType<typeof createPlayer>;

export function createPlayer(root: HTMLElement, hooks: { enter(): void; redraw(): void; change(): void }) {
  const doc = root.ownerDocument;
  const win = doc.defaultView as Window & typeof globalThis;
  const still = win.matchMedia("(prefers-reduced-motion: reduce)");
  let clip: Clip | null = null;
  let frame = 0;
  let held = false;
  let seen = 0;
  let entered = false;
  let last = 0;
  let debt = 0;
  let loop = 0;

  const able = () => Boolean(clip) && !held && !doc.hidden && seen >= KEEP_AT;

  const finish = () => {
    const current = clip as Clip;
    clip = null;
    current.draw(current.length);
    current.done?.();
    hooks.change();
  };

  const step = (now: number) => {
    loop = 0;
    if (!able()) return;
    debt += Math.min(now - last, 250);
    last = now;
    while (clip && debt >= 1000 / FPS) {
      debt -= 1000 / FPS;
      frame += 1;
      if (frame >= clip.length) finish();
      else clip.draw(frame);
    }
    if (clip) loop = win.requestAnimationFrame(step);
  };

  const run = () => {
    if (loop || !able()) return;
    last = win.performance.now();
    debt = 0;
    loop = win.requestAnimationFrame(step);
  };

  const watcher = new win.IntersectionObserver(
    (entries) => {
      for (const entry of entries) seen = entry.intersectionRatio;
      if (!entered && seen >= START_AT) {
        entered = true;
        hooks.enter();
      }
      run();
    },
    { threshold: [0, KEEP_AT, START_AT, 0.75, 0.95, 1] },
  );
  const sizes = new win.ResizeObserver(() => {
    if (clip) clip.draw(frame);
    else hooks.redraw();
  });

  watcher.observe(root);
  sizes.observe(root);
  doc.addEventListener("visibilitychange", run);

  return {
    get still() {
      return still.matches;
    },
    get playing() {
      return Boolean(clip);
    },
    get held() {
      return held;
    },
    play(next: Clip) {
      clip = next;
      frame = 0;
      held = false;
      if (still.matches) {
        finish();
        return;
      }
      clip.draw(0);
      hooks.change();
      run();
    },
    toggle() {
      held = !held;
      hooks.change();
      run();
    },
    destroy() {
      clip = null;
      win.cancelAnimationFrame(loop);
      watcher.disconnect();
      sizes.disconnect();
      doc.removeEventListener("visibilitychange", run);
    },
  };
}
