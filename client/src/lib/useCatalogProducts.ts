import { useMemo } from "react";
import { trpc } from "@/lib/trpc";

export function useCatalogProducts<T extends { id: number; title: string }>(baseProducts: T[]): T[] {
  const titles = trpc.products.titles.useQuery(undefined, { retry: false });
  return useMemo(() => {
    const overrides = new Map((titles.data ?? []).map((item) => [item.productId, item.title]));
    return baseProducts.map((product) => overrides.has(product.id) ? { ...product, title: overrides.get(product.id)! } : product);
  }, [baseProducts, titles.data]);
}
