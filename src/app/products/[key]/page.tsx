import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cases } from "@/app/gigx/_data";
import Icon from "@/components/Icon";
import { Container, Eyebrow, PrimaryButton, SectionHeading } from "@/components/ui";
import JsonLd from "@/components/JsonLd";
import { PRODUCTS } from "@/lib/routes";
import { pageMetadata } from "@/lib/page-metadata";

export const dynamicParams = false;

export function generateStaticParams() {
  return PRODUCTS.map((product) => ({ key: product.key }));
}

function find(key: string) {
  return PRODUCTS.find((product) => product.key === key);
}

export async function generateMetadata({ params }: { params: Promise<{ key: string }> }): Promise<Metadata> {
  const { key } = await params;
  const product = find(key);
  if (!product) return {};
  return pageMetadata({
    title: product.label,
    description: `${product.tagline} ${product.label} es un producto de Inflinds y vive en su propio sitio: ${product.host}.`,
    path: product.href,
  });
}

export default async function ProductPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const product = find(key);
  if (!product) notFound();
  const study = cases.find((item) => item.id === key);
  const shot = study?.images[0];
  const entity = {
    "@context": "https://schema.org",
    "@type": product.kind === "marketplace" ? "OnlineStore" : "SoftwareApplication",
    "@id": `https://inflinds.com${product.href}#product`,
    name: product.label,
    description: product.tagline,
    url: product.external,
    inLanguage: "es-CO",
    ...(product.kind === "marketplace"
      ? { parentOrganization: { "@id": "https://inflinds.com/#organization" } }
      : { applicationCategory: "BusinessApplication", operatingSystem: "Web", publisher: { "@id": "https://inflinds.com/#organization" } }),
  };

  return (
    <>
      <JsonLd data={entity} />
      <section className="relative overflow-hidden bg-night text-white">
        <div className="absolute inset-0 hero-glow-night" aria-hidden="true" />
        <Container className="relative py-16 sm:py-20">
          <div className="grid items-center gap-12 lg:grid-cols-[1.05fr_0.95fr]">
            <div>
              <nav aria-label="Ruta" className="flex items-center gap-1.5 text-xs font-bold text-fog-400">
                <Link href="/" className="hover:text-white">
                  Inicio
                </Link>
                <span aria-hidden="true">/</span>
                <Link href="/products/" className="hover:text-white">
                  Productos
                </Link>
                <span aria-hidden="true">/</span>
                <span className="text-white">{product.label}</span>
              </nav>
              <div className="mt-5 flex items-center gap-4">
                <Image
                  src={product.logo}
                  alt={`Logo de ${product.label}`}
                  width={64}
                  height={64}
                  className="h-16 w-16 rounded-2xl shadow-layer ring-1 ring-white/20"
                />
                <Eyebrow tone="dark">{product.host}</Eyebrow>
              </div>
              <h1 className="mt-4 max-w-2xl font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-5xl">
                {study?.title ?? product.label}
              </h1>
              <p className="mt-4 max-w-xl text-lg leading-relaxed text-fog-300">{study?.summary ?? product.tagline}</p>
              <div className="mt-6 flex flex-wrap gap-3">
                <PrimaryButton href={product.external}>
                  Ir a {product.host} <span aria-hidden="true" className="ml-2">↗</span>
                </PrimaryButton>
                <Link
                  href="/gigx/portfolio/"
                  className="inline-flex items-center rounded-2xl border-2 border-white/25 px-6 py-3 font-bold text-white transition hover:border-white/60 hover:bg-white/5"
                >
                  Cómo se construyó
                </Link>
              </div>
            </div>
            {shot && (
              <div className="rounded-3xl border border-white/10 bg-white p-4 shadow-layer sm:p-5">
                <Image src={shot.src} alt={shot.alt} width={shot.w} height={shot.h} className="w-full rounded-2xl" priority />
              </div>
            )}
          </div>
        </Container>
      </section>

      {study && (
        <section className="bg-paper-soft py-16 sm:py-20">
          <Container>
            <div className="grid gap-10 lg:grid-cols-[0.75fr_1.25fr] lg:gap-16">
              <div className="lg:sticky lg:top-24 lg:self-start">
                <SectionHeading eyebrow="Qué es" title="Lo que hace, sin rodeos." intro={product.tagline} />
              </div>
              <ul className="divide-y divide-line rounded-3xl border border-line bg-white px-6">
                {study.did.map((item) => (
                  <li key={item} className="flex items-start gap-3 py-4 text-sm leading-relaxed text-slate">
                    <Icon name="check" className="mt-0.5 h-4 w-4 shrink-0 text-magenta-text" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </Container>
        </section>
      )}

      {study && (
        <section className="relative overflow-hidden bg-night py-16 text-white sm:py-20">
          <div className="absolute -right-32 top-0 h-96 w-96 rounded-full bg-brand-600/25 blur-3xl" aria-hidden="true" />
          <Container className="relative">
            <Eyebrow tone="dark">En cifras</Eyebrow>
            <dl className="mt-6 grid gap-4 md:grid-cols-3">
              {study.figures.map((figure) => (
                <div key={figure.label} className="rounded-3xl border border-white/10 bg-night-800 p-5">
                  <dd className="font-display text-3xl font-extrabold text-yellow">{figure.value}</dd>
                  <dt className="mt-1 text-sm text-fog-300">{figure.label}</dt>
                </div>
              ))}
            </dl>
          </Container>
        </section>
      )}

      <section className="py-16">
        <Container>
          <div className="rounded-3xl bg-gradient-banner p-6 text-white sm:p-8">
            <h2 className="font-display text-2xl font-extrabold leading-tight">¿Necesitas algo parecido para tu negocio?</h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-white/90">
              Lo construimos a la medida sobre la misma base. Cuéntanos qué necesitas.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <Link href="/contact/" className="inline-flex items-center rounded-2xl bg-white px-5 py-3 text-sm font-bold text-ink">
                Hablemos
              </Link>
              <Link href="/products/" className="text-sm font-bold text-white underline underline-offset-4">
                Ver todos los productos
              </Link>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
