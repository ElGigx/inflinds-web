"use client";

import { useState, type FormEvent } from "react";
import { abilityLine, invitationText, readTeam, type Member } from "@/lib/client/team";
import { actionError, Icon, Loading, Modal, useResource, type PanelAccess } from "./parts";
import ViewHead from "./ViewHead";
import { Failed } from "./work-shared";

export default function Team({ access, base, onBack }: { access: PanelAccess; base: string; onBack?: () => void }) {
  const found = useResource<unknown>(access, `${base}/team`);
  const [inviting, setInviting] = useState(false);
  const [leaving, setLeaving] = useState<Member | null>(null);
  const [chosen, setChosen] = useState<Member | null>(null);
  const [profile, setProfile] = useState("");
  const [changing, setChanging] = useState<Member | null>(null);
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  if (found.error) return <Failed error={found.error} retry={found.reload} />;
  const team = readTeam(found.data);
  if (!team) return <Loading />;

  async function run(work: () => Promise<unknown>, done: string): Promise<boolean> {
    setBusy(true);
    setResult(null);
    try {
      await work();
      setResult({ ok: true, text: done });
      found.reload();
      return true;
    } catch (failure) {
      setResult({ ok: false, text: actionError(access, failure) });
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function invite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get("name") ?? "").trim();
    const email = String(fields.get("email") ?? "").trim();
    if (!name || !email.includes("@")) return setResult({ ok: false, text: "Escribe el nombre y el correo." });
    if (!profile) return setResult({ ok: false, text: "Elige qué podrá hacer." });
    if (await run(() => access.client.portal(`${base}/team`, "POST", { name, email, profile }), `Invitación enviada a ${email}.`)) {
      setInviting(false);
      setProfile("");
    }
  }

  return (
    <div className="list team">
      <section>
        <ViewHead title="Equipo" onBack={onBack} />
        {team.limit !== null ? (
          <p className="mute small">
            {team.used} de {team.limit} puestos
          </p>
        ) : null}
        {result ? (
          <p className={result.ok ? "ok" : "error"} role={result.ok ? "status" : "alert"}>
            {result.text}
          </p>
        ) : null}
        {team.members.length === 0 ? (
          <p className="mute">Todavía no has invitado a nadie.</p>
        ) : (
          <ul className="cards">
            {team.members.map((member) => (
              <li className="row" key={member.id}>
                <button
                  type="button"
                  className="body open"
                  aria-haspopup="dialog"
                  disabled={busy}
                  onClick={(event) => {
                    event.currentTarget.focus();
                    setChosen(member);
                  }}
                >
                  <span className="clip">
                    <b>{member.name}</b>
                    {member.invitation ? <span className="small strong"> · {invitationText(member.invitation)}</span> : null}
                  </span>
                  <span className="mute small clip">{[member.role, member.email].filter(Boolean).join(" · ")}</span>
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`Opciones de ${member.name}`}
                  aria-haspopup="dialog"
                  disabled={busy}
                  onClick={(event) => {
                    event.currentTarget.focus();
                    setChosen(member);
                  }}
                >
                  <Icon name="dots" />
                </button>
              </li>
            ))}
          </ul>
        )}
        {!team.invite ? <p className="band">{team.reason || "Ahora no puedes invitar."}</p> : null}
        {team.invite && !inviting ? (
          <button type="button" className="act" onClick={() => setInviting(true)}>
            Invitar persona
          </button>
        ) : null}
        {team.invite && inviting ? (
          <form className="form" onSubmit={(event) => void invite(event)} noValidate>
            <label>
              Nombre
              <input name="name" maxLength={255} autoComplete="off" required />
            </label>
            <label>
              Correo
              <input name="email" type="email" maxLength={191} autoComplete="off" required />
            </label>
            <fieldset className="amounts">
              <legend>Qué podrá hacer</legend>
              {team.profiles.map((option) => (
                <button type="button" key={option.key} aria-pressed={profile === option.key} onClick={() => setProfile(option.key)}>
                  <b>{option.label}</b>
                </button>
              ))}
            </fieldset>
            <div className="links">
              <button type="submit" className="act" disabled={busy}>
                Enviar invitación
              </button>
              <button type="button" className="link" onClick={() => setInviting(false)}>
                Cancelar
              </button>
            </div>
          </form>
        ) : null}
      </section>
      {chosen ? (
        <Modal title={chosen.name} anchored onClose={() => setChosen(null)}>
          <p className="mute small">{chosen.role || "Permisos a la medida"}</p>
          <ul className="can-list">
            {chosen.abilities.length ? chosen.abilities.map((ability) => <li key={ability.label}>{abilityLine(ability)}</li>) : <li>No ve ninguna parte de este panel.</li>}
          </ul>
          <ul className="choose">
            {team.change && team.profiles.length ? (
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setNext(chosen.profile);
                    setChanging(chosen);
                    setChosen(null);
                  }}
                >
                  <span>Cambiar permisos</span>
                </button>
              </li>
            ) : null}
            {chosen.invitation ? (
              <li>
                <button
                  type="button"
                  onClick={() => {
                    const member = chosen;
                    setChosen(null);
                    void run(() => access.client.portal(`${base}/team/${member.id}/invitation`, "POST"), `Invitación reenviada a ${member.email}.`);
                  }}
                >
                  <span>Reenviar invitación</span>
                </button>
              </li>
            ) : null}
            <li>
              <button
                type="button"
                onClick={() => {
                  setLeaving(chosen);
                  setChosen(null);
                }}
              >
                <span>Quitar del equipo</span>
              </button>
            </li>
          </ul>
        </Modal>
      ) : null}
      {changing ? (
        <Modal title={`Permisos de ${changing.name}`} onClose={() => setChanging(null)}>
          <form
            className="form"
            onSubmit={(event) => {
              event.preventDefault();
              const member = changing;
              setChanging(null);
              void run(() => access.client.portal(`${base}/team/${member.id}`, "PATCH", { profile: next }), `Permisos de ${member.name} actualizados.`);
            }}
          >
            <p className="mute small">Hoy tiene: {changing.role || "permisos a la medida"}</p>
            <fieldset className="profile-options">
              <legend className="sr">Qué podrá hacer</legend>
              {team.profiles.map((option) => (
                <label key={option.key}>
                  <input type="radio" name="profile" value={option.key} checked={next === option.key} onChange={() => setNext(option.key)} />
                  <span>
                    <b>{option.key === changing.profile ? `${option.label} · la de hoy` : option.label}</b>
                    <span className="small">{option.abilities.map(abilityLine).join(" · ")}</span>
                  </span>
                </label>
              ))}
            </fieldset>
            <div className="links">
              <button type="submit" className="act" disabled={busy || !next || next === changing.profile}>
                Guardar permisos
              </button>
              <button type="button" className="link" onClick={() => setChanging(null)}>
                Cancelar
              </button>
            </div>
          </form>
        </Modal>
      ) : null}
      {leaving ? (
        <Modal title="Quitar del equipo" onClose={() => setLeaving(null)}>
          <p>{leaving.name} dejará de entrar a este negocio.</p>
          <div className="links">
            <button
              type="button"
              className="soft"
              onClick={() => {
                const member = leaving;
                setLeaving(null);
                void run(() => access.client.portal(`${base}/team/${member.id}`, "DELETE"), `${member.name} ya no está en el equipo.`);
              }}
            >
              Sí, quitar
            </button>
            <button type="button" className="link" onClick={() => setLeaving(null)}>
              Cancelar
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
