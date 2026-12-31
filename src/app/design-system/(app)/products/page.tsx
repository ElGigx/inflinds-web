import type { Metadata } from "next";
import Image from "next/image";
import { PageHead } from "../PageHead";
import { PRODUCTS_SUMMARY, PRODUCT_SYSTEMS, RELATION } from "@/lib/ds/products";
import { PRODUCTS } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Productos · Sistema de diseño",
  description: "Lo específico de cada producto. Las reglas comunes viven aquí y no se copian.",
  alternates: { canonical: "/design-system/products/", types: { "text/markdown": "/design-system/products.md" } },
};

export default function ProductsSystemPage() {
  return (
    <>
      <PageHead
        trail={[{ label: "Sistema de diseño", href: "/design-system/" }, { label: "Productos" }]}
        title="Productos"
        summary={PRODUCTS_SUMMARY}
      />
      <p className="mb-6 max-w-2xl text-lg text-ink">{RELATION}</p>
      <ul className="grid gap-4 sm:grid-cols-2">
        {PRODUCT_SYSTEMS.map((system) => {
          const product = PRODUCTS.find((item) => item.key === system.key);
          return (
            <li key={system.key} className="rounded-2xl border border-line bg-paper p-5">
              <div className="flex items-center gap-3">
                {product && <Image src={product.logo} alt="" width={48} height={48} className="h-12 w-12 rounded-xl" />}
                <div>
                  <h2 className="brand-name text-2xl leading-none text-ink">{system.name}</h2>
                  <p className="mt-1 text-xs font-bold text-human-ink">by Inflinds</p>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-ink">{system.only}</p>
              <p className="mt-2 flex flex-wrap gap-x-6">
                <a href={system.href} aria-label={`Ver lo específico de ${system.name}`} className="link-sales min-h-11 text-sm">
                  Ver lo específico <span aria-hidden="true">↗</span>
                </a>
                {system.links?.map((link) => (
                  <a key={link.href} href={link.href} className="link-sales min-h-11 text-sm">
                    {link.label} <span aria-hidden="true">↗</span>
                  </a>
                ))}
              </p>
            </li>
          );
        })}
      </ul>
    </>
  );
}
