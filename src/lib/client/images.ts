import { fileProblem, LIMITS } from "./request-types.ts";

export type Encoding = "image/jpeg" | "image/png";

export interface Picture {
  width: number;
  height: number;
  transparent: () => boolean;
  encode: (edge: number, type: Encoding, quality: number) => Promise<Blob | null>;
  close: () => void;
}

export type Fitted = { kind: "ready"; file: File; from: number | null } | { kind: "refused"; problem: string; linkable: boolean };

const SOURCE_MAX = 60 * 1024 * 1024;
const EDGES = [2560, 2048, 1600, 1280, 1024, 768, 512];
const QUALITIES = [0.86, 0.74];

export const HEAVY_PDF = "Ese PDF pesa más de 1,5 MB.";
export const HEAVY_IMAGE = "No pudimos bajar el peso de esa imagen.";
export const BROKEN_IMAGE = "No pudimos abrir esa imagen.";

export function refusalText(problem: string, linkable: boolean, links: boolean): string {
  if (!linkable) return problem;
  return `${problem} ${links ? "Pega un enlace o sube otro archivo." : "Sube otro más liviano."}`;
}

export function sizeText(bytes: number): string {
  const mega = bytes / (1024 * 1024);
  return mega >= 0.1 ? `${mega.toFixed(1).replace(".", ",")} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function fittedText(from: number | null, file: File): string {
  return from === null ? file.name : `${file.name} · Bajamos la imagen de ${sizeText(from)} a ${sizeText(file.size)}`;
}

export async function fitFile(file: File, open: (file: File) => Promise<Picture>): Promise<Fitted> {
  if (file.size <= LIMITS.fileBytes) {
    const problem = fileProblem(file);
    return problem ? { kind: "refused", problem, linkable: false } : { kind: "ready", file, from: null };
  }
  const wrong = fileProblem(new File([], file.name, { type: file.type }));
  if (wrong) return { kind: "refused", problem: wrong, linkable: false };
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) return { kind: "refused", problem: HEAVY_PDF, linkable: true };
  if (file.size > SOURCE_MAX) return { kind: "refused", problem: HEAVY_IMAGE, linkable: true };
  let picture: Picture;
  try {
    picture = await open(file);
  } catch {
    return { kind: "refused", problem: BROKEN_IMAGE, linkable: true };
  }
  try {
    const type: Encoding = /\.png$/i.test(file.name) && picture.transparent() ? "image/png" : "image/jpeg";
    const longest = Math.max(picture.width, picture.height);
    for (const edge of new Set(EDGES.map((limit) => Math.min(limit, longest)))) {
      for (const quality of type === "image/png" ? [1] : QUALITIES) {
        const blob = await picture.encode(edge, type, quality);
        if (blob && blob.type === type && blob.size <= LIMITS.fileBytes) {
          const name = `${file.name.replace(/\.[^.]*$/, "")}.${type === "image/png" ? "png" : "jpg"}`;
          return { kind: "ready", file: new File([blob], name, { type }), from: file.size };
        }
      }
    }
    return { kind: "refused", problem: HEAVY_IMAGE, linkable: true };
  } catch {
    return { kind: "refused", problem: BROKEN_IMAGE, linkable: true };
  } finally {
    picture.close();
  }
}

export async function openPicture(file: File): Promise<Picture> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const draw = (edge: number, type: Encoding) => {
    const scale = Math.min(1, edge / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("canvas");
    if (type === "image/jpeg") {
      context.fillStyle = "#fff";
      context.fillRect(0, 0, canvas.width, canvas.height);
    }
    context.imageSmoothingQuality = "high";
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    return { canvas, context };
  };
  return {
    width: bitmap.width,
    height: bitmap.height,
    transparent: () => {
      const { canvas, context } = draw(1024, "image/png");
      const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
      for (let at = 3; at < pixels.length; at += 4) if (pixels[at] < 250) return true;
      return false;
    },
    encode: (edge, type, quality) => new Promise((resolve) => draw(edge, type).canvas.toBlob(resolve, type, quality)),
    close: () => bitmap.close(),
  };
}
