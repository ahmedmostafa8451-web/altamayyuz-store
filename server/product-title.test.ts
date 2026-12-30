import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("product title editing", () => {
  it("renames product 1 and exposes admin editing applied to visitors", () => {
    const home = readFileSync(new URL("../client/src/pages/Home.tsx", import.meta.url), "utf8");
    const admin = readFileSync(new URL("../client/src/pages/Admin.tsx", import.meta.url), "utf8");
    const detail = readFileSync(new URL("../client/src/pages/ProductDetail.tsx", import.meta.url), "utf8");
    const routers = readFileSync(new URL("./routers.ts", import.meta.url), "utf8");
    expect(home).toContain('id: 1, title: "ملخص مقابلات الإدارة المدرسية من فريق التقويم الخارجي"');
    expect(home).not.toContain('title: "سجل الاعتماد المدرسي المتكامل"');
    expect(admin).toContain("حفظ كل بيانات المنتج");
    expect(admin).toContain("trpc.products.update.useMutation");
    expect(home).toContain("useCatalogProducts(products)");
    expect(detail).toContain("useCatalogProducts(products)");
    expect(routers).toContain("rename: adminProcedure");
  });
});
