"use client";

import { useEffect, useState } from "react";
import AccountLogin from "@/components/AccountLogin";
import { MEREZ_API, PORTAL_PARTNER } from "@/lib/merez";
import { captured, classifyLogin, type LoginRoute } from "@/lib/client/entry";
import { createClient, type Client, type Invitation, type Outcome } from "@/lib/client/session";
import InvitationCard from "./Invitation";
import type { PanelTheme } from "@/lib/client/brand";
import Shell from "./Shell";
import "./panel.css";

const WATCH_MS = 200;

let finishing: Promise<Outcome> | null = null;

function ClientEntry({ theme, client, accountHome, message, closed, active, reached }: { theme: PanelTheme; client: Client | null; accountHome: string; message: string; closed: boolean; active: boolean; reached: boolean }) {
  const [busy, setBusy] = useState(false);
  const note = message || (closed && active ? "Tu sesión en esta dirección se cerró. Entra de nuevo; si no puedes, escribe a quien te atiende." : "");

  useEffect(() => {
    const restore = () => setBusy(false);
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);

  return (
    <Shell theme={theme} menu={null}>
      <div className="entry">
        {note ? (
          <p className="band" role="alert">
            <span>{note}</span>
          </p>
        ) : null}
        <h1>{active ? "Entra a tu cuenta" : reached ? "Sin panel activo" : "No pudimos cargar tu panel"}</h1>
        {active ? (
          <>
            <p className="mute">Confirmas quién eres en la Cuenta Inflinds y vuelves aquí.</p>
            <button
              type="button"
              className="act"
              disabled={busy || !client}
              onClick={() => {
                setBusy(true);
                void client?.entryUrl(accountHome).then((url) => window.location.assign(url));
              }}
            >
              Entrar
            </button>
          </>
        ) : reached ? (
          <p className="mute">Esta dirección no tiene un panel activo en este momento. Escribe a quien te atiende.</p>
        ) : (
          <>
            <p className="mute">No hubo respuesta. Espera un momento e inténtalo de nuevo.</p>
            <button type="button" className="act" onClick={() => window.location.reload()}>
              Intentar de nuevo
            </button>
          </>
        )}
      </div>
    </Shell>
  );
}

export default function LoginGate({ theme, address, active, reached, accountHome }: { theme: PanelTheme; address: boolean; active: boolean; reached: boolean; accountHome: string }) {
  const [route, setRoute] = useState<LoginRoute | null>(null);
  const [message, setMessage] = useState("");
  const [local, setLocal] = useState<Client | null>(null);
  const [closed, setClosed] = useState(false);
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
    const shut = new URLSearchParams(search).has("closed");
    queueMicrotask(() => {
      if (!alive) return;
      setLocal(client);
      setClosed(shut);
    });
    if (address && found === "sdk" && !shut && client.portalToken()) {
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
        if (outcome.kind === "ready" || (outcome.kind === "guest" && !address)) return window.location.replace("/account/");
        setMessage(("message" in outcome && outcome.message) || "No se completó el acceso.");
      });
    }
    queueMicrotask(() => {
      if (alive) setRoute(finishing ? "portal-return" : found);
    });
    return () => {
      alive = false;
    };
  }, [address]);

  useEffect(() => {
    if (route !== "sdk" || address) return;
    const timer = window.setInterval(() => {
      const host = document.querySelector<HTMLElement>(".account-root");
      if (!host || host.hasAttribute("data-popup")) return;
      if (host.shadowRoot?.querySelector('[data-screen="done"]')) {
        window.clearInterval(timer);
        window.location.replace("/account/");
      }
    }, WATCH_MS);
    return () => window.clearInterval(timer);
  }, [route, address]);

  if (route === "sdk" && !address)
    return (
      <>
        {closed ? (
          <p className="p-6 text-center font-bold text-ink" role="alert">
            Tu sesión terminó. Entra de nuevo.
          </p>
        ) : null}
        <AccountLogin />
      </>
    );

  if (invited) {
    return (
      <Shell theme={theme} menu={null}>
        <InvitationCard
          provider={theme.provider}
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

  if (address && (route === "sdk" || message)) {
    return <ClientEntry theme={theme} client={local} accountHome={accountHome} message={message} closed={closed} active={active} reached={reached} />;
  }

  if (address) {
    return (
      <Shell theme={theme} menu={null}>
        <p className="mute" role="status">
          Un momento…
        </p>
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
