"use client";

import { useState, type FormEvent } from "react";
import type { Client, Invitation, Outcome } from "@/lib/client/session";
import { capitalized } from "@/lib/client/rules";

export default function InvitationCard({ client, invitation, provider, email, resolve, logout }: { provider: string; client: Client; invitation: Invitation; email: string; resolve: (outcome: Outcome) => void; logout: () => void }) {
  const { businesses } = invitation;
  const many = businesses.length > 1;
  const [chosen, setChosen] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function confirm(event: FormEvent) {
    event.preventDefault();
    const business = many ? chosen : (businesses[0]?.id ?? null);
    if (many && business === null) return setError("Elige el negocio que quieres conectar.");
    setBusy(true);
    setError("");
    const next = await client.acceptInvitation(invitation, business);
    if (next.kind === "down") {
      setError(next.message);
      setBusy(false);
      return;
    }
    resolve(next);
    setBusy(false);
  }

  return (
    <div className="list">
      <section className="next magenta">
        <div className="mute strong">Invitación</div>
        <h2>{capitalized(provider)} te invita</h2>
        {invitation.notice ? (
          <p className="band" role="status">
            {invitation.notice}
          </p>
        ) : null}
        <form className="form" onSubmit={(event) => void confirm(event)} noValidate>
          <dl className="facts">
            <div>
              <dt>Te invita</dt>
              <dd>{capitalized(provider)}, a su área de clientes</dd>
            </div>
            {email ? (
              <div>
                <dt>Tu cuenta</dt>
                <dd>{email}</dd>
              </div>
            ) : null}
            {many ? null : (
              <div>
                <dt>Negocio</dt>
                <dd>{businesses[0]?.name ?? "Se crea al confirmar"}</dd>
              </div>
            )}
          </dl>
          {many ? (
            <fieldset>
              <legend>¿Qué negocio conectas?</legend>
              <div className="choices">
                {businesses.map((business) => (
                  <label key={business.id} className="choice">
                    <input
                      type="radio"
                      name="business"
                      checked={chosen === business.id}
                      onChange={() => {
                        setChosen(business.id);
                        setError("");
                      }}
                    />
                    <span>{business.name}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          ) : null}
          {error ? (
            <p className="error" role="alert">
              {error}
            </p>
          ) : null}
          <button type="submit" className="act" disabled={busy}>
            Confirmar y entrar
          </button>
        </form>
      </section>
      <button type="button" className="link" onClick={logout}>
        Cerrar sesión
      </button>
    </div>
  );
}
