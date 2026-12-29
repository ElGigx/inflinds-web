export type PixelArt = { width: number; height: number; rects: [x: number, y: number, width: number, token: string][] };

export type ItemName = "hammer" | "valve" | "paint" | "sheet";

const INK: Record<string, string> = {
  k: "--night-700",
  w: "--paper-0",
  g: "--slate-30",
  G: "--slate-50",
  d: "--slate-70",
  r: "--rust-50",
  R: "--rust-65",
  o: "--rust-70",
  v: "--run-300",
  V: "--run-700",
};

const ITEMS: Record<ItemName, string[]> = {
  valve: ["rrrrrrr...", "RRRRRRR...", "....dd....", "g..gggg..g", "gggggggggg", "GGGGGGGGGG", "G..GGGG..G"],
  paint: ["..dddd..", ".d....d.", "gggggggg", "vvvvvvvv", "vwwwwwwv", "vwVVVVwv", "vvvvvvvv", "GGGGGGGG"],
  hammer: [".ddddd..", "dGGGGGd.", "dGGGGGGd", ".ddodd..", "...o....", "...o....", "...o....", "...o...."],
  sheet: ["kkkkk..", "kwwwkk.", "kwwwwwk", "kwGGGwk", "kwwwwwk", "kwGGGwk", "kwwwwwk", "kkkkkkk"],
};

function outline(rows: string[]): string[] {
  const blank = ".".repeat(rows[0].length + 2);
  const grid = [blank, ...rows.map((row) => `.${row}.`), blank];
  const filled = (x: number, y: number) => (grid[y]?.[x] ?? ".") !== ".";
  const touches = (x: number, y: number) => [-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => filled(x + dx, y + dy)));
  return grid.map((row, y) => Array.from(row, (key, x) => (key === "." && touches(x, y) ? "w" : key)).join(""));
}

export function pixelArt(name: ItemName, outlined = false): PixelArt {
  const rows = outlined ? outline(ITEMS[name]) : ITEMS[name];
  const rects: PixelArt["rects"] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; ) {
      const key = row[x];
      let end = x + 1;
      while (row[end] === key) end += 1;
      if (key !== ".") rects.push([x, y, end - x, INK[key]]);
      x = end;
    }
  });
  return { width: rows[0].length, height: rows.length, rects };
}
