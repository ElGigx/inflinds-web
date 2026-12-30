import type { ComposerCatalog, ComposerExtra } from "../composer/types";
import { buildOffer, CUSTOM_PLAN, type CatalogProduct, type ProductLink } from "./offer";
import { priceRange } from "./price-range";
import { deliveryNote, promises } from "./promises";
import { periodFrom, ratesFrom, RATE_SKUS, VOLUME_MAILBOXES, type RateKey } from "./service-rates";
import { extraPages, plans } from "./site";

const SITE_NAMES: Record<string, string> = {
  landing: "Página de aterrizaje",
  ecommerce: "Tienda en línea",
};

const RENEWAL_ITEMS: [RateKey, string][] = [
  ["com", "Dominio .com"],
  ["co", "Dominio .co"],
  ["hosting", "Alojamiento web"],
];

const SUFFIX = { once: undefined, recurring: "al mes", yearly: "al año" };

const pesos = (value: number) => `$\u00a0${String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ".")}`;

function groupOf(extra: ComposerExtra): string {
  if (extra.link) return "products";
  return extra.billing === "recurring" ? "monthly" : "care";
}

export function buildServices(offer: CatalogProduct[], all: CatalogProduct[], links: ProductLink[] = []): ComposerCatalog {
  const base = buildOffer(offer, links);
  const bySlug = new Map(all.map((product) => [product.slug, product]));
  const priceOf = (slug: string | undefined) => {
    const value = slug ? Math.trunc(Number.parseFloat(String(bySlug.get(slug)?.price ?? ""))) : 0;
    return value > 0 ? value : null;
  };

  const sites = plans.flatMap((plan): ComposerExtra[] => {
    const label = SITE_NAMES[plan.slug] ?? plan.name;
    const shared = { billing: "once" as const, group: "site", exclusive: "site" };
    const range = plan.customSlug ? priceRange(bySlug.get(plan.customSlug)) : null;
    const own: ComposerExtra = { ...shared, id: `site:${plan.slug}`, label, price: priceOf(plan.catalogSlug), suffix: "de una vez", note: deliveryNote(plan.slug) };
    if (!range) return [own];
    const quote = range[1] > range[0] ? `${pesos(range[0])} a ${pesos(range[1])}` : `Desde ${pesos(range[0])}`;
    return [own, { ...shared, id: `site:${plan.slug}:custom`, label: `${label} con más alcance`, price: null, quote, note: "El precio y el plazo salen de tu alcance." }];
  });

  const pages = extraPages.map(
    (page): ComposerExtra => ({ id: `page:${page.catalogSlug}`, label: `${page.name} adicional`, price: priceOf(page.catalogSlug), stepper: true, suffix: "cada una", billing: "once", group: "site" }),
  );

  const rates = ratesFrom(all);

  const domain: ComposerExtra[] = [
    { id: "domain:new", label: "Dominio o buzones nuevos", price: null, billing: "once", group: "domain", note: "Si no los traes con tu página o tu sitio." },
    ...RENEWAL_ITEMS.map(
      ([key, label]): ComposerExtra => ({ id: `renewal:${RATE_SKUS[key]}`, label, price: rates[key], stepper: true, billing: periodFrom(all, key), suffix: SUFFIX[periodFrom(all, key)], group: "domain" }),
    ),
    {
      id: `renewal:${RATE_SKUS.mailbox}`,
      label: "Buzón de 15 GB",
      price: rates.mailbox,
      tiers: [
        { from: 1, price: rates.mailbox },
        { from: VOLUME_MAILBOXES, price: rates.mailboxVolume },
      ],
      stepper: true,
      billing: periodFrom(all, "mailbox"),
      suffix: SUFFIX[periodFrom(all, "mailbox")],
      group: "domain",
      note: `Desde ${VOLUME_MAILBOXES} buzones cambia el valor de todos.`,
    },
  ];

  const extras = [...sites, ...pages, ...base.extras.filter((extra) => !extra.hidden).map((extra) => ({ ...extra, group: groupOf(extra) })), ...domain];
  const present = new Set(extras.map((extra) => extra.group));

  return {
    ...base,
    plans: base.plans.map((plan) => (plan.key === CUSTOM_PLAN ? { ...plan, name: "Sin nivel", detail: "Solo lo que marques", starting: undefined } : plan)),
    extras,
    terms: base.terms?.map((term) => ({ ...term, total: term.key === "monthly" ? "Al mes" : "Al año" })),
    groups: [
      { key: "site", label: "Tu sitio", hint: `Elige uno. ${promises.start}` },
      { key: "monthly", label: "Cada mes", hint: "Un nivel con acompañamiento o solo tus redes.", plans: true },
      { key: "care", label: "Cuidarlo", hint: "Cada trabajo se paga una vez, cuando lo necesites." },
      { key: "domain", label: "Dominio y correo", hint: "La página de aterrizaje y el sitio informativo traen el primer año. Las renovaciones son anuales." },
      { key: "products", label: "Productos", hint: "Van aparte. Cada uno se abre en su propio sitio." },
    ].filter((group) => group.plans || present.has(group.key)),
    proposal: {
      name: "Tu solución",
      title: "Por armar",
      empty: "Marca lo que necesitas. Aquí ves por separado lo que pagas de una vez, cada mes y cada año.",
      once: "De una vez",
      yearly: "Al año",
      quoted: "Se cotiza",
      request: "Quiero que una persona del equipo me envíe una propuesta con esto:",
      action: "Pedir mi propuesta",
      short: "Pedirla",
      note: `La propuesta la prepara una persona del equipo. ${promises.rounds}`,
      sent: `Tu selección quedó en esta conversación. La propuesta la prepara una persona del equipo. ${promises.hours}`,
    },
  };
}
