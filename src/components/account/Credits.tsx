"use client";

import { useEffect, useState, type FormEvent } from "react";
import { groupEntries, readOpenTopUps, forgetTopUp, readCredits, readEntries, rememberTopUp, returningTopUp, topUpState, wompiAddress, type TopUp, type TopUpState } from "@/lib/client/credits";
import { formatDay, money } from "@/lib/client/rules";
import { ApiError } from "@/lib/client/session";
import { actionError, Loading, Modal, useResource, type PanelAccess } from "./parts";
import { Failed } from "./work-shared";

const POLL_MS = 4000;
const POLL_TRIES = 15;

const count = (value: number) => value.toLocaleString("es-CO");

const STATES: Record<TopUpState | "checking", string> = {
  checking: "Estamos confirmando tu recarga…",
  paid: "Recarga confirmada. Tu saldo ya está actualizado.",
  review: "Tu pago está en revisión. El saldo sube cuando se confirme.",
  waiting: "Todavía no vemos tu pago. Si ya pagaste, el saldo sube en unos minutos.",
  failed: "El pago no se completó. No se sumó saldo.",
};

function payProblem(access: PanelAccess, failure: unknown): string {
  const code = failure instanceof ApiError ? failure.data.code : "";
  if (code === "payment_unavailable") return "El pago en línea no está disponible ahora.";
  if (code === "not_payable") return "Esa recarga ya no se puede pagar aquí. Revisa los movimientos.";
  return actionError(access, failure);
}

function Returning({ access, base, siteId, onSettled }: { access: PanelAccess; base: string; siteId: number; onSettled: () => void }) {
  const [pending] = useState(() => {
    const kept = returningTopUp(window.localStorage);
    return kept && kept.siteId === siteId ? kept : null;
  });
  const [state, setState] = useState<TopUpState | "checking">("checking");
  const { client } = access;

  useEffect(() => {
    if (!pending) return;
    let alive = true;
    let timer = 0;
    let tries = 0;
    const check = async () => {
      tries += 1;
      let next: TopUpState = "waiting";
      try {
        const reply = await client.portal<{ top_up: TopUp }>(`${base}/credits/topups/${pending.id}`);
        next = topUpState(reply.top_up);
      } catch {
        next = "waiting";
      }
      if (!alive) return;
      if ((next === "waiting" || next === "failed") && tries < POLL_TRIES) {
        timer = window.setTimeout(() => void check(), POLL_MS);
        return;
      }
      forgetTopUp(window.localStorage);
      setState(next);
      onSettled();
    };
    void check();
    return () => {
      alive = false;
      window.clearTimeout(timer);
    };
  }, [client, base, pending, onSettled]);

  if (!pending) return null;
  return (
    <p className={state === "paid" ? "band good" : "band"} role="status">
      {STATES[state]}
    </p>
  );
}

