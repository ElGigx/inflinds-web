"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";
import { awaitHeadingFont } from "@/lib/account-fonts";
import { MEREZ_ACCOUNT_INTEGRITY, MEREZ_ACCOUNT_URL, MEREZ_API } from "@/lib/merez";

const WAIT_MS = 100;
const MAX_TRIES = 100;

interface AccountPageApi {
  mountAccountPage(root: HTMLElement, config: Record<string, unknown>): { destroy(): void };
}

export default function AccountPageMount() {
  const root = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const finishing = (params.has("code") || params.has("error")) && (params.has("request") || !params.has("state")) && !params.has("google_error");
    if (finishing) {
      window.location.replace("/login/" + window.location.search);
      return;
    }
    let tries = 0;
    let handle: { destroy(): void } | null = null;
    const font = awaitHeadingFont();
    const timer = window.setInterval(() => {
      tries += 1;
      const api = (window as unknown as { MerezAccount?: AccountPageApi }).MerezAccount;
      if (font.ready() && root.current && api?.mountAccountPage) {
        window.clearInterval(timer);
        handle = api.mountAccountPage(root.current, {
          api: MEREZ_API,
          logoWhite: "/brand/logo-blanco.svg",
          loginUrl: "/login/",
          portalUrl: "/login/?portal=1",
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
          No pudimos cargar tu cuenta. Recarga la página en un momento.
        </p>
      ) : null}
    </>
  );
}
