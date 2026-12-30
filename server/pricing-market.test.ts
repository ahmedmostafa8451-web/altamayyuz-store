import { describe, expect, it } from "vitest";
import { products } from "../client/src/pages/Home";

// شرائح السوق 2026-12-30: فرعي 19-29، قياسي 39-45، رئيسي 49-59،
// حزمة أساسية 49-69، موسعة 149-249، شامل 399-499
const tiers: [number, number][] = [
  [19, 29],
  [39, 45],
  [49, 69],
  [149, 249],
  [399, 499],
];

describe("market pricing 2026-12-30", () => {
  it("prices all 94 products inside market tiers", () => {
    expect(products).toHaveLength(94);
    for (const p of products) {
      expect(
        tiers.some(([lo, hi]) => p.price >= lo && p.price <= hi),
        `${p.id} ${p.title} = ${p.price}`,
      ).toBe(true);
    }
  });

  it("compare-at price is realistic, at most 1.5x, with a dated discount", () => {
    for (const p of products) {
      expect(p.compareAtPrice, `${p.id} ${p.title}`).toBeGreaterThan(p.price);
      expect(p.compareAtPrice! / p.price).toBeLessThanOrEqual(1.5);
      expect(p.discountEndsAt).toBe("2027-01-31");
    }
  });

  it("anchors match market references", () => {
    const byId = new Map(products.map((p) => [p.id, p.price]));
    expect(byId.get(7)).toBe(449); // شامل مدرسي
    expect(byId.get(62)).toBe(499); // شامل مدرسي
    expect(byId.get(93)).toBe(69); // حزمة وكلاء = سلطان وكيل 69
    expect(byId.get(3)).toBe(59); // رئيسي موجه، دون سلطان 115
    expect(byId.get(61)).toBe(249); // حقيبة موسعة
  });
});
