import { hasConsent } from "@/lib/consent";
import { MEREZ_API, MEREZ_INGEST_KEY } from "@/lib/merez";

const ATTRIBUTION_KEYS = [
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "utm_term",
  "gclid",
  "ttclid",
  "msclkid",
] as const;

const FIRST_TOUCH_NAME = "inflinds.attribution.v1";

function readFirstTouch(): Record<string, string> {
  try {
    const raw = window.sessionStorage.getItem(FIRST_TOUCH_NAME);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function writeFirstTouch(value: Record<string, string>): void {
  try {
    window.sessionStorage.setItem(FIRST_TOUCH_NAME, JSON.stringify(value));
  } catch {
    return;
  }
}

export function captureAttribution(): void {
  if (typeof window === "undefined" || !hasConsent()) return;
  const params = new URLSearchParams(window.location.search);
  const found: Record<string, string> = {};
  for (const key of ATTRIBUTION_KEYS) {
    const value = params.get(key);
    if (value) found[key] = value.slice(0, 190);
  }
  if (Object.keys(found).length === 0 || Object.keys(readFirstTouch()).length > 0) return;
  writeFirstTouch({ ...found, landing_url: (window.location.origin + window.location.pathname).slice(0, 500) });
}

export function attributionFields(): Record<string, string> {
  if (typeof window === "undefined" || !hasConsent()) return {};
  const params = new URLSearchParams(window.location.search);
  const current: Record<string, string> = {};
  for (const key of ATTRIBUTION_KEYS) {
    const value = params.get(key);
    if (value) current[key] = value.slice(0, 190);
  }
  const stored = readFirstTouch();
  const merged = { ...stored, ...current };
  if (Object.keys(merged).length > 0 && !merged.landing_url) {
    merged.landing_url = (window.location.origin + window.location.pathname).slice(0, 500);
  }
  return merged;
}

export function sendLead(fields: Record<string, unknown>): Promise<Response> {
  if (hasConsent() && window.Merez) {
    return window.Merez.lead(fields);
  }
  if (!MEREZ_INGEST_KEY) {
    return Promise.reject(new Error("missing ingest key"));
  }
  const body = JSON.stringify({
    site_key: MEREZ_INGEST_KEY,
    type: "contact",
    ...attributionFields(),
    url: window.location.origin + window.location.pathname,
    ...fields,
  });
  return fetch(`${MEREZ_API.replace(/\/$/, "")}/leads`, {
    method: "POST",
    headers: { "Content-Type": "text/plain;charset=UTF-8" },
    body,
    keepalive: true,
  });
}
