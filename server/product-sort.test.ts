import { describe, expect, it } from "vitest";
import { filterAndSortProducts, products } from "../client/src/pages/Home";

describe("catalog price sorting", () => {
  it("sorts all products from highest price to lowest price", () => {
    const result = filterAndSortProducts(products, "الكل", "");
    expect(result[0].price).toBe(500);
    expect(result.at(-1)?.price).toBe(10);
    expect(result.every((product, index) => index === 0 || result[index - 1].price >= product.price)).toBe(true);
  });

  it("keeps category filtering while sorting the selected category", () => {
    const result = filterAndSortProducts(products, "مجمعات خاصة", "");
    expect(result.every((product) => product.category === "مجمعات خاصة")).toBe(true);
    expect(result.map((product) => product.price)).toEqual([500, 450, 100]);
  });

  it("supports text search while preserving descending price order", () => {
    const result = filterAndSortProducts(products, "الكل", "سجل");
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((product) => /سجل|كشف|نموذج|استمارة|ملف|مجمع|حزمة/.test(`${product.title} ${product.category} ${product.description}`))).toBe(true); // بحث بمرادفات مدرسية
    expect(result.every((product, index) => index === 0 || result[index - 1].price >= product.price)).toBe(true);
  });

  it("applies each price range without breaking category and search filters", () => {
    expect(filterAndSortProducts(products, "الكل", "", "under50").every((product) => product.price < 50)).toBe(true);
    expect(filterAndSortProducts(products, "مجمعات خاصة", "تحليل", "50to150").map((product) => product.title)).toEqual(["تحليل النتائج"]);
    expect(filterAndSortProducts(products, "مجمعات خاصة", "", "over150").map((product) => product.price)).toEqual([500, 450]);
  });
});
