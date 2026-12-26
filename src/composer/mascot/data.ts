export type MascotTone = "body" | "accent" | "light";

export type MascotRect = [x: number, y: number, width: number, height: number, tone: MascotTone];

export type MascotWear = [x: number, y: number, width: number, height: number, fill: string][];

export type MascotDrawing = {
  gaze: "back" | "sides";
  body: MascotRect[];
  eyes: MascotRect[];
  lid: MascotRect[];
  swing: MascotRect[];
  swingAlt: MascotRect[];
  mouth: MascotRect[];
  mouthAlt: MascotRect[];
  sleep: MascotRect[];
  joy: MascotRect[];
};

export const COLIBRI: MascotDrawing = {
  gaze: "back",
  body: [
    [4, 4, 8, 6, "body"],
    [3, 12, 5, 2, "body"],
  ],
  eyes: [[9, 6, 1, 2, "light"]],
  lid: [[9, 6, 1, 2, "body"]],
  swing: [[0, 4, 3, 2, "accent"]],
  swingAlt: [[0, 7, 3, 2, "accent"]],
  mouth: [[13, 7, 3, 1, "body"]],
  mouthAlt: [
    [13, 6, 3, 1, "body"],
    [13, 8, 2, 1, "body"],
  ],
  sleep: [
    [9, 6, 1, 2, "body"],
    [8, 7, 2, 1, "light"],
  ],
  joy: [
    [9, 6, 1, 2, "body"],
    [10, 5, 1, 1, "light"],
    [9, 6, 1, 1, "light"],
    [10, 7, 1, 1, "light"],
  ],
};

export const CASTOR: MascotDrawing = {
  gaze: "sides",
  body: [
    [4, 4, 8, 6, "body"],
    [4, 3, 2, 1, "body"],
    [10, 3, 2, 1, "body"],
  ],
  eyes: [
    [6, 6, 1, 2, "light"],
    [9, 6, 1, 2, "light"],
  ],
  lid: [
    [6, 6, 1, 2, "body"],
    [9, 6, 1, 2, "body"],
  ],
  swing: [[5, 12, 6, 2, "accent"]],
  swingAlt: [[6, 12, 6, 2, "accent"]],
  mouth: [[7, 8, 2, 2, "light"]],
  mouthAlt: [[7, 9, 2, 1, "light"]],
  sleep: [
    [6, 6, 1, 2, "body"],
    [9, 6, 1, 2, "body"],
    [5, 7, 2, 1, "light"],
    [9, 7, 2, 1, "light"],
  ],
  joy: [
    [6, 6, 1, 2, "body"],
    [9, 6, 1, 2, "body"],
    [5, 5, 1, 1, "light"],
    [6, 6, 1, 1, "light"],
    [5, 7, 1, 1, "light"],
    [10, 5, 1, 1, "light"],
    [9, 6, 1, 1, "light"],
    [10, 7, 1, 1, "light"],
  ],
};

export const ZED: MascotRect[] = [
  [12, -1, 4, 1, "accent"],
  [14, 0, 1, 1, "accent"],
  [13, 1, 1, 1, "accent"],
  [12, 2, 4, 1, "accent"],
];

export const SPARKS: MascotRect[] = [
  [1, 3, 1, 1, "accent"],
  [2, 1, 1, 1, "accent"],
  [13, 1, 1, 1, "accent"],
  [14, 3, 1, 1, "accent"],
  [1, 10, 1, 1, "accent"],
  [14, 10, 1, 1, "accent"],
];
