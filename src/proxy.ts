import { NextRequest, NextResponse } from "next/server";
import accountScript from "@/lib/account-script.json";
import { MEDIA_ORIGIN } from "@/lib/client/brand";
import { ownHost } from "@/lib/client/brand-inflinds";
import { ACCOUNT_HOME } from "@/lib/merez";

const TURNSTILE = "https://challenges.cloudflare.com";

function origin(value: string | undefined, fallback: string): string {
  try {
    return new URL(value ?? fallback).origin;
  } catch {
    return new URL(fallback).origin;
  }
}

const PANEL_PATHS = /^\/(login|account|auth\/google\/done)(\/|$)/;

export function proxy(request: NextRequest) {
  if (!PANEL_PATHS.test(request.nextUrl.pathname)) {
    if (ownHost(request.headers.get("host") ?? "", ACCOUNT_HOME)) return NextResponse.next();
    return NextResponse.redirect(new URL("/login/", `${request.headers.get("x-forwarded-proto") ?? "https"}://${request.headers.get("host")}`), 307);
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const dev = process.env.NODE_ENV === "development";
  const api = origin(process.env.NEXT_PUBLIC_MEREZ_API_URL, "https://api.merez.co");
  const script = process.env.NEXT_PUBLIC_MEREZ_ACCOUNT_URL ?? accountScript.url;
  const integrity = process.env.NEXT_PUBLIC_MEREZ_ACCOUNT_INTEGRITY ?? (process.env.NEXT_PUBLIC_MEREZ_ACCOUNT_URL ? "" : accountScript.integrity);
  const sources = ["'self'", `'nonce-${nonce}'`, "'strict-dynamic'"];
  if (!script.startsWith("/")) sources.push(script);
  if (integrity !== "") sources.push(`'${integrity}'`);
  if (dev) sources.push("'unsafe-eval'");

  const policy = [
    "default-src 'self'",
    `script-src ${sources.join(" ")}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob: ${MEDIA_ORIGIN}`,
    "font-src 'self' data:",
    `connect-src 'self' ${api} ${TURNSTILE}${dev ? " ws: http://127.0.0.1:* http://localhost:*" : ""}`,
    `frame-src blob: ${TURNSTILE}`,
    "object-src 'none'",
    "base-uri 'none'",
    `form-action 'self' ${api} https://accounts.google.com`,
    "frame-ancestors 'none'",
  ].join("; ");

  const headers = new Headers(request.headers);
  headers.set("x-nonce", nonce);
  headers.set("Content-Security-Policy", policy);

  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", policy);
  response.headers.set("Referrer-Policy", "no-referrer");

  return response;
}

export const config = {
  matcher: ["/login/:path*", "/account/:path*", "/auth/google/done/:path*", { source: "/((?!_next/|.*\\.[a-zA-Z0-9]+$).*)", missing: [{ type: "host", value: "inflinds.com" }, { type: "host", value: "www.inflinds.com" }] }],
};
