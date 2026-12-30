import data from "@/content/design-system/identity.json";
import tokens from "@/content/design-system/tokens.json";
import { contrast } from "@/lib/ds/isotypes";
import { MEREZ_AGENTS } from "@/lib/ds/products";
import type { Block, DsPage } from "@/lib/ds/model";

export type IdentityPart = "brand" | "role" | "logo" | "backgrounds" | "light" | "button";

export const IDENTITY = data;

type Pair = { name: string; light?: string | null; dark?: string | null };

export function anchorHex(name: string): string {
  const found = tokens.anchors.find((token) => token.name === name);
  if (!found) throw new Error(`Unknown color token ${name}`);
  return found.hex;
}

function pair(group: Pair[], name: string): { light: string; dark: string } {
  const found = group.find((token) => token.name === name);
  if (!found?.light || !found.dark) throw new Error(`Unknown color token ${name}`);
  return { light: found.light, dark: found.dark };
}

export function brandColors() {
  const night = anchorHex("night-900");
  const paper = "#FFFFFF";
  return data.brand.map((brand) => ({
    ...brand,
    fill: "fill" in brand && brand.fill ? brand.fill : anchorHex(brand.token),
    onLightContrast: contrast(brand.onLight, paper),
    onNightContrast: contrast(brand.onNight, night),
  }));
}

export function roleColors() {
  return data.role.map((role) => {
    const ink = role.token === "ai" ? pair(tokens.meaning, "ai") : pair(tokens.category, `${role.token}-ink`);
    const soft = role.token === "ai" ? pair(tokens.meaning, "ai-soft") : pair(tokens.category, `${role.token}-soft`);
    return { ...role, ink, soft };
  });
}

export function identityLines(part: IdentityPart): string[] {
  switch (part) {
    case "brand":
      return brandColors().map((brand) => `- ${brand.name} (${brand.color}, ${brand.token}): relleno ${brand.fill}, tinta sobre claro ${brand.onLight}, sobre noche ${brand.onNight}. ${brand.status}.`);
    case "role":
      return roleColors().map((role) => `- ${role.name} (${role.color}): tinta ${role.ink.light} en claro y ${role.ink.dark} en oscuro; fondo suave ${role.soft.light} y ${role.soft.dark}. ${role.status}.`);
    case "logo":
      return data.logo.map((row) => `- ${row.join(": ")}`);
    case "backgrounds":
      return data.backgrounds.map((background) => `- ${background.name} (${background.token}) ${anchorHex(background.token)}: ${background.use} ${background.status}.`);
    case "light":
      return data.light.map((item) => `- ${item}`);
    case "button":
      return [data.button];
  }
}

const part = (name: IdentityPart): Block => ({ type: "identity", part: name });
const heading = (text: string, id?: string): Block => ({ type: "h", text, id });
const list = (items: string[]): Block => ({ type: "list", items });

export function identityPage(): DsPage {
  return {
    section: "identity",
    id: "visual",
    title: data.title,
    summary: data.summary,
    updatedOn: data.updatedOn,
    tabs: {
      use: [
        { type: "p", text: data.labels },
        heading("Color de marca: quién habla", "brand"),
        part("brand"),
        { type: "p", text: data.brandNote },
        { type: "yesno", yes: data.brandYes, no: data.brandNo },
        heading("Color de rol: qué hace la herramienta", "role"),
        part("role"),
        { type: "yesno", yes: data.roleYes, no: data.roleNo },
        heading("Convivencia de las dos capas · Decidido · 25-dic-2026", "coexistence"),
        list(data.coexistence),
        { type: "table", head: ["Choque", "Valores", "Cómo conviven"], rows: data.clashes },
        heading("Logo", "logo"),
        part("logo"),
        { type: "p", text: data.logoNote },
        heading("Fondos", "backgrounds"),
        part("backgrounds"),
        { type: "p", text: data.backgroundNote },
        heading("Luz · Decidido · 25-dic-2026", "light"),
        part("light"),
        list(data.light),
        heading("Qué se muestra · Decidido · 25-dic-2026", "shown"),
        list(data.shown),
        heading("Agentes de Merez", "agents"),
        { type: "links", items: [MEREZ_AGENTS] },
      ],
      behavior: [
        heading("Movimiento", "movement"),
        { type: "table", head: ["Tema", "Regla", "Origen"], rows: data.movement },
        heading("Tres intensidades · Decidido · 25-dic-2026", "intensity"),
        { type: "table", head: ["Dónde", "Cuánto", "Cómo"], rows: data.intensity },
        heading("Música · Decidido · 25-dic-2026", "music"),
        list(data.music),
        heading("Panel de Inflinds · Decidido · 25-dic-2026", "panel"),
        list(data.panel),
        heading("Botón de compra · Decidido · 25-dic-2026", "button"),
        part("button"),
      ],
      code: [
        { type: "p", text: "Los valores salen de los tokens publicados. En código se usa el nombre del token o su variable, no el hexadecimal suelto." },
        heading("Lo que falta como token", "missing"),
        list(data.missing),
      ],
    },
  };
}
