const LINKS = {
  merez: "https://www.merez.co/",
  llevalo: "https://llevalo.shop/",
  learn: "https://inflinds.com/products/learn/",
};

const GUIDES: [RegExp, string][] = [
  [
    /\bmerez\b/i,
    `Merez es el sistema para manejar tu negocio: catálogo, cotizaciones, pedidos y agentes. Lo armas y lo pagas en ${LINKS.merez}\nSi quieres que hagamos tu sitio, seguimos por aquí.`,
  ],
  [
    /llevalo\.shop|^\W*ll[eé]valo\W*$|(?:^|\s)(?:en|de|con|sobre|es|a)\s+ll[eé]valo(?=\W*$)/i,
    `Llévalo es una tienda con productos de varios vendedores. Está en ${LINKS.llevalo}\nSi quieres tu propia tienda, la armamos por aquí.`,
  ],
  [
    /\blearn\b/i,
    `Inflinds Learn es nuestra academia. Por ahora se entra con invitación: ${LINKS.learn}\nSi necesitas un sitio o ayuda con el tuyo, seguimos por aquí.`,
  ],
];

export const PRODUCT_GUIDE = `- Merez: el sistema para manejar tu negocio, en ${LINKS.merez}\n- Llévalo: una tienda de varios vendedores, en ${LINKS.llevalo}\n- Learn: nuestra academia, por invitación, en ${LINKS.learn}`;

export function productGuide(text: string): string | null {
  return GUIDES.find(([pattern]) => pattern.test(text))?.[1] ?? null;
}
