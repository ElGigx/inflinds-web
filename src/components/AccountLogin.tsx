"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { awaitHeadingFont } from "@/lib/account-fonts";
import { MEREZ_ACCOUNT_INTEGRITY, MEREZ_ACCOUNT_URL, MEREZ_API, TURNSTILE_SITE_KEY } from "@/lib/merez";

const WAIT_MS = 100;
const MAX_TRIES = 100;

interface AccountApi {
  mountAccount(root: HTMLElement, config: Record<string, unknown>): { destroy(): void };
}

declare global {
  interface Window {
    MerezAccount?: AccountApi;
  }
}

export default function AccountLogin() {
  const root = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let tries = 0;
    let handle: { destroy(): void } | null = null;
    const font = awaitHeadingFont();
    const timer = window.setInterval(() => {
      tries += 1;
      if (font.ready() && root.current && window.MerezAccount) {
        window.clearInterval(timer);
        handle = window.MerezAccount.mountAccount(root.current, {
          api: MEREZ_API,
          turnstileSiteKey: TURNSTILE_SITE_KEY || undefined,
          logoWhite: "/brand/logo-blanco.svg",
          termsUrl: "/terms/",
          privacyUrl: "/privacy/",
        });
      } else if (tries >= MAX_TRIES) {
        window.clearInterval(timer);
        setFailed(true);
      }
    }, WAIT_MS);
    return () => {
      window.clearInterval(timer);
      font.cancel();
      handle?.destroy();
    };
  }, []);

  return (
    <>
      <Script id="merez-account" src={MEREZ_ACCOUNT_URL} strategy="afterInteractive" integrity={MEREZ_ACCOUNT_INTEGRITY || undefined} crossOrigin="anonymous" />
      <div ref={root} className="account-root" />
      {failed ? (
        <p className="p-6 text-center text-ink" role="alert">
          No pudimos cargar la pantalla de entrada. Recarga la página en un momento.
        </p>
      ) : null}
    </>
  );
}