export default function Credits({ access, base, siteId, onChanged }: { access: PanelAccess; base: string; siteId: number; onChanged: () => void }) {
  const found = useResource<unknown>(access, `${base}/credits`);
  const [page, setPage] = useState(1);
  const moves = useResource<unknown>(access, `${base}/credits/entries?page=${page}`);
  const [picked, setPicked] = useState<number | "other" | null>(null);
  const [other, setOther] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [stopping, setStopping] = useState(false);
  const opened = useResource<unknown>(access, `${base}/credits/topups/pending`);
  const [clashed, setClashed] = useState(false);
  const reloadFound = found.reload;
  const reloadMoves = moves.reload;
  const reloadOpen = opened.reload;
  const [settled] = useState(() => () => {
    reloadFound();
    reloadOpen();
    reloadMoves();
    onChanged();
  });

  useEffect(() => {
    const restore = () => setBusy(false);
    window.addEventListener("pageshow", restore);
    return () => window.removeEventListener("pageshow", restore);
  }, []);

  if (found.error) return <Failed error={found.error} retry={found.reload} />;
  const credits = readCredits(found.data);
  if (!credits) return found.data ? <p className="mute">No pudimos leer tu saldo.</p> : <Loading />;
  const chosen = picked ?? credits.presets[0]?.amount ?? "other";
  const amount = chosen === "other" ? Number(other) : chosen;
  const listed = readEntries(moves.data);
  const unfinished = readOpenTopUps(opened.data);
  const resumable = unfinished.find((row) => row.payable);
  const confirming = clashed || unfinished.some((row) => !row.payable);

  async function checkout(id: number) {
    const back = new URL(window.location.href);
    back.search = "?tab=payments";
    const reply = await access.client.portal<{ wompi: unknown }>(`${base}/credits/topups/${id}/checkout`, "POST", { return_url: back.href });
    const target = wompiAddress(reply.wompi);
    if (!target) throw new Error("No se pudo abrir el pago.");
    rememberTopUp(window.localStorage, id, siteId);
    window.location.assign(target);
  }

  async function open(job: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await job();
    } catch (failure) {
      if (failure instanceof ApiError && failure.data.code === "payment_in_progress") setClashed(true);
      else setError(payProblem(access, failure));
      setBusy(false);
    }
  }

  async function pay(event: FormEvent) {
    event.preventDefault();
    if (!credits || busy) return;
    if (!Number.isInteger(amount) || amount < credits.minimum) return setError(`El valor mínimo es ${money(credits.minimum)}.`);
    await open(async () => {
      const made = await access.client.portal<{ top_up: TopUp }>(`${base}/credits/topups`, "POST", { amount_cop: amount });
      await checkout(made.top_up.id);
    });
  }

  async function stop() {
    setStopping(false);
    setError("");
    try {
      await access.client.portal(`${base}/credits/auto-recharge`, "PUT", { enabled: false });
      found.reload();
    } catch (failure) {
      setError(actionError(access, failure));
    }
  }

  return (
    <div className="credits">
      <Returning access={access} base={base} siteId={siteId} onSettled={settled} />
      <p className="balance">
        <b className="num">{count(credits.balance)}</b>
        <span className="mute">créditos disponibles</span>
      </p>
      {confirming ? (
        <p className="band" role="status">
          Tu pago se está confirmando
        </p>
      ) : resumable ? (
        <div className="resume">
          <span>Recarga sin pagar{resumable.amount ? ` · ${money(resumable.amount)}` : ""}</span>
          <button type="button" className="act" disabled={busy} onClick={() => void open(() => checkout(resumable.id))}>
            Seguir con el pago
          </button>
        </div>
      ) : null}
      {confirming || (!opened.data && !opened.error) ? null : (
      <form className="form" onSubmit={(event) => void pay(event)} noValidate>
        {credits.presets.length > 4 ? (
          <label>
            Recargar
            <select value={String(chosen)} onChange={(event) => setPicked(event.target.value === "other" ? "other" : Number(event.target.value))}>
              {credits.presets.map((preset) => (
                <option key={preset.amount} value={preset.amount}>
                  {`${money(preset.amount)} · ${count(preset.credits)} créditos`}
                </option>
              ))}
              <option value="other">{`Otro valor, desde ${money(credits.minimum)}`}</option>
            </select>
          </label>
        ) : (
          <fieldset className="amounts">
            <legend>Recargar</legend>
            <div>
              {credits.presets.map((preset) => (
                <label key={preset.amount}>
                  <input type="radio" name="amount" checked={chosen === preset.amount} onChange={() => setPicked(preset.amount)} />
                  <span>
                    <b>{money(preset.amount)}</b>
                    <small>{count(preset.credits)} créditos</small>
                  </span>
                </label>
              ))}
              <label>
                <input type="radio" name="amount" checked={chosen === "other"} onChange={() => setPicked("other")} />
                <span>
                  <b>Otro valor</b>
                  <small>desde {money(credits.minimum)}</small>
                </span>
              </label>
            </div>
          </fieldset>
        )}
        {chosen === "other" ? (
          <label>
            Valor en pesos
            <input inputMode="numeric" autoComplete="off" value={other} onChange={(event) => setOther(event.target.value.replace(/\D/g, "").slice(0, 9))} />
            {credits.creditCop > 0 && amount > 0 ? <small className="mute">{count(Math.floor(amount / credits.creditCop))} créditos</small> : null}
          </label>
        ) : null}
        {error ? (
          <p className="error" role="alert">
            {error}
          </p>
        ) : null}
        <button type="submit" className={resumable ? "soft" : "act"} disabled={busy}>
          Pagar con Wompi
        </button>
      </form>
      )}
      {credits.auto.enabled ? (
        <section className="auto">
          <p>
            <b>Recarga automática activa</b>
            <span className="mute small">
              Cuando queden {count(credits.auto.threshold)} créditos recarga {count(credits.auto.credits)}
              {credits.auto.card ? ` con la tarjeta terminada en ${credits.auto.card}` : ""}.
            </span>
          </p>
          <button type="button" className="soft" onClick={() => setStopping(true)}>
            Apagar
          </button>
        </section>
      ) : null}
      <h3>Movimientos</h3>
      {moves.error ? <Failed error={moves.error} retry={moves.reload} /> : null}
      {!moves.data && !moves.error ? <Loading /> : null}
      {moves.data && listed.rows.length === 0 ? <p className="mute">Todavía no hay movimientos.</p> : null}
      {listed.rows.length > 0 ? (
        <ul className="cards">
          {groupEntries(listed.rows).map((row) => (
            <li className="row" key={row.id}>
              <div className="body">
                <b>{row.text}</b>
                <div className="mute small">{[row.at ? formatDay(row.at.slice(0, 10)) : "", row.times > 1 ? `${row.times} veces` : ""].filter(Boolean).join(" · ")}</div>
              </div>
              <div className="value">
                {row.credits > 0 ? "+" : ""}
                {count(row.credits)}
              </div>
            </li>
          ))}
        </ul>
      ) : null}
      {page > 1 || listed.more ? (
        <div className="links">
          {page > 1 ? (
            <button type="button" className="link" onClick={() => setPage(page - 1)}>
              Más recientes
            </button>
          ) : null}
          {listed.more ? (
            <button type="button" className="link" onClick={() => setPage(page + 1)}>
              Anteriores
            </button>
          ) : null}
        </div>
      ) : null}
      {stopping ? (
        <Modal title="Apagar recarga automática" onClose={() => setStopping(false)}>
          <p>Cuando se acabe el saldo, Merez se detiene hasta que recargues.</p>
          <div className="links">
            <button type="button" className="soft" onClick={() => void stop()}>
              Sí, apagar
            </button>
            <button type="button" className="link" onClick={() => setStopping(false)}>
              Dejarla
            </button>
          </div>
        </Modal>
      ) : null}
    </div>
  );
}
