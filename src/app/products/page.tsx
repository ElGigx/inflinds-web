import type { Metadata } from "next";
import { pageMetadata } from "@/lib/page-metadata";
import Image from "next/image";
import Link from "next/link";
import { Container, Eyebrow } from "@/components/ui";
import { PRODUCTS, type ProductKind } from "@/lib/routes";

export const metadata: Metadata = pageMetadata({
  title: "Productos",
  description:
    "Merez, Learn y Llévalo: las plataformas y el marketplace de Inflinds, cada uno con su propio público y en su propio sitio web.",
  path: "/products/",
});

const GROUPS: { kind: ProductKind; title: string; intro: string }[] = [
  { kind: "platform", title: "Plataformas", intro: "Sistemas completos con su propio público y su propio sitio." },
  { kind: "marketplace", title: "Marketplace", intro: "Muchos vendedores, una sola compra, con curaduría propia." },
];

export default function ProductsPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-night text-white">
        <div className="absolute inset-0 hero-glow-night" aria-hidden="true" />
        <Container className="relative py-16 sm:py-20">
          <Eyebrow tone="dark">Productos</Eyebrow>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
            Tres productos, un mismo estudio
          </h1>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-fog-300">
            Van aparte de las herramientas: cada uno tiene su marca y su dominio. Aquí los resumimos y te llevamos a ellos.
          </p>
        </Container>
      </section>

      {GROUPS.map((group) => (
        <section key={group.kind} className="py-12 sm:py-16" aria-labelledby={`group-${group.kind}`}>
          <Container>
            <h2 id={`group-${group.kind}`} className="font-display text-2xl font-extrabold text-ink">
              {group.title}
            </h2>
            <p className="mt-1 text-slate">{group.intro}</p>
            <ul className="mt-6 grid gap-6 sm:grid-cols-2">
              {PRODUCTS.filter((product) => product.kind === group.kind).map((product) => (
                <li key={product.key} className="flex flex-col overflow-hidden rounded-3xl border border-line bg-white">
                  <div className="relative flex items-center gap-4 overflow-hidden bg-night-800 p-6">
                    <div className="absolute inset-0 hero-glow-night opacity-70" aria-hidden="true" />
                    <Image
                      src={product.logo}
                      alt={`Logo de ${product.label}`}
                      width={80}
                      height={80}
                      className="relative h-20 w-20 rounded-[20px] ring-1 ring-white/20"
                    />
                    <div className="relative">
                      <h3 className="brand-name text-3xl leading-none text-white">{product.label}</h3>
                      <p className="mt-2 text-xs font-bold text-human">by Inflinds</p>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-6">
                    <p className="text-base font-bold leading-snug text-ink">{product.tagline}</p>
                    <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-6">
                      <a href={product.external} className="link-sales text-sm">
                        Ir a {product.host} <span aria-hidden="true">↗</span>
                      </a>
                      <Link href={product.href} className="text-sm font-bold text-ink hover:underline">
                        Ver el resumen
                      </Link>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ))}

      <section className="pb-16">
        <Container>
          <div className="flex flex-col gap-4 rounded-3xl bg-night p-6 text-white sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="font-display text-lg font-extrabold">¿Antes de un producto, quieres probar?</p>
              <p className="mt-1 text-sm text-fog-300/80">Herramientas gratis y apps, sin cuenta y sin guardar datos.</p>
            </div>
            <Link
              href="/tools/"
              className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-2xl bg-human px-5 py-3 text-sm font-bold text-action"
            >
              Ver herramientas
            </Link>
          </div>
        </Container>
      </section>
    </>
  );
}
