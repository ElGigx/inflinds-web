"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { TURNSTILE_SITE_KEY } from "@/lib/merez";
import { failureText, type Client } from "@/lib/client/session";

const TURNSTILE_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

interface Turnstile {
  render(target: HTMLElement, options: Record<string, unknown>): string;
  reset(id: string): void;
  remove(id: string): void;
}

function turnstile(): Turnstile | undefined {
  return (window as unknown as { turnstile?: Turnstile }).turnstile;
}

export default function VerifyEmail({ client, email, onDone }: { client: Client; email: string; onDone: () => void }) {
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const slot = useRef<HTMLDivElement>(null);
  const bot = useRef<{ id: string; token: string }>({ id: "", token: "" });

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) return;
    const holder = bot.current;
    const draw = () => {
      const api = turnstile();
      if (!api || !slot.current || holder.id !== "") return;
      holder.id = api.render(slot.current, {
        sitekey: TURNSTILE_SITE_KEY,
        action: "identity_verify",
        callback: (value: string) => {
          holder.token = value;
        },
        "expired-callback": () => {
          holder.token = "";
        },
      });
    };
    let script = document.querySelector<HTMLScriptElement>(`script[src="${TURNSTILE_SRC}"]`);
    if (!script) {
      script = document.createElement("script");
      script.src = TURNSTILE_SRC;
      script.async = true;
      document.head.append(script);
    }
    script.addEventListener("load", draw);
    draw();
    return () => {
      script.removeEventListener("load", draw);
      if (holder.id !== "") turnstile()?.remove(holder.id);
      holder.id = "";
      holder.token = "";
    };
  }, []);

  async function call(path: string, body: Record<string, string>) {
    setBusy(true);
    setError("");
    const res = await client.reply(`/identity/verification/${path}`, "POST", body, client.accountToken());
    setBusy(false);
    return res;
  }

  async function send() {
    if (TURNSTILE_SITE_KEY && bot.current.token === "") return setError("Confirma que no eres un robot y vuelve a intentarlo.");
    const res = await call("send", TURNSTILE_SITE_KEY ? { "cf-turnstile-response": bot.current.token } : {});
    bot.current.token = "";
    if (bot.current.id !== "") turnstile()?.reset(bot.current.id);
    if (res.status !== 202) return setError(failureText(res.status, res.data));
    setSent(true);
  }

  async function confirm(event: FormEvent) {
    event.preventDefault();
    if (!/^\d{6}$/.test(code.trim())) return setError("Escribe los 6 dígitos del código.");
    const res = await call("confirm", { code: code.trim() });
    if (res.status !== 200) return setError(failureText(res.status, res.data));
    if (typeof res.data.token === "string") client.keepAccount(res.data.token);
    onDone();
  }

  return (
    <section className="next magenta verify">
      <h2>Confirma tu correo</h2>
      <p className="mute">{sent ? `Te enviamos un código de 6 dígitos a ${email || "tu correo"}.` : `Te enviamos un código a ${email || "tu correo"} para confirmarlo.`}</p>
      <form className="form" onSubmit={(event) => void confirm(event)} noValidate>
        {sent ? (
          <label>
            Código de 6 dígitos
            <input value={code} inputMode="numeric" autoComplete="one-time-code" maxLength={6} onChange={(event) => setCode(event.target.value)} />
          </label>
        ) : null}
        <div ref={slot} />
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="acts">
          {sent ? (
            <>
              <button type="button" className="link" disabled={busy} onClick={() => void send()}>
                Enviar otro
              </button>
              <button type="submit" className="act" disabled={busy}>
                Confirmar
              </button>
            </>
          ) : (
            <button type="button" className="act" disabled={busy} onClick={() => void send()}>
              Enviar código
            </button>
          )}
        </div>
      </form>
    </section>
  );
}
