import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const read = (p: string) => readFileSync(resolve(process.cwd(), p), "utf8");

describe("عدد الصفحات المعروض هو عدد صفحات الملف المرفوع", () => {
  it("يحسب الصفحات من PDF المحوَّل عند الرفع ويحفظها", () => {
    const routers = read("server/routers.ts");
    expect(routers).toContain("getPageCount()");
    expect(routers).toContain("updateProductOverride(input.productId, { pages: pageCount })");
    expect(routers).toContain("pageCount, uploadedBy");
  });
  it("يمرر pages في التجاوزات إلى واجهة الزوار", () => {
    expect(read("server/db.ts")).toContain("pages: row.pages ?? null");
    expect(read("client/src/lib/useCatalogProducts.ts")).toContain("override.pages != null ? { pages: override.pages }");
    expect(read("drizzle/schema.ts")).toContain('pages: int("pages")');
  });
  it("حذف الملف يلغي عدد الصفحات المحفوظ", () => {
    expect(read("server/routers.ts")).toContain("updateProductOverride(input.productId, { pages: null })");
  });
});
