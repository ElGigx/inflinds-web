"use client";

import { useState } from "react";
import Choice from "@/components/Choice";
import { cop } from "@/lib/format";
import { Field, Result, cardClass } from "./ui";

export default function IvaTool() {
  const [amount, setAmount] = useState(250000);
  const [rate, setRate] = useState(19);
  const [mode, setMode] = useState<"sumar" | "quitar">("sumar");

  const r = rate / 100;
  const base = mode === "sumar" ? amount : amount / (1 + r);
  const iva = base * r;
  const total = base + iva;

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_1fr]">
      <div className={`${cardClass} space-y-4`}>
        <div>
          <span className="text-sm font-bold text-ink">¿Qué tienes?</span>
          <Choice
            className="mt-2"
            label="¿Qué tienes?"
            value={mode}
            onChange={setMode}
            options={[
              { value: "sumar", label: "Monto sin IVA" },
              { value: "quitar", label: "Total con IVA" },
            ]}
          />
        </div>
        <Field label="Monto" value={amount} onChange={setAmount} step={1000} suffix="COP" />
        <Field label="Tarifa de IVA" value={rate} onChange={setRate} max={50} suffix="%" hint="19 % es la general en Colombia." />
      </div>

      <div className="space-y-4">
        <Result
          items={[
            { label: "Base gravable", value: cop(base) },
            { label: "IVA", value: cop(iva) },
            { label: "Total", value: cop(total), hi: true },
          ]}
          note="El IVA se calcula sobre la base, no sobre el total. Si la factura trae retenciones, esas van aparte."
        />
      </div>
    </div>
  );
}
