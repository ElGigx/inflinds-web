"use client";

import { useState } from "react";
import Choice from "@/components/Choice";
import { PrimaryButton } from "@/components/ui";
import { cop } from "@/lib/format";
import { VOLUME_MAILBOXES, type ServiceRates } from "@/lib/service-rates";

const MAX_MAILBOXES = 200;

const UNKNOWN = "Consultar valor";

type Domain = "com" | "co" | "none";

type Line = { label: string; value: number | null };

const stepClass =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-field-border bg-paper text-xl font-bold text-ink transition-colors hover:border-action focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-action disabled:cursor-default disabled:opacity-40";

function detail(value: number | null) {
  return value === null ? "Consultar" : cop(value);
}

export default function ServiceRatesCalculator({ rates }: { rates: ServiceRates }) {
  const [hosting, setHosting] = useState<"yes" | "no">("yes");
  const [domain, setDomain] = useState<Domain>("com");
  const [count, setCount] = useState("1");

  const mailboxes = Math.min(MAX_MAILBOXES, Math.max(0, Math.floor(Number(count)) || 0));
  const unit = mailboxes >= VOLUME_MAILBOXES ? rates.mailboxVolume : rates.mailbox;

  const lines: Line[] = [];
  if (hosting === "yes") lines.push({ label: "Alojamiento web", value: rates.hosting });
  if (domain !== "none") lines.push({ label: `Dominio .${domain}`, value: rates[domain] });
  if (mailboxes > 0) {
    lines.push({
      label: `${mailboxes} ${mailboxes === 1 ? "buzón" : "buzones"} de 15 GB${unit === null ? "" : ` × ${cop(unit)}`}`,
      value: unit === null ? null : unit * mailboxes,
    });
  }

  const total = lines.some((line) => line.value === null) ? null : lines.reduce((sum, line) => sum + (line.value ?? 0), 0);

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <div className="choice-scope flex min-w-0 flex-col gap-6 rounded-3xl border border-line bg-white p-5 sm:p-7">
        <div className="min-w-0">
          <p className="mb-2 text-sm font-bold text-ink">Alojamiento web</p>
          <Choice
            label="Alojamiento web"
            value={hosting}
            onChange={setHosting}
            options={[
              { value: "yes", label: "Incluir", detail: detail(rates.hosting) },
              { value: "no", label: "Sin él" },
            ]}
          />
        </div>
        <div className="min-w-0">
          <p className="mb-2 text-sm font-bold text-ink">Dominio</p>
          <Choice<Domain>
            label="Dominio"
            value={domain}
            onChange={setDomain}
            options={[
              { value: "com", label: ".com", detail: detail(rates.com) },
              { value: "co", label: ".co", detail: detail(rates.co) },
              { value: "none", label: "Ninguno" },
            ]}
          />
        </div>
        <div>
          <label htmlFor="mailbox-count" className="mb-2 block text-sm font-bold text-ink">
            Buzones de 15 GB
          </label>
          <div className="flex items-center gap-2">
            <button type="button" className={stepClass} aria-label="Quitar un buzón" disabled={mailboxes === 0} onClick={() => setCount(String(mailboxes - 1))}>
              −
            </button>
            <input
              id="mailbox-count"
              className="field h-11 !w-20 text-center"
              type="number"
              inputMode="numeric"
              min={0}
              max={MAX_MAILBOXES}
              value={count}
              onChange={(event) => setCount(event.target.value)}
              onBlur={() => setCount(String(mailboxes))}
              aria-describedby="mailbox-rule"
            />
            <button type="button" className={stepClass} aria-label="Agregar un buzón" disabled={mailboxes === MAX_MAILBOXES} onClick={() => setCount(String(mailboxes + 1))}>
              +
            </button>
          </div>
          <p id="mailbox-rule" className="mt-2 text-sm text-slate">
            Desde {VOLUME_MAILBOXES} buzones cambia el valor de todos.
          </p>
        </div>
      </div>

      <div className="flex min-w-0 flex-col rounded-3xl bg-night p-5 text-white sm:p-7">
        <div aria-live="polite" aria-atomic="true" className="flex-1">
          <ul className="divide-y divide-white/10">
            {lines.map((line) => (
              <li key={line.label} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 text-sm first:pt-0">
                <span className="text-fog-300">{line.label}</span>
                <span className="whitespace-nowrap font-bold tabular-nums">{line.value === null ? UNKNOWN : cop(line.value)}</span>
              </li>
            ))}
          </ul>
          <p className={`text-sm font-bold text-fog-300 ${lines.length ? "mt-5 border-t border-white/20 pt-5" : ""}`}>Total al año</p>
          <p data-total className="mt-1 font-display text-3xl font-extrabold leading-tight tabular-nums sm:text-4xl">
            {lines.length === 0 ? "Elige un servicio" : total === null ? UNKNOWN : cop(total)}
          </p>
        </div>
        <PrimaryButton href="/contact/" className="mt-7 w-full">
          Pedir estos servicios
        </PrimaryButton>
        <p className="mt-3 text-sm text-fog-400">En el mensaje, cuéntanos qué dominio y cuántos buzones necesitas.</p>
      </div>
    </div>
  );
}
