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
  section?: string;
  role?: string;
  comingSoon?: boolean;
  hasFile?: boolean;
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
    const baseIds = new Set(baseProducts.map((product) => product.id));
    const custom = (overrides.data ?? []).filter((item) => item.isCustom && !baseIds.has(item.productId)).flatMap((item) => {
      if (!includeHidden && item.visible === false) return [];
      return [{
        id: item.productId,
        title: item.title ?? "منتج جديد",
        category: item.category ?? "سجلات وبرامج جديدة",
        description: item.description ?? "",
        price: item.price ?? 0,
        compareAtPrice: item.compareAtPrice ?? undefined,
        discountEndsAt: item.discountEndsAt ?? undefined,
        pages: item.pages ?? 0,
        tone: "navy",
        visible: item.visible ?? true,
        section: item.section ?? undefined,
        role: item.role ?? undefined,
        hasFile: item.hasFile,
        comingSoon: item.comingSoon,
      } as unknown as T];
    });
    return [...baseProducts.flatMap((product) => {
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
        ...(override.section ? { section: override.section } : {}),
        ...(override.role ? { role: override.role } : {}),
        hasFile: override.hasFile,
        comingSoon: override.comingSoon,
      } as T;
      if (!includeHidden && merged.visible === false) return [];
      return [merged];
    }), ...custom];
  }, [baseProducts, overrides.data, includeHidden]);
}
