"use client";

import { useEffect, useState, type ReactNode } from "react";
import PriceTag from "@/components/PriceTag";
import { allProducts } from "@/lib/catalog";

export default function CatalogPrice({
  slug,
  className = "",
  before = "",
  after,
  missing = "Se cotiza",
}: {
  slug: string;
  className?: string;
  before?: ReactNode;
  after?: ReactNode;
  missing?: ReactNode;
}) {
  const [price, setPrice] = useState<number | null>(null);

  useEffect(() => {
    let live = true;
    void allProducts().then((products) => {
      const value = Number.parseFloat(String(products.find((item) => item.slug === slug)?.price ?? ""));
      if (live && value > 0) setPrice(Math.trunc(value));
    });
    return () => {
      live = false;
    };
  }, [slug]);

  if (price == null) return <span className={className}>{missing}</span>;

  return (
    <>
      {before}
      <PriceTag value={price} className={className} />
      {after}
    </>
  );
}
