import { SPARKS, ZED, type MascotDrawing, type MascotRect, type MascotWear } from "./data";
import type { MascotState } from "./mood";

export { CASTOR, COLIBRI, type MascotDrawing, type MascotWear } from "./data";
export { createMascotMood, JOY_MS, SLEEP_MS, type MascotMood, type MascotState } from "./mood";

export type MascotNode = [tag: string, attributes: Record<string, string>, children: MascotNode[]];

export type MascotOptions = { wear?: MascotWear; state?: MascotState };

function layer(name: string, children: MascotNode[]): MascotNode {
  return ["g", { class: `mascot-${name}` }, children];
}

function rect(x: number, y: number, width: number, height: number, attributes: Record<string, string>): MascotNode {
  return ["rect", { ...attributes, x: `${x}`, y: `${y}`, width: `${width}`, height: `${height}` }, []];
}

function rects(list: MascotRect[]): MascotNode[] {
  return list.map(([x, y, width, height, tone]) => rect(x, y, width, height, { class: `mascot-${tone}` }));
}

export function mascotTree(drawing: MascotDrawing, { wear, state = "rest" }: MascotOptions = {}): MascotNode {
  const face = [
    layer("eyes", rects(drawing.eyes)),
    layer("lid", rects(drawing.lid)),
    layer("mouth", rects(drawing.mouth)),
    layer("mouth-alt", rects(drawing.mouthAlt)),
  ];
  const figure: MascotNode[] = [
    layer("swing", rects(drawing.swing)),
    layer("swing-alt", rects(drawing.swingAlt)),
    ...rects(drawing.body),
    ...(wear ? [layer("wear", wear.map(([x, y, width, height, fill]) => rect(x, y, width, height, { fill })))] : []),
    ["g", { class: `mascot-look mascot-look-${drawing.gaze}` }, face],
    layer("sleep", rects(drawing.sleep)),
    layer("joy", rects(drawing.joy)),
  ];
  const zed = layer("zed", rects(ZED));
  return [
    "svg",
    { class: "mascot", "data-state": state, viewBox: "0 0 16 16", "shape-rendering": "crispEdges", "aria-hidden": "true", focusable: "false" },
    [layer("bob", figure), wear ? ["g", { transform: "translate(1 -1)" }, [zed]] : zed, layer("sparks", rects(SPARKS))],
  ];
}

function markup([tag, attributes, children]: MascotNode): string {
  const pairs = Object.entries(attributes).map(([name, value]) => ` ${name}="${value}"`).join("");
  return tag === "rect" ? `<${tag}${pairs}/>` : `<${tag}${pairs}>${children.map(markup).join("")}</${tag}>`;
}

export function mascotSvg(drawing: MascotDrawing, options?: MascotOptions): string {
  return markup(mascotTree(drawing, options));
}
