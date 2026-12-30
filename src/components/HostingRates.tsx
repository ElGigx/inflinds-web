"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import ServiceRatesCalculator from "@/components/ServiceRatesCalculator";
import { Container } from "@/components/ui";
import { allProducts } from "@/lib/catalog";
import { cop } from "@/lib/format";
import { emptyRates, ratesFrom, VOLUME_MAILBOXES } from "@/lib/service-rates";

function Rate({ name, value }: { name: string; value: number | null }) {
  return (
    <li className="flex flex-col gap-1 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <span className="text-ink">{name}</span>
      {value === null ? (
        <Link href="/contact/" className="link-text self-start sm:self-auto" aria-label={`Se cotiza: ${name}`}>
          Se cotiza
        </Link>
      ) : (
        <span className="sm:text-right">
          <span className="block">
            <span className="whitespace-nowrap font-display text-2xl font-extrabold tabular-nums text-ink">{cop(value)}</span>{" "}
            <span className="text-sm text-muted">al año</span>
          </span>
          <span className="block text-sm text-muted">Equivale al mes: {cop(value / 12)}</span>
        </span>
      )}
    </li>
  );
}

export default function HostingRates() {
  const [rates, setRates] = useState(emptyRates);

  useEffect(() => {
    let live = true;
    void allProducts().then((products) => {
      if (live) setRates(ratesFrom(products));
    });
    return () => {
      live = false;
    };
  }, []);

  return (
    <>
      <section className="py-12 sm:py-16">
        <Container>
          <div className="divide-y divide-line rounded-3xl border border-line bg-white px-5 sm:px-7">
            <div className="grid gap-4 py-6 sm:py-7 md:grid-cols-[14rem_1fr] md:gap-8">
              <h2 className="font-display text-xl font-extrabold text-ink">Alojamiento</h2>
              <ul>
                <Rate name="Alojamiento web" value={rates.hosting} />
              </ul>
            </div>
            <div className="grid gap-4 py-6 sm:py-7 md:grid-cols-[14rem_1fr] md:gap-8">
              <h2 className="font-display text-xl font-extrabold text-ink">Dominios</h2>
              <ul className="divide-y divide-line">
                <Rate name="Dominio .com" value={rates.com} />
                <Rate name="Dominio .co" value={rates.co} />
              </ul>
            </div>
            <div className="grid gap-4 py-6 sm:py-7 md:grid-cols-[14rem_1fr] md:gap-8">
              <h2 className="font-display text-xl font-extrabold text-ink">Buzones de 15 GB</h2>
              <ul className="divide-y divide-line">
                <Rate name={`De 1 a ${VOLUME_MAILBOXES - 1} buzones, cada uno`} value={rates.mailbox} />
                <Rate name={`Desde ${VOLUME_MAILBOXES} buzones, cada uno`} value={rates.mailboxVolume} />
              </ul>
            </div>
          </div>
        </Container>
      </section>

      <section className="pb-12 sm:pb-16">
        <Container>
          <h2 className="mb-6 font-display text-3xl font-extrabold leading-tight text-ink">Calcula tu año</h2>
          <ServiceRatesCalculator rates={rates} />
        </Container>
      </section>
    </>
  );
}
