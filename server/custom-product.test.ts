import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";

describe("admin-created products", () => {
  it("persists a new boys/girls product locally, coming-soon until a file exists", async () => {
    process.env.DATA_DIR = mkdtempSync(path.join(tmpdir(), "altamayyuz-custom-"));
    delete process.env.DATABASE_URL;
    const db = await import("./db");
    const boys = await db.createProduct({ title: "سجل التبليغات", section: "بنين", role: "سجلات الوكيل", price: 40, compareAtPrice: 60, description: "سجل تبليغات بنين" });
    const girls = await db.createProduct({ title: "سجل التبليغات", section: "بنات", role: "سجلات الوكيل", price: 40, compareAtPrice: 60, description: "سجل تبليغات بنات", visible: false });
    expect(boys).toMatchObject({ isCustom: true, section: "بنين", category: "بنين - سجلات الوكيل", price: 40, compareAtPrice: 60, comingSoon: true, hasFile: false });
    expect(girls.productId).toBe(boys.productId + 1);
    expect(girls).toMatchObject({ section: "بنات", visible: false });
    const listed = await db.listProductOverrides();
    expect(listed.filter((row) => row.isCustom)).toHaveLength(2);
  });

  it("exposes create form, coming-soon badge and 40MB limit in the UI", () => {
    const admin = readFileSync(new URL("../client/src/pages/Admin.tsx", import.meta.url), "utf8");
    const home = readFileSync(new URL("../client/src/pages/Home.tsx", import.meta.url), "utf8");
    const hook = readFileSync(new URL("../client/src/lib/useCatalogProducts.ts", import.meta.url), "utf8");
    for (const label of ["إنشاء منتج جديد", "قسم البنين", "قسم البنات", "الدور / المجلد", "السعر قبل الخصم", "سعر البيع بعد الخصم", "وصف المنتج الجديد", "40 ميجابايت"]) expect(admin).toContain(label);
    expect(home).toContain("قريباً سيتم التحميل");
    expect(hook).toContain("item.isCustom");
  });
});
