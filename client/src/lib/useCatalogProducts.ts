import { useMemo } from "react";
import { trpc } from "@/lib/trpc";

type CatalogProduct = {
  id: number;
  title: string;
  price?: number;
  compareAtPrice?: number;
  description?: string;
  category?: string;
  visible?: boolean;
  discountEndsAt?: string;
  pages?: number;
};

/**
 * Applies the admin's product overrides (name, price, compare-at price,
 * description, category, visibility, discount end) over the built-in
 * catalog. Hidden products disappear for visitors; the admin passes
 * includeHidden to keep managing them.
 */
export function useCatalogProducts<T extends CatalogProduct>(baseProducts: T[], options?: { includeHidden?: boolean }): T[] {
  const overrides = trpc.products.overrides.useQuery(undefined, { retry: false });
  const includeHidden = options?.includeHidden ?? false;
  return useMemo(() => {
    const byId = new Map((overrides.data ?? []).map((item) => [item.productId, item]));
    return baseProducts.flatMap((product) => {
      const override = byId.get(product.id);
      if (!override) return [product];
      const merged = {
        ...product,
        ...(override.title ? { title: override.title } : {}),
        ...(override.price != null ? { price: override.price } : {}),
        ...(override.compareAtPrice != null ? { compareAtPrice: override.compareAtPrice } : override.compareAtPrice === null && override.price != null ? { compareAtPrice: undefined } : {}),
        ...(override.description ? { description: override.description } : {}),
        ...(override.category ? { category: override.category } : {}),
        ...(override.visible != null ? { visible: override.visible } : {}),
        ...(override.discountEndsAt ? { discountEndsAt: override.discountEndsAt } : override.discountEndsAt === null && override.price != null ? { discountEndsAt: undefined } : {}),
        // Page count shown to visitors is the uploaded file's real count.
        ...(override.pages != null ? { pages: override.pages } : {}),
      } as T;
      if (!includeHidden && merged.visible === false) return [];
      return [merged];
    });
  }, [baseProducts, overrides.data, includeHidden]);
}
