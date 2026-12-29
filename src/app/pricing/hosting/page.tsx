import type { Metadata } from "next";
import Link from "next/link";
import ServiceRatesCalculator from "@/components/ServiceRatesCalculator";
import { Container, Eyebrow } from "@/components/ui";
import { cop } from "@/lib/format";
import { serviceRates } from "@/lib/service-rates";
import { VOLUME_MAILBOXES } from "@/lib/service-selection";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Alojamiento, dominios y buzones",
  description: "Tarifas anuales 2027 de Inflinds para alojamiento web, dominios .com y .co y buzones de correo de 15 GB, en pesos colombianos.",
};

function Rate({ name, value }: { name: string; value: number | null }) {
  return (
    <li className="flex flex-col gap-1 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-baseline sm:justify-between sm:gap-6">
      <span className="text-ink">{name}</span>
      {value === null ? (
        <Link href="/contact/" className="link-text self-start sm:self-auto" aria-label={`Consultar valor: ${name}`}>
          Consultar valor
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

export default async function HostingRatesPage() {
  const rates = await serviceRates();

  return (
    <>
      <section className="relative overflow-hidden bg-night text-white">
        <div className="absolute inset-0 hero-glow-night" aria-hidden="true" />
        <Container className="relative py-12 sm:py-16">
          <Eyebrow tone="dark">Tarifas 2027</Eyebrow>
          <h1 className="mt-4 max-w-2xl font-display text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
            Alojamiento, dominios y buzones
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-fog-300">
            Tarifas anuales de 2027, vigentes desde el 1 de enero de 2027, en pesos colombianos. El precio publicado es el total.
          </p>
        </Container>
      </section>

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
                <Rate name="Un buzón" value={rates.mailbox} />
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

      <section className="pb-12 sm:pb-16">
        <Container>
          <div className="grid gap-8 rounded-3xl border border-line bg-paper-soft p-5 sm:p-7 md:grid-cols-2">
            <div>
              <h2 className="font-display text-xl font-extrabold text-ink">Qué incluye</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate">
                <li>El servicio elegido durante un año.</li>
                <li>Con el alojamiento, el certificado de seguridad del sitio, sin cobro aparte.</li>
                <li>Las tarifas se aplican al renovar: lo que ya pagaste no se vuelve a cobrar.</li>
              </ul>
            </div>
            <div>
              <h2 className="font-display text-xl font-extrabold text-ink">Qué no incluye</h2>
              <ul className="mt-4 list-disc space-y-2 pl-5 text-sm leading-relaxed text-slate">
                <li>Buzones con más de 15 GB: se cotiza.</li>
                <li>Páginas nuevas para tu sitio: se suman aparte.</li>
                <li>Mantenimiento del sitio: cada plan se cotiza aparte.</li>
              </ul>
              <Link href="/pricing/" className="link-text mt-2">
                Ver planes y precios
              </Link>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
