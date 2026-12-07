import type { Metadata } from "next";
import Link from "next/link";
import CreamPage from "@/components/CreamPage";
import { Container, Eyebrow } from "@/components/ui";
import { PRODUCTS } from "@/lib/routes";
import { PRODUCT_COPY } from "@/lib/products";

export const metadata: Metadata = {
  title: "Productos",
  description: "Merez, Learn y Llévalo: las plataformas que Inflinds construye y opera.",
  alternates: { canonical: "https://inflinds.com/products/" },
};

export default function ProductsPage() {
  return (
    <>
      <CreamPage />
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 hero-glow" aria-hidden="true" />
        <Container className="relative py-10 sm:py-14">
          <Eyebrow>Productos</Eyebrow>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-black leading-tight tracking-tight text-ink sm:text-5xl">
            Las plataformas que construimos y operamos
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate">
            Van aparte de las herramientas: cada una tiene su propio sitio. Aquí las resumimos y te llevamos a ellas.
          </p>
        </Container>
      </section>
      <section className="pb-16">
        <Container>
          <ul className="grid gap-4 md:grid-cols-3">
            {PRODUCTS.map((product) => (
              <li key={product.key}>
                <Link
                  href={product.href}
                  className="group flex h-full flex-col rounded-3xl border border-line bg-white p-6 transition hover:border-magenta focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
                >
                  <span className="font-display text-xs font-bold uppercase tracking-[0.18em] text-magenta-text">
                    {PRODUCT_COPY[product.key].kind}
                  </span>
                  <span className="mt-2 block font-display text-2xl font-black text-ink group-hover:text-magenta-text">
                    {product.label}
                  </span>
                  <span className="mt-2 block text-sm leading-relaxed text-slate">{PRODUCT_COPY[product.key].tagline}</span>
                  <span className="mt-auto pt-5 text-sm font-bold text-brand-600">
                    Ver el resumen <span aria-hidden="true">→</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      </section>
    </>
  );
}
