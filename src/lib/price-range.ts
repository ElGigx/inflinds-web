export type PricedProduct = {
  price?: string | number | null;
  variants?: { price?: string | number | null; is_active?: boolean }[] | null;
};

export function priceRange(product: PricedProduct | undefined): [number, number] | null {
  if (!product) return null;
  const prices = [product.price, ...(product.variants ?? []).filter((variant) => variant.is_active !== false).map((variant) => variant.price)]
    .map((value) => Math.trunc(Number.parseFloat(String(value ?? ""))))
    .filter((value) => value > 0);
  return prices.length ? [Math.min(...prices), Math.max(...prices)] : null;
}
