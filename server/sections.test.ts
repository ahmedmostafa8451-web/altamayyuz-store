import { readFileSync } from "fs";
import { describe, expect, it } from "vitest";
import { SECTIONS, SECTION_ROLES, productSection, productSectionRole } from "@/lib/catalogMeta";

const home = readFileSync(new URL("../client/src/pages/Home.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../client/src/index.css", import.meta.url), "utf8");
const base = { description: "", pages: 1 };

describe("boys and girls sections", () => {
  it("has the two main sections and nine role folders", () => {
    expect(SECTIONS).toEqual(["بنين", "بنات"]);
    expect(SECTION_ROLES).toEqual(["سجلات الوكيل", "الموجه الطلابي", "الموجه الصحي", "الأمن والسلامة", "رائد النشاط", "المدير", "الخطة التشغيلية", "الاعتماد المدرسي والتقويم الذاتي", "أخرى"]);
  });
  it("classifies products by section and folder", () => {
    expect(productSection({ ...base, title: "سجل التبليغات", category: "بنين - سجلات الوكيل", section: "بنين", role: "سجلات الوكيل" })).toBe("بنين");
    expect(productSectionRole({ ...base, title: "سجل الموجهة الصحية", category: "بنات - الموجه الصحي" })).toBe("الموجه الصحي");
    expect(productSection({ ...base, title: "خطة الإخلاء — بنات", category: "بنات - الأمن والسلامة" })).toBe("بنات");
    expect(productSectionRole({ ...base, title: "خطة الإخلاء — بنات", category: "بنات - الأمن والسلامة" })).toBe("الأمن والسلامة");
  });
  it("leaves old products without a section unclassified, not deleted", () => {
    expect(productSection({ ...base, title: "سجل وكيل الشؤون التعليمية", category: "سجلات الشؤون التعليمية" })).toBeNull();
    expect(home).toContain("catalogProducts.filter((x) => productSection(x) === section).length");
  });
  it("section click shows folders, folder click scrolls to its files", () => {
    expect(home).toContain("قسم البنين");
    expect(home).toContain("onClick={() => openSection(section)}");
    expect(home).toContain("onClick={() => openSectionFolder(activeSection, folder)}");
    expect(home).toContain('productSection(x) === openGroup.section && productSectionRole(x) === openGroup.folder');
    expect(css).toContain(".section-card.active");
  });
});
