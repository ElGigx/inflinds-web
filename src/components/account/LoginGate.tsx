"use client";

import { useEffect, useState } from "react";
import AccountLogin from "@/components/AccountLogin";
import { MEREZ_API, PORTAL_PARTNER } from "@/lib/merez";
import { captured, classifyLogin, type LoginRoute } from "@/lib/client/entry";
import { createClient, type Client, type Invitation, type Outcome } from "@/lib/client/session";
import InvitationCard from "./Invitation";
import { INFLINDS_THEME } from "@/lib/client/brand-inflinds";
import Shell from "./Shell";
import "./panel.css";

const WATCH_MS = 200;

let finishing: Promise<Outcome> | null = null;

export default function LoginGate() {
  const [route, setRoute] = useState<LoginRoute | null>(null);
  const [message, setMessage] = useState("");
  const [invited, setInvited] = useState<{ client: Client; invitation: Invitation } | null>(null);

  useEffect(() => {
    let alive = true;
    const search = window.location.search;
    const found = classifyLogin(search);
    const client = createClient({
      api: MEREZ_API.replace(/\/$/, ""),
      partner: PORTAL_PARTNER,
      origin: window.location.origin,
      fetch: window.fetch.bind(window),
      session: window.sessionStorage,
      local: window.localStorage,
    });

    if (found === "forward") {
      const entry = captured(search);
      client.keepEntry(entry.claim, entry.access);
      window.location.replace("/account/");
      return;
    }
    if (found === "portal-return") {
      finishing ??= client.finishReturn(search);
      window.history.replaceState(null, "", window.location.pathname);
    }
    if (finishing) {
      void finishing.then((outcome) => {
        if (!alive) return;
        if (outcome.kind === "invitation") return setInvited({ client, invitation: outcome });
        if (outcome.kind === "ready" || outcome.kind === "guest") return window.location.replace("/account/");
        setMessage("message" in outcome ? outcome.message : "No se completó el acceso.");
      });
    }
    queueMicrotask(() => {
      if (alive) setRoute(finishing ? "portal-return" : found);
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (route !== "sdk") return;
    const timer = window.setInterval(() => {
      const host = document.querySelector<HTMLElement>(".account-root");
      if (!host || host.hasAttribute("data-popup")) return;
      if (host.shadowRoot?.querySelector('[data-screen="done"]')) {
        window.clearInterval(timer);
        window.location.replace("/account/");
      }
    }, WATCH_MS);
    return () => window.clearInterval(timer);
  }, [route]);

  if (route === "sdk") return <AccountLogin />;

  if (invited) {
    return (
      <Shell theme={INFLINDS_THEME} menu={null}>
        <InvitationCard
          provider={INFLINDS_THEME.provider}
          key={invited.invitation.ticket}
          client={invited.client}
          invitation={invited.invitation}
          email=""
          resolve={(next) => {
            if (next.kind === "invitation") return setInvited({ client: invited.client, invitation: next });
            window.location.replace(next.kind === "signin" ? "/login/" : "/account/");
          }}
          logout={() => void invited.client.signOut().then(() => window.location.replace("/login/"))}
        />
      </Shell>
    );
  }

  if (message) {
    return (
      <div className="p-6 text-center text-ink" role="alert">
        <p>{message}</p>
        <a className="inline-flex min-h-11 items-center font-bold underline" href="/account/">
          Ir a mi cuenta
        </a>
      </div>
    );
  }

  return (
    <p className="p-6 text-center text-ink" role="status">
      Un momento…
    </p>
  );
}
