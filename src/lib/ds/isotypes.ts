import data from "@/content/design-system/isotypes.json";
import { MEREZ_AGENTS } from "@/lib/ds/products";
import type { Block, DsPage, PatternStatus } from "@/lib/ds/model";

export type IsotypePart = "kinds" | "anatomy" | "palette" | "pairs" | "themes" | "sizes" | "contrast" | "catalog" | "exceptions";

export const ISOTYPES = data;

export const FILES_BASE = "/design-system/isotypes";

export function hex(token: string): string {
  const value = (data.hex as Record<string, string>)[token];
  if (!value) throw new Error(`Unknown isotype color ${token}`);
  return value;
}

export function familyLabel(id: string): string {
  return data.colors.families.find((family) => family.id === id)?.label ?? "Asistencia";
}

function luminance(color: string): number {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const value = parseInt(color.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): string {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return `${(Math.floor(((high + 0.05) / (low + 0.05)) * 10) / 10).toFixed(1).replace(".", ",")}:1`;
}

export function contrastRows(): string[][] {
  const night = hex(data.colors.tile);
  return data.colors.families.flatMap((family) => {
    const step = (value: number) => hex(`${family.id}-${value}`);
    return [
      [`${family.label} 700 sobre 100`, "Elemento en claro", contrast(step(700), step(100))],
      [`${family.label} 300 sobre 900`, "Elemento en oscuro", contrast(step(300), step(900))],
      [`Blanco sobre ${family.label} 700`, "Carpeta", contrast(hex(data.colors.glyph), step(700))],
      [`${family.label} 300 sobre noche`, "Línea de la app", contrast(step(300), night)],
    ];
  });
}

export function markColorsRows(): string[][] {
  const night = hex(data.colors.tile);
  return [
    ["Glifo blanco sobre noche", "App", contrast(hex(data.colors.glyph), night)],
    ["Punto amarillo sobre noche", "App", contrast(hex(data.colors.dot), night)],
  ];
}

const part = (name: IsotypePart): Block => ({ type: "isotype", part: name });
const heading = (text: string, id?: string): Block => ({ type: "h", text, id });

export function isotypePage(): DsPage {
  return {
    section: "foundations",
    id: "isotypes",
    title: data.title,
    summary: data.summary,
    updatedOn: data.updatedOn,
    status: data.status as PatternStatus,
    statusNote: data.statusNote,
    tabs: {
      use: [
        heading("Qué tipo usar", "kinds"),
        part("kinds"),
        heading("Anatomía", "anatomy"),
        part("anatomy"),
        { type: "list", items: data.construction.rules },
        { type: "list", items: data.lineAndDot },
        heading("Color", "palette"),
        { type: "p", text: data.colors.summary },
        part("palette"),
        { type: "list", items: [data.colors.borderNote, data.colors.note] },
        heading("Sí y no", "pairs"),
        part("pairs"),
        heading("Crear uno", "create"),
        { type: "list", items: data.howTo, ordered: true },
        heading("Catálogo", "catalog"),
        part("catalog"),
        heading("Agentes de Merez", "agents"),
        { type: "links", items: [MEREZ_AGENTS] },
      ],
      behavior: [
        { type: "list", items: data.behavior },
        heading("Claro, oscuro y gris", "themes"),
        part("themes"),
        heading("Tamaños", "sizes"),
        part("sizes"),
      ],
      code: [
        heading("Archivos", "files"),
        { type: "table", head: ["Archivo", "Qué es"], rows: data.code.files },
        heading("Nombres"),
        { type: "list", items: data.code.naming },
        heading("Exportación"),
        { type: "list", items: data.code.export },
        heading("Prueba"),
        { type: "code", text: data.code.command },
        heading("Excepciones", "exceptions"),
        part("exceptions"),
      ],
      a11y: [
        { type: "list", items: data.accessibility },
        heading("Contraste medido", "contrast"),
        part("contrast"),
      ],
    },
  };
}
