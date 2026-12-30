import type { Metadata } from "next";
import Link from "next/link";
import HostingRates from "@/components/HostingRates";
import { Container, Eyebrow } from "@/components/ui";

export const metadata: Metadata = {
  title: "Alojamiento, dominios y buzones",
  description: "Tarifas de renovación anual de Inflinds para alojamiento web, dominios .com y .co y buzones de correo de 15 GB, en pesos colombianos.",
};

export default function HostingRatesPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-night text-white">
        <div className="absolute inset-0 hero-glow-night" aria-hidden="true" />
        <Container className="relative py-12 sm:py-16">
          <Eyebrow tone="dark">Renovación anual</Eyebrow>
          <h1 className="mt-4 max-w-2xl font-display text-3xl font-extrabold leading-[1.1] tracking-tight sm:text-5xl">
            Alojamiento, dominios y buzones
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-fog-300">
            Son renovaciones anuales: cada servicio se paga por un año, en pesos colombianos. El precio publicado es el total.
          </p>
        </Container>
      </section>

      <HostingRates />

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
                <li>
                  Mantenimiento del sitio: tiene su propio plan, en{" "}
                  <Link href="/pricing/" className="font-bold text-ink underline underline-offset-4">
                    Precios
                  </Link>
                  .
                </li>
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
