/**
 * Discount helpers for the admin panel.
 * The manager enters the discount percent he wants; the price before
 * (compare-at) and after (sale price) are derived from each other.
 */

export const roundMoney = (value: number) => Math.round(value * 100) / 100;

/** Percent off between a before price and an after price, e.g. 100 -> 80 = 20. */
export function discountPercentBetween(before: number, after: number): number | null {
  if (!Number.isFinite(before) || !Number.isFinite(after) || before <= 0 || after <= 0 || after >= before) return null;
  return Math.round((1 - after / before) * 1000) / 10;
}

/** Sale price after applying `percent`% off the before price. */
export function priceAfterDiscount(before: number, percent: number): number | null {
  if (!Number.isFinite(before) || before <= 0 || !Number.isFinite(percent) || percent <= 0 || percent >= 100) return null;
  return roundMoney(before * (1 - percent / 100));
}

/** Before price that yields `after` once `percent`% is taken off. */
export function priceBeforeDiscount(after: number, percent: number): number | null {
  if (!Number.isFinite(after) || after <= 0 || !Number.isFinite(percent) || percent <= 0 || percent >= 100) return null;
  return roundMoney(after / (1 - percent / 100));
}

export type DiscountFields = { price: string; compareAtPrice: string; discountPercent: string };

const num = (value: string) => {
  const parsed = Number(value);
  return value.trim() !== "" && Number.isFinite(parsed) ? parsed : null;
};

/**
 * Manager typed a discount percent.
 * - If a before price exists, the sale price is recalculated from it.
 * - If there is no before price yet, the current sale price becomes the
 *   before price and the discounted price is calculated from it, so adding
 *   e.g. 20% to a 69 ر.س product gives before 69 / after 55.20.
 * - Clearing the percent (or 0) removes the discount, keeping the sale price.
 */
export function applyDiscountPercent(current: DiscountFields, percentText: string): DiscountFields {
  const percent = num(percentText);
  if (percent === null || percent <= 0) {
    return { price: current.price, compareAtPrice: "", discountPercent: percentText };
  }
  if (percent >= 100) return { ...current, discountPercent: percentText };
  const before = num(current.compareAtPrice) ?? num(current.price);
  if (before === null) return { ...current, discountPercent: percentText };
  const after = priceAfterDiscount(before, percent);
  if (after === null) return { ...current, discountPercent: percentText };
  return { price: String(after), compareAtPrice: String(roundMoney(before)), discountPercent: percentText };
}

/** Manager edited the sale price: refresh the percent against the before price. */
export function applySalePrice(current: DiscountFields, priceText: string): DiscountFields {
  const before = num(current.compareAtPrice);
  const after = num(priceText);
  const percent = before !== null && after !== null ? discountPercentBetween(before, after) : null;
  return { ...current, price: priceText, discountPercent: percent === null ? current.discountPercent : String(percent) };
}

/** Manager edited the before price: keep the chosen percent and recalculate the sale price. */
export function applyBeforePrice(current: DiscountFields, beforeText: string): DiscountFields {
  const before = num(beforeText);
  const percent = num(current.discountPercent);
  if (before !== null && percent !== null && percent > 0 && percent < 100) {
    const after = priceAfterDiscount(before, percent);
    if (after !== null) return { price: String(after), compareAtPrice: beforeText, discountPercent: current.discountPercent };
  }
  const after = num(current.price);
  const derived = before !== null && after !== null ? discountPercentBetween(before, after) : null;
  return { ...current, compareAtPrice: beforeText, discountPercent: derived === null ? "" : String(derived) };
}
