import Link from "next/link";
import { Container } from "./ui";

export default function PricingNote() {
  return (
    <section aria-label="Precios" className="border-t border-line">
      <Container className="flex flex-wrap items-center justify-between gap-3 py-6">
        <p className="text-sm text-slate">
          ¿Quieres guardar el resultado o llevarlo a otros equipos? Mira cuánto cuesta.
        </p>
        <Link
          href="/pricing/"
          className="inline-flex min-h-11 items-center font-bold text-brand-600 underline decoration-yellow decoration-[3px] underline-offset-4 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        >
          Ver precios
        </Link>
      </Container>
    </section>
  );
}
