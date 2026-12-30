export const RATE_SKUS = {
  hosting: "INF-REN-HOST",
  com: "INF-REN-COM",
  co: "INF-REN-CO",
  mailbox: "INF-REN-MAIL15",
  mailboxVolume: "INF-REN-MAIL15-5",
} as const;

export const VOLUME_MAILBOXES = 5;

export type RateKey = keyof typeof RATE_SKUS;

export type ServiceRates = Record<RateKey, number | null>;

export const RENEWALS: { key: RateKey; name: string }[] = [
  { key: "com", name: "Dominio .com" },
  { key: "co", name: "Dominio .co" },
  { key: "hosting", name: "Alojamiento web" },
  { key: "mailbox", name: `Buzón de 15 GB, de 1 a ${VOLUME_MAILBOXES - 1} (cada uno)` },
  { key: "mailboxVolume", name: `Buzón de 15 GB, desde ${VOLUME_MAILBOXES} (cada uno)` },
];

export function emptyRates(): ServiceRates {
  return { hosting: null, mailbox: null, mailboxVolume: null, com: null, co: null };
}

export type Period = "once" | "recurring" | "yearly";

const PERIODS: Record<string, Period> = { annual: "yearly", yearly: "yearly", monthly: "recurring", one_off: "once" };

export function periodFrom(products: { reference?: string | null; custom_fields?: unknown }[], key: RateKey): Period {
  const fields = products.find((item) => item.reference === RATE_SKUS[key])?.custom_fields as Record<string, unknown> | undefined;
  return PERIODS[String(fields?.billing_period ?? "").trim()] ?? "yearly";
}

export function ratesFrom(products: { reference?: string | null; price?: string | number | null }[]): ServiceRates {
  const rates = emptyRates();
  for (const key of Object.keys(RATE_SKUS) as RateKey[]) {
    const value = Math.trunc(Number(products.find((item) => item.reference === RATE_SKUS[key])?.price));
    if (value > 0) rates[key] = value;
  }
  return rates;
}
