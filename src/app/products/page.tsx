import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { cases } from "@/app/gigx/_data";
import { Container, Eyebrow, PrimaryButton } from "@/components/ui";
import { PRODUCTS } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Productos",
  description: "Merez, Learn y Llévalo: las plataformas que Inflinds construye y opera.",
  alternates: { canonical: "https://inflinds.com/products/" },
};

export default function ProductsPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-night text-white">
        <div className="absolute inset-0 hero-glow-night" aria-hidden="true" />
        <Container className="relative py-16 sm:py-20">
          <Eyebrow tone="dark">Productos</Eyebrow>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-black leading-[1.05] tracking-tight sm:text-5xl">
            Tres plataformas, un mismo estudio.
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-fog-300">
            Van aparte de las herramientas: cada una tiene su propio sitio. Aquí las resumimos y te llevamos a ellas.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <PrimaryButton href="/contact/">Cuéntanos tu proyecto</PrimaryButton>
            <Link
              href="/gigx/portfolio/"
              className="inline-flex items-center rounded-2xl border-2 border-white/25 px-6 py-3 font-bold text-white transition hover:border-white/60 hover:bg-white/5"
            >
              Ver el portafolio
            </Link>
          </div>
        </Container>
      </section>

      <section className="py-16 sm:py-20">
        <Container>
          <div className="grid gap-8 lg:grid-cols-3">
            {PRODUCTS.map((product) => {
              const study = cases.find((item) => item.id === product.key);
              const shot = study?.images[0];
              return (
                <article
                  key={product.key}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-white transition-all hover:-translate-y-1 hover:shadow-lg"
                >
                  <div className="relative flex items-center justify-center overflow-hidden bg-night-800 p-6">
                    <div className="absolute inset-0 hero-glow-night opacity-70" aria-hidden="true" />
                    <Image
                      src={product.logo}
                      alt={`Logo de ${product.label}`}
                      width={112}
                      height={112}
                      className="relative h-28 w-28 rounded-[26px] shadow-2xl ring-1 ring-white/20 transition-transform group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-magenta-text">{product.host}</p>
                    <h2 className="mt-2 font-display text-2xl font-black leading-tight text-ink">{product.label}</h2>
                    <p className="mt-2 text-sm font-bold leading-snug text-ink">{product.tagline}</p>
                    {study && <p className="mt-2 text-sm leading-relaxed text-slate">{study.summary}</p>}
                    {shot && (
                      <Image
                        src={shot.src}
                        alt={shot.alt}
                        width={shot.w}
                        height={shot.h}
                        className="mt-4 w-full rounded-2xl border border-line"
                      />
                    )}
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-5">
                      <Link
                        href={product.href}
                        className="inline-flex items-center gap-1 text-sm font-bold text-ink underline decoration-yellow decoration-[3px] underline-offset-4 transition-all group-hover:gap-2"
                      >
                        Ver el resumen <span aria-hidden="true">→</span>
                      </Link>
                      <a href={product.external} className="text-sm font-bold text-slate hover:text-ink">
                        Ir a {product.host} ↗
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </Container>
      </section>

      <section className="pb-16">
        <Container>
          <div className="flex flex-col gap-4 rounded-3xl bg-night p-6 text-white sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-display text-lg font-black">¿Antes de una plataforma, quieres probar?</p>
              <p className="mt-1 text-sm text-fog-300/80">
                Herramientas gratis y apps, sin cuenta y sin guardar datos.
              </p>
            </div>
            <Link
              href="/tools/"
              className="inline-flex shrink-0 items-center justify-center rounded-2xl bg-yellow px-5 py-3 text-sm font-bold text-ink"
            >
              Ver herramientas
            </Link>
          </div>
        </Container>
      </section>
    </>
  );
}
