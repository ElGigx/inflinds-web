import { headers } from "next/headers";
import { cache } from "react";
import { ACCOUNT_HOME, MEREZ_API } from "@/lib/merez";
import { brandTheme, type PanelTheme } from "./brand";
import { BRAND_FONTS } from "./brand-fonts";
import { INFLINDS_THEME, ownHost, panelTheme } from "./brand-inflinds";

export interface PanelHost {
  theme: PanelTheme;
  client: boolean;
  active: boolean;
}

const TTL_MS = 60_000;
const MAX_HOSTS = 500;
const found = new Map<string, { until: number; data: unknown }>();

async function addressBrand(host: string): Promise<unknown> {
  const kept = found.get(host);
  if (kept && kept.until > Date.now()) return kept.data;
  try {
    const reply = await fetch(`${MEREZ_API.replace(/\/$/, "")}/portal/address/brand?host=${encodeURIComponent(host)}`, { headers: { Accept: "application/json" }, cache: "no-store", signal: AbortSignal.timeout(2500) });
    if (!reply.ok && reply.status !== 404) return null;
    const data = reply.ok ? (((await reply.json()) as { data?: unknown }).data ?? null) : null;
    if (found.size >= MAX_HOSTS) found.clear();
    found.set(host, { until: Date.now() + TTL_MS, data });
    return data;
  } catch {
    return null;
  }
}

export const panelHost = cache(async (): Promise<PanelHost> => {
  const sample = process.env.PANEL_BRAND;
  const host = (await headers()).get("host") ?? "";
  if (sample) return { theme: panelTheme(sample, BRAND_FONTS), client: !ownHost(host, ACCOUNT_HOME), active: true };
  if (ownHost(host, ACCOUNT_HOME)) return { theme: INFLINDS_THEME, client: false, active: true };
  const data = await addressBrand(host);
  return { theme: brandTheme(data, undefined, BRAND_FONTS), client: true, active: data !== null };
});
