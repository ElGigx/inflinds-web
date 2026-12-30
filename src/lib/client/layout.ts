export type Asked = "list" | "right" | "closed" | null;

export interface LayoutInput {
  width: number;
  railOpen: boolean;
  pinned: boolean;
  hasRight: boolean;
  talking: boolean;
  asked: Asked;
}

export interface Layout {
  railOpen: boolean;
  list: boolean;
  right: "column" | "overlay" | "off";
  listWidth: number;
  rightWidth: number;
  block: number;
  pad: number;
  centre: number;
  insetLeft: number;
  insetRight: number;
}

const GAP = 8;
const EDGE = 12;
const RAIL_CLOSED = 64;
const RAIL_OPEN = 216;
const TEXT_MAX = 896;
const CENTRE_MIN = 600;
const CENTRE_BESIDE_LIST = 480;
const SIDE_LEAST = 256;
const SIDE_MOST = 380;
const AIR = 48;
const AIR_LEAST = 24;

interface Columns {
  list: boolean;
  right: Layout["right"];
  listWidth: number;
  rightWidth: number;
}

function columns(input: LayoutInput, room: number): Columns {
  const { hasRight, pinned, talking, width } = input;
  const asked = input.asked ?? (talking ? "right" : null);
  const side = Math.min(SIDE_MOST, Math.max(SIDE_LEAST, Math.round(width / 4)));
  const beside = room - side - GAP >= CENTRE_BESIDE_LIST;
  if (!hasRight) return { list: beside, right: "off", listWidth: side, rightWidth: 0 };
  if (room - 2 * (side + GAP) >= CENTRE_MIN) return { list: true, right: asked === "closed" ? "off" : "column", listWidth: side, rightWidth: side };
  if (pinned) {
    const fits = room - 2 * (SIDE_LEAST + GAP) >= CENTRE_MIN;
    const right = asked === "closed" || (asked !== "right" && !fits) ? "off" : fits ? "column" : "overlay";
    return { list: true, right, listWidth: SIDE_LEAST, rightWidth: SIDE_LEAST };
  }
  if (asked !== "right") return { list: beside, right: "off", listWidth: side, rightWidth: side };
  return { list: false, right: beside ? "column" : "overlay", listWidth: side, rightWidth: side };
}

const centreOf = (found: Columns, room: number) => room - (found.list ? found.listWidth + GAP : 0) - (found.right === "column" ? found.rightWidth + GAP : 0);

function cramped(found: Columns, room: number): boolean {
  if (found.right === "overlay") return true;
  if (found.right === "column") return centreOf(found, room) < CENTRE_MIN;
  return !found.list || centreOf(found, room) < CENTRE_BESIDE_LIST;
}

export function layout(input: LayoutInput): Layout {
  let railOpen = input.railOpen;
  const space = () => input.width - (railOpen ? RAIL_OPEN : RAIL_CLOSED) - EDGE;
  let found = columns(input, space());
  if (railOpen && cramped(found, space())) {
    railOpen = false;
    found = columns(input, space());
  }
  const room = space();
  const centre = centreOf(found, room);
  const air = centre >= CENTRE_MIN + AIR ? AIR : AIR_LEAST;
  const pad = Math.max(air, Math.ceil((centre - TEXT_MAX) / 2));
  const insetLeft = input.width - room - EDGE + (found.list ? found.listWidth + GAP : 0);
  return { railOpen, ...found, block: room, pad, centre, insetLeft, insetRight: input.width - insetLeft - centre };
}
