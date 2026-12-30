import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("admin full product control", () => {
  it("saves name, price, compare-at, description, category, visibility locally", async () => {
    process.env.DATA_DIR = mkdtempSync(path.join(tmpdir(), "altamayyuz-admin-"));
    delete process.env.DATABASE_URL;
    const db = await import("./db");
    await db.renameProduct(1, "اسم قديم من التسمية");
    const saved = await db.updateProductOverride(1, {
      title: "ملخص مقابلات الإدارة المدرسية من فريق التقويم الخارجي",
      price: 79.5,
      compareAtPrice: 110,
      description: "وصف جديد من المدير",
      category: "الاعتماد المدرسي",
      visible: false,
      discountEndsAt: "2027-02-28",
    });
    expect(saved).toMatchObject({ productId: 1, price: 79.5, compareAtPrice: 110, visible: false, category: "الاعتماد المدرسي" });
    const listed = await db.listProductOverrides();
    expect(listed.find((row) => row.productId === 1)).toMatchObject({ title: "ملخص مقابلات الإدارة المدرسية من فريق التقويم الخارجي", price: 79.5, visible: false });
    // Clearing the discount keeps the price and visibility.
    const cleared = await db.updateProductOverride(1, { compareAtPrice: null, discountEndsAt: null, visible: true });
    expect(cleared).toMatchObject({ price: 79.5, compareAtPrice: null, discountEndsAt: null, visible: true });
  });

  it("exposes every control in admin and applies overrides to visitors", () => {
    const admin = readFileSync(new URL("../client/src/pages/Admin.tsx", import.meta.url), "utf8");
    const hook = readFileSync(new URL("../client/src/lib/useCatalogProducts.ts", import.meta.url), "utf8");
    const routers = readFileSync(new URL("./routers.ts", import.meta.url), "utf8");
    const detail = readFileSync(new URL("../client/src/pages/ProductDetail.tsx", import.meta.url), "utf8");
    for (const label of ["اسم المنتج", "سعر البيع", "السعر قبل الخصم", "وصف المنتج", "فئة المنتج", "إظهار المنتج للزوار", "حفظ كل بيانات المنتج", "رفع Word وتحويله تلقائيًا"]) {
      expect(admin).toContain(label);
    }
    expect(admin).toContain("includeHidden: true");
    expect(routers).toContain("update: adminProcedure");
    expect(routers).toContain("overrides: publicProcedure");
    expect(hook).toContain("merged.visible === false");
    expect(detail).toContain("هذا المنتج غير متاح حاليًا");
  });
});
