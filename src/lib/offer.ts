import type { ComposerCatalog, ComposerExtra, ComposerPlan, ComposerScale } from "../composer/types";

export type CatalogProduct = {
  name: string;
  slug?: string | null;
  reference?: string | null;
  price?: string | number | null;
  short_description?: string | null;
  description?: string | null;
  custom_fields?: Record<string, unknown> | unknown[] | null;
};

export type ProductLink = { id: string; label: string; href: string; action: string; detail: string };

export const OFFER_CATEGORY = "oferta-inflinds";
export const CUSTOM_PLAN = "custom";
const QUOTE = "quote";
const MULTIPLES = 20;

type Item = {
  name: string;
  sku: string;
  price: number | null;
  family: string;
  field: (key: string) => string;
  count: (key: string) => number;
  summary: string;
  terms: string;
};

function money(value: CatalogProduct["price"]): number | null {
  const number = typeof value === "number" ? value : Number.parseFloat(value ?? "");
  return Number.isFinite(number) && number > 0 ? Math.trunc(number) : null;
}

function read(product: CatalogProduct): Item {
  const fields = (product.custom_fields && !Array.isArray(product.custom_fields) ? product.custom_fields : {}) as Record<string, unknown>;
  const field = (key: string) => String(fields[key] ?? "").trim();
  return {
    name: String(product.name ?? "").trim(),
    sku: String(product.reference ?? "").trim(),
    price: money(product.price),
    family: field("offer_family"),
    field,
    count: (key) => {
      const number = Math.trunc(Number(field(key)));
      return Number.isFinite(number) && number > 0 ? number : 0;
    },
    summary: String(product.short_description ?? "").trim(),
    terms: String(product.description ?? "")
      .split(/(?<=\.)\s+/)
      .filter((sentence) => /^(No incluye|Mínimo)/.test(sentence))
      .join(" "),
  };
}

