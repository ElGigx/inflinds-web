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
const RAIL_TABLET = 72;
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

function stowed(narrow: Columns, room: number): Columns {
  if (narrow.right === "off") return { ...narrow, list: false };
  return { ...narrow, list: false, right: narrow.right === "column" && room - narrow.rightWidth - GAP >= CENTRE_BESIDE_LIST ? "column" : "overlay" };
}

export function layout(input: LayoutInput): Layout {
  const { railOpen } = input;
  const closed = input.width < 1024 ? RAIL_TABLET : RAIL_CLOSED;
  const spaceFor = (open: boolean) => input.width - (open ? RAIL_OPEN : closed) - EDGE;
  const room = spaceFor(railOpen);
  let found = columns(input, room);
  if (railOpen && input.asked !== "list") {
    const narrow = columns(input, spaceFor(false));
    if (cramped(found, room) || (narrow.right !== "off" && found.right === "off")) found = stowed(narrow, room);
  }
  const centre = centreOf(found, room);
  const air = centre >= CENTRE_MIN + AIR ? AIR : AIR_LEAST;
  const pad = Math.max(air, Math.ceil((centre - TEXT_MAX) / 2));
  const insetLeft = input.width - room - EDGE + (found.list ? found.listWidth + GAP : 0);
  return { railOpen, ...found, block: room, pad, centre, insetLeft, insetRight: input.width - insetLeft - centre };
}
