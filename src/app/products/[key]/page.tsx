import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import CreamPage from "@/components/CreamPage";
import { Container, Eyebrow } from "@/components/ui";
import { PRODUCTS, type ProductKey } from "@/lib/routes";
import { PRODUCT_COPY } from "@/lib/products";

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
  const copy = PRODUCT_COPY[key as ProductKey];
  return {
    title: copy.title,
    description: copy.tagline,
    alternates: { canonical: `https://inflinds.com/products/${key}/` },
  };
}

const LINK_CLASS =
  "inline-flex min-h-11 items-center rounded-2xl border-2 border-brand-200 bg-white px-6 font-bold text-brand-600 transition hover:border-brand-600 hover:bg-brand-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600";

export default async function ProductPage({ params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;
  const product = find(key);
  if (!product) notFound();
  const copy = PRODUCT_COPY[key as ProductKey];

  return (
    <>
      <CreamPage />
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 hero-glow" aria-hidden="true" />
        <Container className="relative py-10 sm:py-14">
          <nav aria-label="Ruta" className="flex items-center gap-1.5 text-xs font-bold text-slate">
            <Link href="/" className="hover:text-ink">
              Inicio
            </Link>
            <span aria-hidden="true">/</span>
            <Link href="/products/" className="hover:text-ink">
              Productos
            </Link>
            <span aria-hidden="true">/</span>
            <span className="text-ink">{product.label}</span>
          </nav>
          <div className="mt-5">
            <Eyebrow>{copy.kind}</Eyebrow>
          </div>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-black leading-tight tracking-tight text-ink sm:text-5xl">
            {copy.title}
          </h1>
          <p className="mt-4 max-w-2xl text-lg font-bold leading-relaxed text-ink">{copy.tagline}</p>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate">{copy.summary}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href={product.external}
              className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-gradient-cta px-6 font-bold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              Ir a {product.host} <span aria-hidden="true" className="ml-2">↗</span>
            </a>
            <Link href="/gigx/portfolio/" className={LINK_CLASS}>
              Cómo se construyó
            </Link>
            {copy.pricing && (
              <Link href="/pricing/" className={LINK_CLASS}>
                Ver precios
              </Link>
            )}
          </div>
        </Container>
      </section>
    </>
  );
}
