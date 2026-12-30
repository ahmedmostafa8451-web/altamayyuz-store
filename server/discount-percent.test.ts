import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  applyBeforePrice,
  applyDiscountPercent,
  applySalePrice,
  discountPercentBetween,
  priceAfterDiscount,
  priceBeforeDiscount,
} from "../client/src/lib/discount";

describe("admin discount percent", () => {
  it("calculates before/after prices from the percent the manager wants", () => {
    expect(priceAfterDiscount(100, 20)).toBe(80);
    expect(priceBeforeDiscount(80, 20)).toBe(100);
    expect(discountPercentBetween(97, 69)).toBe(28.9);
    expect(priceAfterDiscount(69, 20)).toBe(55.2);
  });

  it("adding a percent to a product without discount treats its price as before", () => {
    const next = applyDiscountPercent({ price: "69", compareAtPrice: "", discountPercent: "" }, "20");
    expect(next).toEqual({ price: "55.2", compareAtPrice: "69", discountPercent: "20" });
    // Changing the percent again recalculates from the same before price.
    expect(applyDiscountPercent(next, "30")).toEqual({ price: "48.3", compareAtPrice: "69", discountPercent: "30" });
  });

  it("changing the percent on a discounted product recalculates the sale price", () => {
    const next = applyDiscountPercent({ price: "69", compareAtPrice: "97", discountPercent: "28.9" }, "20");
    expect(next).toEqual({ price: "77.6", compareAtPrice: "97", discountPercent: "20" });
  });

  it("editing either price keeps the three fields in sync", () => {
    expect(applySalePrice({ price: "69", compareAtPrice: "100", discountPercent: "31" }, "80").discountPercent).toBe("20");
    expect(applyBeforePrice({ price: "80", compareAtPrice: "100", discountPercent: "20" }, "200")).toEqual({
      price: "160",
      compareAtPrice: "200",
      discountPercent: "20",
    });
  });

  it("clearing the percent removes the discount and invalid percents are rejected", () => {
    expect(applyDiscountPercent({ price: "55.2", compareAtPrice: "69", discountPercent: "20" }, "")).toEqual({
      price: "55.2",
      compareAtPrice: "",
      discountPercent: "",
    });
    expect(priceAfterDiscount(100, 100)).toBeNull();
    expect(priceAfterDiscount(100, 0)).toBeNull();
    expect(discountPercentBetween(50, 50)).toBeNull();
  });

  it("exposes the percent field in admin", () => {
    const admin = readFileSync(new URL("../client/src/pages/Admin.tsx", import.meta.url), "utf8");
    for (const label of ["نسبة الخصم", "سعر البيع بعد الخصم", "السعر قبل الخصم", "سيُحسب السعر قبل الخصم وبعده تلقائيًا"]) {
      expect(admin).toContain(label);
    }
    expect(admin).toContain("applyDiscountPercent");
  });
});
