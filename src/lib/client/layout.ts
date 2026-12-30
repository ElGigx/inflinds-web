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
  centre: number;
  insetLeft: number;
  insetRight: number;
}

const GAP = 8;
const EDGE = 8;
const RAIL_CLOSED = 64;
const RAIL_OPEN = 216;
const CENTRE_MAX = 896;
const CENTRE_MIN = 640;
const CENTRE_PINNED = 600;
const CENTRE_BESIDE_LIST = 480;
const LIST = 320;
const RIGHT = 340;
const RIGHT_LEAST = 280;
const PINNED_LIST = 240;
const PINNED_RIGHT = 300;

export const sidePage = (width: number, railOpen: boolean) => width - (railOpen ? RAIL_OPEN : RAIL_CLOSED) - EDGE;

interface Columns {
  list: boolean;
  right: Layout["right"];
  listWidth: number;
  rightWidth: number;
}

function columns(input: LayoutInput, room: number): Columns {
  const { hasRight, pinned, talking } = input;
  const asked = input.asked ?? (talking ? "right" : null);
  const beside = room - LIST - GAP >= CENTRE_BESIDE_LIST;
  if (!hasRight) return { list: beside, right: "off", listWidth: LIST, rightWidth: 0 };
  const both = room - LIST - RIGHT - 2 * GAP >= CENTRE_MIN;
  if (both) return { list: true, right: asked === "closed" ? "off" : "column", listWidth: LIST, rightWidth: RIGHT };
  if (pinned) {
    const fits = room - PINNED_LIST - PINNED_RIGHT - 2 * GAP >= CENTRE_PINNED;
    const right = asked === "closed" || (asked !== "right" && !fits) ? "off" : fits ? "column" : "overlay";
    return { list: true, right, listWidth: PINNED_LIST, rightWidth: PINNED_RIGHT };
  }
  if (asked !== "right") return { list: beside, right: "off", listWidth: LIST, rightWidth: 0 };
  const rightWidth = Math.min(RIGHT, Math.max(RIGHT_LEAST, room - GAP - CENTRE_MIN));
  const centre = room - rightWidth - GAP;
  return { list: false, right: centre >= CENTRE_BESIDE_LIST ? "column" : "overlay", listWidth: LIST, rightWidth };
}

function cramped(input: LayoutInput, found: Columns, room: number): boolean {
  const centre = room - (found.list ? found.listWidth + GAP : 0) - (found.right === "column" ? found.rightWidth + GAP : 0);
  if (found.right === "overlay") return true;
  if (input.pinned && found.list && found.right === "column") return centre < CENTRE_PINNED;
  if (found.right === "column") return centre < CENTRE_MIN;
  return !found.list || centre < CENTRE_BESIDE_LIST;
}

export function layout(input: LayoutInput): Layout {
  let railOpen = input.railOpen;
  let room = sidePage(input.width, railOpen) - EDGE;
  let found = columns(input, room);
  if (railOpen && cramped(input, found, room)) {
    railOpen = false;
    room = sidePage(input.width, false) - EDGE;
    found = columns(input, room);
  }
  const listSpace = found.list ? found.listWidth + GAP : 0;
  const rightSpace = found.right === "column" ? found.rightWidth + GAP : 0;
  const centre = Math.min(CENTRE_MAX, room - listSpace - rightSpace);
  const block = centre + listSpace + rightSpace;
  const page = sidePage(input.width, railOpen);
  const margin = Math.floor((page - block) / 2);
  const insetLeft = input.width - page + margin + listSpace;
  return { railOpen, ...found, block, centre, insetLeft, insetRight: input.width - insetLeft - centre };
}
