import { describe, expect, it } from "vitest";
import { getBundleId, getBundleItems, getBundleLink, isBundle } from "../client/src/lib/catalogRelations";

describe("catalog bundle relations", () => {
  const products = [
    { id: 8, title: "مجمع وكيل الشؤون التعليمية" },
    { id: 9, title: "سجل توزيع الانتظار", bundleId: 8 },
    { id: 10, title: "سجل المناوبة", bundleId: 8 },
  ];

  it("links individual records without self-linking the bundle", () => {
    expect(getBundleId(products[1])).toBe(8);
    expect(getBundleLink(products[1])).toBe("/product/8");
    expect(getBundleId(products[0])).toBeNull();
    expect(getBundleLink(products[0])).toBeNull();
    expect(isBundle(products[0])).toBe(true);
    expect(getBundleItems(products, 8).map((item) => item.id)).toEqual([9, 10]);
  });
});
