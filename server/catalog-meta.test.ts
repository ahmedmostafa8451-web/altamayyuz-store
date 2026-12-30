import { describe, expect, it } from "vitest";
import { activeDiscount, matchesSearch, normalizeArabic, productRole, productTask, productTypeBadge } from "@/lib/catalogMeta";

describe("catalogMeta", () => {
  it("normalizes Arabic variants and numerals", () => {
    expect(normalizeArabic("الإدارة ١٤٤٨")).toBe("الاداره 1448");
  });
  it("search expands school synonyms", () => {
    expect(matchesSearch("كشف حضور وغياب الطلاب", "سجل")).toBe(true);
    expect(matchesSearch("سجل الشواهد والإنجاز", "شاهد")).toBe(true);
    expect(matchesSearch("سجل المناوبة", "رياضيات")).toBe(false);
  });
  it("classifies by role and task", () => {
    expect(productRole({ title: "سجل خطة رائد النشاط", category: "رائد النشاط", description: "", pages: 1 })).toBe("رائد نشاط");
    expect(productRole({ title: "مجمع سجلات وكيل شؤون الطلاب", category: "سجلات شؤون الطلاب", description: "", pages: 1 })).toBe("وكيل مدرسة");
    expect(productTask({ title: "مهام لجان الاختبارات", category: "سجلات الشؤون التعليمية", description: "", pages: 1 })).toBe("الاختبارات النهائية");
    expect(productTypeBadge({ title: "حزمة التميز الشاملة", category: "الاعتماد المدرسي", description: "", pages: 1 })).toBe("حزمة ملفات");
  });
  it("discount only when real and not expired", () => {
    expect(activeDiscount(79, 99, "2999-01-01")?.percent).toBe(20);
    expect(activeDiscount(79, 99, "2000-01-01")).toBeNull();
    expect(activeDiscount(79)).toBeNull();
    expect(activeDiscount(99, 79)).toBeNull();
  });
});
