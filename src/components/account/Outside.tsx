"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { sendLead } from "@/lib/lead";
import { POLICY_VERSION } from "@/lib/policy";
import type { GuestReason } from "@/lib/client/session";
import { errorText } from "./parts";

export function Guest({ reason, name, email, draft, onLink }: { reason: GuestReason; name: string; email: string; draft: string; onLink: () => void }) {
  const [message, setMessage] = useState(draft);
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!message.trim()) return setError("Cuéntanos qué necesitas.");
    if (!consent) return setError("Acepta el tratamiento de datos para poder responderte.");
    setState("busy");
    setError("");
    try {
      const reply = await sendLead({ type: "contact", name, email, message: message.trim(), consent_granted: true, consent_policy_version: POLICY_VERSION });
      if (!reply.ok) throw new Error("send");
      setState("sent");
    } catch {
      setState("idle");
      setError(errorText(new Error("No pudimos enviarlo. Inténtalo de nuevo o escríbenos desde la página de contacto.")));
    }
  }

  return (
    <div className="list">
      <section className="next magenta">
        <div className="mute strong">{name ? `Hola, ${name.split(" ")[0]}` : "Hola"}</div>
        <h2>¿Qué necesitas?</h2>
        {state === "sent" ? (
          <p role="status">Recibido. Te escribimos a {email}.</p>
        ) : (
          <form className="form" onSubmit={(event) => void submit(event)} noValidate>
            <label>
              Cuéntanos el trabajo
              <textarea id="guest-message" value={message} rows={4} maxLength={4000} onChange={(event) => setMessage(event.target.value)} />
            </label>
            <label className="check">
              <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
              <span>Acepto que usen mis datos para responderme</span>
            </label>
            <a className="link" href="/privacy/" target="_blank" rel="noopener">
              Leer la política de datos
            </a>
            {error ? (
              <p className="error" role="alert">
                {error}
              </p>
            ) : null}
            <button type="submit" className="act" disabled={state === "busy"}>
              Enviar
            </button>
          </form>
        )}
      </section>
      <section>
        <div className="links">
          <Link className="link" href="/services/">
            Ver servicios
          </Link>
          <Link className="link" href="/pricing/">
            Ver precios
          </Link>
          <Link className="link" href="/contact/">
            Contacto
          </Link>
        </div>
        <p className="note">
          {reason === "declined"
            ? "No vinculaste tu cuenta. Cuando quieras hacerlo, vuelve a entrar."
            : reason === "not_client"
              ? "Esta cuenta todavía no tiene servicios con nosotros. Si ya eres cliente, entra con el correo que usas con nosotros."
              : "¿Ya eres cliente? Abre en este mismo navegador la invitación que te llegó al correo. Si no la encuentras, pídenos que la reenviemos."}
        </p>
        {reason === "declined" ? (
          <button type="button" className="link" onClick={onLink}>
            Vincular ahora
          </button>
        ) : null}
      </section>
    </div>
  );
}
