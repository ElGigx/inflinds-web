export const VOLUME_MAILBOXES = 5;

export const MAX_MAILBOXES = 200;

export type Domain = "com" | "co" | "none";

export type Selection = { hosting: boolean; domain: Domain; mailboxes: number };

export function mailboxLabel(count: number): string {
  return `${count} ${count === 1 ? "buzón" : "buzones"} de 15 GB`;
}

export function contactHref({ hosting, domain, mailboxes }: Selection): string {
  const query = new URLSearchParams();
  if (hosting) query.set("hosting", "yes");
  if (domain !== "none") query.set("domain", domain);
  if (mailboxes > 0) query.set("mailboxes", String(mailboxes));
  return query.size ? `/contact/?${query}` : "/contact/";
}

export function contactMessage(search: string): string {
  const query = new URLSearchParams(search);
  const domain = query.get("domain");
  const count = query.get("mailboxes") ?? "";
  const mailboxes = /^[1-9]\d{0,2}$/.test(count) ? Number(count) : 0;
  const lines: string[] = [];
  if (query.get("hosting") === "yes") lines.push("Alojamiento web");
  if (domain === "com" || domain === "co") lines.push(`Dominio .${domain}`);
  if (mailboxes > 0 && mailboxes <= MAX_MAILBOXES) lines.push(mailboxLabel(mailboxes));
  if (!lines.length) return "";
  return `Hola, quiero pedir estos servicios:\n${lines.map((line) => `- ${line}`).join("\n")}`;
}
