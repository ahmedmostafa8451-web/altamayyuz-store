import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { filterAndSortProducts, products } from "../client/src/pages/Home";

const here = dirname(fileURLToPath(import.meta.url));
const homeSource = readFileSync(resolve(here, "../client/src/pages/Home.tsx"), "utf8");

describe("ISO catalog path", () => {
  it("contains ISO products and a real category navigation action", () => {
    expect(homeSource).toContain('label: "ملفات ISO", icon: "07", count: "3 ملفات"');
    expect(homeSource).toContain('category: "ملفات ISO"');
    expect(homeSource).toContain('openGroupView("category", "ملفات ISO")');
    expect(homeSource).not.toContain("سيتم تجهيز ملفات ISO قريبًا");
  });

  it("filters ISO products and special bundles through the catalog helper", () => {
    const iso = filterAndSortProducts(products, "ملفات ISO", "");
    expect(iso.map((product) => product.title)).toEqual([
      "حزمة ملفات الجودة والاعتماد ISO",
      "ملف نظام إدارة الجودة ISO",
      "نماذج وإجراءات الأمن والسلامة ISO",
    ]);
    const special = filterAndSortProducts(products, "مجمعات خاصة", "");
    expect(special.map((product) => product.title)).toEqual([
      "مجمع الخطة التشغيلية ومتابعة التنفيذ والبرامج",
      "مجمع التقويم الذاتي",
      "تحليل النتائج",
    ]);
    expect(special.every((product) => product.category === "مجمعات خاصة")).toBe(true);
    expect(homeSource).toContain('<div className="product-grid">{filteredProducts.map');
    expect(homeSource).toContain('product.category === activeCategory');
  });
});
