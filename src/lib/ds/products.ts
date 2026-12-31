export type SystemLink = { label: string; href: string; text: string };

export type ProductSystem = { key: string; name: string; href: string; only: string; links?: SystemLink[] };

export const RELATION = "Lo común vive en Inflinds; lo único de cada negocio, en su propio sistema.";

export const PRODUCTS_SUMMARY = "Cada producto documenta solo lo muy suyo y enlaza a esta base sin duplicarla.";

export const MEREZ_AGENTS: SystemLink = {
  label: "Agentes: Castor y Colibrí",
  href: "https://www.merez.co/design-system/agents/",
  text: "Los dos agentes de Merez, con sus estados, su uso y los archivos originales. Solo van en piezas de Merez.",
};

export const PRODUCT_SYSTEMS: ProductSystem[] = [
  { key: "merez", name: "Merez", href: "https://www.merez.co/design-system/", only: "Castor y Colibrí, los módulos, el Marketplace y la capa del panel.", links: [MEREZ_AGENTS] },
  { key: "learn", name: "Learn", href: "https://learn.inflinds.com/", only: "Chat en vivo y voz, de los que es la referencia." },
  { key: "llevalo", name: "Llévalo", href: "https://llevalo.shop/", only: "Compra: carrito y checkout con la señal de pago." },
];

export function productLines(): string[] {
  return PRODUCT_SYSTEMS.flatMap((system) => [`- [${system.name}](${system.href}): ${system.only}`, ...(system.links ?? []).map((link) => `- [${link.label}](${link.href}): ${link.text}`)]);
}
