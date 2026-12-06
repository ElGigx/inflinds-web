import { readFileSync } from "node:fs";
import { join } from "node:path";

export type Swatch = { name: string; hex: string; role: string };

const roles: Record<string, string> = {
  "brand": "Color base de la marca: botón sólido, contorno y arranque del degradado",
  "brand-50": "Fondo suave",
  "brand-100": "Anillo de foco",
  "brand-200": "Borde de contorno",
  "brand-300": "Reserva",
  "brand-400": "Borde de foco",
  "brand-500": "Reserva",
  "brand-600": "Marca (igual que brand)",
  "brand-700": "Reserva",
  "brand-800": "Reserva",
  "brand-900": "Reserva",
  "magenta": "Acento de conversión: arranque del degradado del CTA",
  "magenta-600": "Estado hover del magenta",
  "magenta-text": "Magenta para texto pequeño sobre claro (5,8 sobre blanco, 4,9 sobre su chip)",
  "orange-text": "Naranja para texto pequeño sobre claro (4,9 sobre blanco, 4,6 sobre su chip)",
  "field-border": "Borde de los campos (3,5 sobre blanco)",
  "magenta-50": "Fondo de chip magenta",
  "magenta-300": "Cifra magenta sobre noche",
  "magenta-400": "Fondo translúcido de chip sobre noche",
  "orange": "Cierre de los degradados",
  "orange-600": "Texto de acento naranja",
  "orange-50": "Fondo de chip naranja",
  "orange-300": "Cifra naranja sobre noche",
  "orange-500": "Fondo translúcido de chip sobre noche",
  "yellow": "Texto sobre noche, chip, subrayado",
  "yellow-100": "Fondo claro",
  "yellow-600": "Borde de énfasis",
  "night": "Encabezado, pie y secciones oscuras",
  "night-800": "Tarjetas sobre noche",
  "night-700": "Superficie elevada sobre noche",
  "ink": "Texto de cuerpo",
  "ink-900": "Texto profundo",
  "ink-700": "Texto atenuado",
  "slate": "Párrafos de apoyo",
  "muted": "Marcadores de campo y notas",
  "line": "Bordes y separadores",
  "paper": "Fondo de página",
  "paper-soft": "Fondo de sección alterna",
  "fog-100": "Texto sobre noche, el más claro",
  "fog-200": "Texto sobre noche",
  "fog-300": "Texto de apoyo sobre noche",
  "fog-400": "Texto secundario sobre noche",
  "fog-500": "Texto terciario sobre noche",
  "fog-600": "Reserva sobre noche",
};

const groups: [string, string[]][] = [
  ["Marca", ["brand", "brand-50", "brand-100", "brand-200", "brand-300", "brand-400", "brand-500", "brand-600", "brand-700", "brand-800", "brand-900"]],
  ["Acentos", ["magenta", "magenta-600", "magenta-text", "magenta-50", "magenta-300", "magenta-400", "orange", "orange-600", "orange-text", "orange-50", "orange-300", "orange-500", "yellow", "yellow-100", "yellow-600"]],
  ["Noche", ["night", "night-800", "night-700", "fog-100", "fog-200", "fog-300", "fog-400", "fog-500", "fog-600"]],
  ["Neutros", ["ink", "ink-900", "ink-700", "slate", "muted", "line", "field-border", "paper", "paper-soft"]],
];

export function readSwatches(): { group: string; items: Swatch[] }[] {
  const css = readFileSync(join(process.cwd(), "src/app/globals.css"), "utf8");
  const hex = new Map<string, string>();
  for (const m of css.matchAll(/--color-([a-z0-9-]+):\s*(#[0-9a-fA-F]{6})/g)) hex.set(m[1], m[2].toUpperCase());
  return groups.map(([group, names]) => ({
    group,
    items: names
      .filter((name) => hex.has(name))
      .map((name) => ({ name, hex: hex.get(name) as string, role: roles[name] ?? "" })),
  }));
}
