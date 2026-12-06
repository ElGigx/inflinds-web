import accountScript from "./account-script.json";

export const MEREZ_API = process.env.NEXT_PUBLIC_MEREZ_API_URL ?? "https://api.merez.co/api/v1";

export const MEREZ_SDK_URL = process.env.NEXT_PUBLIC_MEREZ_SDK_URL ?? "https://cdn.merez.co/merez-1.14.0.js";

export const MEREZ_INGEST_KEY = process.env.NEXT_PUBLIC_MEREZ_INGEST_KEY ?? "";

export const PORTAL_PARTNER = process.env.NEXT_PUBLIC_MEREZ_PORTAL_PARTNER ?? "inflinds";

export const ACCOUNT_HOME = process.env.NEXT_PUBLIC_MEREZ_ACCOUNT_HOME ?? "https://inflinds.com";

export const MEREZ_ACCOUNT_URL = process.env.NEXT_PUBLIC_MEREZ_ACCOUNT_URL ?? accountScript.url;

export const MEREZ_ACCOUNT_INTEGRITY = process.env.NEXT_PUBLIC_MEREZ_ACCOUNT_INTEGRITY ?? (process.env.NEXT_PUBLIC_MEREZ_ACCOUNT_URL ? "" : accountScript.integrity);

export const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? "";
