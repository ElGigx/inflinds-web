export type LoginRoute = "sdk" | "portal-return" | "forward";

export type AccountRoute = "google-return" | "portal-return" | "panel";

export type AccountSection = "profile" | "security" | "services" | "team";

export interface Captured {
  claim: string | null;
  access: string | null;
}

const ACCOUNT_APP_KEYS = ["service", "display", "account_access", "email_undo", "flow", "request", "google_error"];
const FORWARD_KEYS = ["claim", "access", "portal", "id", "env"];

export function classifyLogin(search: string): LoginRoute {
  const query = new URLSearchParams(search);
  if (ACCOUNT_APP_KEYS.some((key) => query.has(key))) return "sdk";
  if (query.has("code") || query.has("error")) return query.has("state") ? "portal-return" : "sdk";
  return FORWARD_KEYS.some((key) => query.has(key)) ? "forward" : "sdk";
}

export function classifyAccount(search: string): AccountRoute {
  const query = new URLSearchParams(search);
  if (!query.has("code") && !query.has("error")) return "panel";
  if (query.has("google_error")) return "panel";
  return query.has("request") || !query.has("state") ? "google-return" : "portal-return";
}

export function accountSection(search: string): AccountSection | null {
  const query = new URLSearchParams(search);
  if (query.has("google") || query.has("pending") || query.has("google_error")) return "security";
  const tab = query.get("account") ?? query.get("tab");
  return tab === "profile" || tab === "security" || tab === "services" || tab === "team" ? tab : null;
}

export function captured(search: string): Captured {
  const query = new URLSearchParams(search);
  return { claim: query.get("claim"), access: query.get("access") };
}

export function withoutEntryParams(search: string): string {
  const query = new URLSearchParams(search);
  for (const key of FORWARD_KEYS) query.delete(key);
  const rest = query.toString();
  return rest === "" ? "" : `?${rest}`;
}

export function checkoutTarget(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    const local = url.protocol === "http:" && (url.hostname === "localhost" || url.hostname === "127.0.0.1");
    return (url.protocol === "https:" || local) && url.username === "" && url.password === "" ? url.href : null;
  } catch {
    return null;
  }
}

export function webLink(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}
