import type { Metadata } from "next";
import Image from "next/image";
import { PageHead } from "../PageHead";
import { PRODUCT_SYSTEMS } from "@/lib/ds/model";
import { PRODUCTS } from "@/lib/routes";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata: Metadata = pageMetadata({
  title: "Productos · Sistema de diseño",
  description: "Lo específico de cada producto. Las reglas comunes viven aquí y no se copian.",
  descriptionExtras: ["Cada producto documenta solo lo muy suyo y enlaza a esta base sin duplicarla."],
  path: "/design-system/products/",
});

export default function ProductsSystemPage() {
  return (
    <>
      <PageHead
        trail={[{ label: "Sistema de diseño", href: "/design-system/" }, { label: "Productos" }]}
        title="Productos"
        summary="Cada producto documenta solo lo muy suyo y enlaza a esta base sin duplicarla."
      />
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
              <a href={system.href} className="link-sales mt-4 text-sm">
                Ver lo específico <span aria-hidden="true">↗</span>
              </a>
            </li>
          );
        })}
      </ul>
    </>
  );
}