const bare = (name: string) => name.replace(/\s*\([^)]*\)\s*$/, "").trim();
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);
const pesos = (value: number) => `$\u00a0${String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

function scale(items: Item[], unit: string): ComposerScale | null {
  const steps = items
    .filter((item) => item.price != null && item.count("unit_quantity") > 0)
    .sort((a, b) => a.count("unit_quantity") - b.count("unit_quantity"));
  if (!steps.length) return null;
  const top = steps[steps.length - 1];
  return {
    unit,
    steps: steps.map((item) => ({ value: item.count("unit_quantity"), price: item.price as number })),
    multiplierMax: /^(1|true|yes|si|sí)$/i.test(top.field("repeatable")) ? MULTIPLES : 1,
  };
}

const every = (months: number) =>
  months === 12 ? "Se recomienda una vez al año. No es un cobro automático." : `Se recomienda cada ${months} meses. No es un cobro automático.`;

export function buildOffer(products: CatalogProduct[], links: ProductLink[] = []): ComposerCatalog {
  const items = products.map(read);
  const family = (name: string) => items.filter((item) => item.family === name);
  const extras: ComposerExtra[] = [];

  const social = family("social");
  const socialScale = scale(social, "publicaciones");
  if (socialScale) {
    const months = Math.max(0, ...social.map((item) => item.count("min_months")));
    extras.push({
      id: "social",
      label: bare(social[0].name).split(":")[0],
      price: null,
      scale: socialScale,
      billing: "recurring",
      note: social[0].terms || (months ? `Mínimo ${months} meses.` : undefined),
    });
  }

  for (const item of family("extra_network").slice(0, 1)) {
    extras.push({ id: "network", label: bare(item.name), price: item.price, stepper: true, billing: "recurring", suffix: "al mes" });
  }

  for (const item of family("assessment").slice(0, 1)) {
    extras.push({ id: "assessment", label: item.name, price: item.price ?? 0, billing: "once" });
  }

  const optimization = family("optimization");
  const optimizationScale = scale(optimization, "mejoras");
  if (optimizationScale) {
    const sizes = optimizationScale.steps.map((step) => step.value);
    extras.push({
      id: "optimization",
      label: bare(optimization[0].name).split(":")[0],
      price: null,
      scale: optimizationScale,
      billing: "once",
      note: `Hasta ${sizes.join(" o ")}; si son más, grupos de ${sizes[sizes.length - 1]}.`,
    });
  }

  for (const item of [...family("maintenance")].sort((a, b) => (a.price ?? 0) - (b.price ?? 0))) {
    const months = item.count("suggested_every_months");
    extras.push({ id: `maintenance:${item.sku}`, label: item.name, price: item.price, billing: "once", note: months ? every(months) : undefined });
  }

  for (const item of family("upgrade")) {
    extras.push({ id: `upgrade:${item.sku}`, label: item.name, price: item.price, billing: "once" });
  }

  for (const item of family("repair")) {
    extras.push({ id: `repair:${item.sku}`, label: bare(item.name), price: item.price, stepper: true, billing: "once", suffix: "por hora", note: item.summary || undefined });
  }

  const startingSocial = (sku: string) => social.find((item) => item.sku === sku)?.count("unit_quantity") ?? 0;
  const levels = family("level")
    .filter((item) => item.price != null && item.field("level_key") && item.field("variant"))
    .sort((a, b) => (a.price as number) - (b.price as number));
  const months = Math.max(0, ...levels.map((item) => item.count("annual_months_charged")));
  const variants = new Map<string, string>();
  const plans: ComposerPlan[] = levels.map((item) => {
    const [name, variant = ""] = bare(item.name).split(",");
    const variantKey = item.field("variant");
    if (!variants.has(variantKey)) variants.set(variantKey, capital(variant.trim()) || variantKey);
    const price = item.price as number;
    const yearly = price * (item.count("annual_months_charged") || 12);
    const starting: Record<string, number> = {};
    const publications = startingSocial(item.field("starting_social_sku"));
    if (publications) starting.social = publications;
    if (item.count("starting_extra_networks")) starting.network = item.count("starting_extra_networks");
    return {
      key: item.field("level_key"),
      name: name.trim(),
      title: `Nivel ${name.trim()}${variant.trim() ? `, ${variant.trim()}` : ""}`,
      detail: `${pesos(price)} al mes`,
      variant: variantKey,
      starting,
      free: false,
      perMonth: { monthly: price, annual: Math.round(yearly / 12) },
      totals: { monthly: price, annual: yearly },
      savings: null,
      note: item.summary.replace(/^Al mes\.\s*/, "") || null,
    };
  });

  const empty = !plans.length && !extras.length;
  if (empty) extras.push({ id: QUOTE, label: "Una cotización a tu medida", price: null, hidden: true, billing: "once" });

  plans.unshift({
    key: CUSTOM_PLAN,
    name: "A tu medida",
    title: "A tu medida",
    detail: empty ? "Se cotiza" : "Pieza por pieza",
    custom: true,
    terms: ["monthly"],
    ...(empty ? { starting: { [QUOTE]: 1 } } : {}),
    free: false,
    perMonth: { monthly: 0, annual: 0 },
    totals: { monthly: 0, annual: 0 },
    savings: null,
    note: null,
  });

  for (const link of links) {
    extras.push({ id: link.id, label: link.label, price: null, link: { href: link.href, label: link.action, detail: link.detail } });
  }

  return {
    plans,
    extras,
    defaultPlan: CUSTOM_PLAN,
    terms: [
      { key: "monthly", label: "Mes a mes", phrase: "mes a mes", factor: 1, suffix: " al mes" },
      ...(months ? [{ key: "annual", label: "Un año", phrase: "por un año", factor: months, suffix: " al año", note: `Un año en un solo pago cobra ${months} meses: es la opción recomendada.` }] : []),
    ],
    variants: [...variants].map(([key, label]) => ({ key, label })),
    copy: {
      title: "Arma tu solución",
      start: "Parte de un nivel",
      extras: "Sumar piezas",
      unavailable: "No pudimos cargar la oferta",
      review: "Enviarla para que la revisemos",
    },
    describeTotals: true,
  };
}
