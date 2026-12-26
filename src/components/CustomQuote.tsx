"use client";

import { useEffect, useState } from "react";
import PriceTag from "@/components/PriceTag";
import { allProducts } from "@/lib/catalog";
import { priceRange } from "@/lib/price-range";

export default function CustomQuote({ slug }: { slug: string }) {
  const [range, setRange] = useState<[number, number] | null>(null);

  useEffect(() => {
    let live = true;
    void allProducts().then((products) => {
      if (live) setRange(priceRange(products.find((item) => item.slug === slug)));
    });
    return () => {
      live = false;
    };
  }, [slug]);

  if (!range) return <>A la medida: se cotiza</>;
  const [from, to] = range;

  return to > from ? (
    <>
      A la medida: <PriceTag value={from} /> a <PriceTag value={to} />
    </>
  ) : (
    <>
      A la medida: desde <PriceTag value={from} />
    </>
  );
}
