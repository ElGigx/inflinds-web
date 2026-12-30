"use client";

import Script from "next/script";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { MEREZ_ACCOUNT_INTEGRITY, MEREZ_ACCOUNT_URL, MEREZ_API } from "@/lib/merez";
import type { AccountSection } from "@/lib/client/entry";
import { actionError, Loading, type PanelAccess } from "./parts";
import Team from "./Team";

const WAIT_MS = 100;
const MAX_TRIES = 100;

const EMBED = `
.site-header,.hero-glow,.tabbar,[data-row="portal"]{display:none!important}
.inf{min-height:0!important;background:none!important;display:block!important}
.hero{min-height:0!important;padding:0!important;background:none!important;display:block!important}
.container{width:100%!important;max-width:none!important;padding-left:0!important;padding-right:0!important;margin:0!important}
.page-head{margin:0 0 12px!important}
[data-brand="inflinds"]{color-scheme:light;--bg:var(--cp-bg)!important;--surface:var(--cp-surface)!important;--ink:var(--cp-ink)!important;--muted:var(--cp-muted)!important;--rule:var(--cp-rule)!important;--rule-strong:var(--cp-rule-strong)!important;--brand:var(--cp-brand-text)!important;--on-brand:var(--cp-on-brand)!important;--highlight:var(--cp-highlight)!important;--data-warm:var(--cp-warm)!important;--ok:var(--cp-account-ok)!important;--bad:var(--cp-account-bad)!important;--wash:var(--cp-wash)!important;--tile-mix:10%!important;--display:var(--cp-account-display,var(--font-raleway,"Raleway"),system-ui,sans-serif)!important;--body:var(--cp-account-body,var(--font-lato,"Lato"),system-ui,sans-serif)!important;--radius-card:var(--cp-account-card,16px)!important;--radius-control:var(--cp-account-control,12px)!important}
`;

interface AccountPageApi {
  mountAccountPage(root: HTMLElement, config: Record<string, unknown>): { destroy(): void };
}

function Embedded({ section }: { section: AccountSection }) {
  const root = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let tries = 0;
    let handle: { destroy(): void } | null = null;
    const timer = window.setInterval(() => {
      tries += 1;
      const api = (window as unknown as { MerezAccount?: AccountPageApi }).MerezAccount;
      const host = root.current;
      if (host && api?.mountAccountPage) {
        window.clearInterval(timer);
        const shadow = host.shadowRoot ?? host.attachShadow({ mode: "open" });
        const sheet = new CSSStyleSheet();
        sheet.replaceSync(EMBED);
        shadow.adoptedStyleSheets = [sheet];
        handle = api.mountAccountPage(host, { api: MEREZ_API, logoWhite: "/brand/logo-blanco.svg", loginUrl: "/login/" });
      } else if (tries >= MAX_TRIES) {
        window.clearInterval(timer);
        setFailed(true);
      }
    }, WAIT_MS);
    return () => {
      window.clearInterval(timer);
      handle?.destroy();
    };
  }, []);

  useEffect(() => {
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      const tab = root.current?.shadowRoot?.querySelector<HTMLButtonElement>(`#tab-${section}`);
      if (tab) {
        if (tab.getAttribute("aria-selected") !== "true") tab.click();
        window.clearInterval(timer);
      } else if (tries >= MAX_TRIES) {
        window.clearInterval(timer);
      }
    }, WAIT_MS);
    return () => window.clearInterval(timer);
  }, [section]);

  return (
    <>
      <Script id="merez-account" src={MEREZ_ACCOUNT_URL} strategy="afterInteractive" integrity={MEREZ_ACCOUNT_INTEGRITY || undefined} crossOrigin="anonymous" />
      <div ref={root} className="account-root" />
      {failed ? <p role="alert">No pudimos cargar tu cuenta. Recarga la página en un momento.</p> : <noscript><Loading /></noscript>}
    </>
  );
}

function PortalPassword({ access }: { access: PanelAccess }) {
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    setBusy(true);
    setResult(null);
    try {
      await access.client.portal("/password", "POST", { password: data.get("password"), password_confirmation: data.get("confirm"), current_password: data.get("current") || undefined });
      form.reset();
      setResult({ ok: true, text: "Listo. Ya puedes entrar con tu correo y esta contraseña." });
    } catch (failure) {
      setResult({ ok: false, text: actionError(access, failure) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="form" onSubmit={(event) => void submit(event)}>
      <label>
        Contraseña actual (si ya tienes una)
        <input type="password" name="current" autoComplete="current-password" />
      </label>
      <label>
        Contraseña nueva
        <input type="password" name="password" autoComplete="new-password" minLength={8} required />
      </label>
      <label>
        Repítela
        <input type="password" name="confirm" autoComplete="new-password" minLength={8} required />
      </label>
      {result ? (
        <p className={result.ok ? "ok" : "error"} role={result.ok ? "status" : "alert"}>
          {result.text}
        </p>
      ) : null}
      <button type="submit" className="soft" disabled={busy}>
        Guardar contraseña
      </button>
    </form>
  );
}

export default function AccountArea({ access, section, signedIn, email, central, team, onBack }: { access: PanelAccess; section: AccountSection; signedIn: boolean; email: string; central: string | null; team: string | null; onBack?: () => void }) {
  if (section === "team") return team ? <Team onBack={onBack} access={access} base={team} /> : <Loading />;
  if (signedIn) return <Embedded section={section} />;

  if (central) {
    return (
      <div className="list">
        <section>
          <h2>Tu cuenta</h2>
          <p className="mute">Aquí solo ves tu negocio. Tu perfil, contraseña y sesiones se cambian en la Cuenta Inflinds.</p>
          <a className="link" href={`${central.replace(/\/$/, "")}/account/?tab=security`}>
            Ir a mi Cuenta Inflinds
          </a>
        </section>
      </div>
    );
  }

  return (
    <div className="list">
      <section>
        <h2>Tu cuenta</h2>
        <p className="mute">Entraste con un enlace para {email}. Para cambiar tu perfil y ver tus sesiones, entra con tu cuenta Inflinds.</p>
        <a className="link" href="/login/">
          Entrar con mi cuenta
        </a>
      </section>
      <section>
        <h2>Crear o cambiar contraseña</h2>
        <PortalPassword access={access} />
      </section>
    </div>
  );
}
