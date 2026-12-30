export type BundleProduct = { id: number; bundleId?: number };

export function getBundleId(product: BundleProduct) {
  return product.bundleId ?? null;
}

export function getBundleItems<T extends BundleProduct>(products: T[], bundleId: number) {
  return products.filter((product) => product.bundleId === bundleId);
}

export function isBundle(product: BundleProduct) {
  return product.bundleId === undefined;
}

export function getBundleLink(product: BundleProduct) {
  const bundleId = getBundleId(product);
  return bundleId ? `/product/${bundleId}` : null;
}
