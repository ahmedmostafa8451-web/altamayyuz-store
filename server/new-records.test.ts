import { describe, expect, it } from "vitest";
import { products } from "../client/src/pages/Home";
import { productBenefit } from "../client/src/lib/catalogMeta";

describe("new records and features", () => {
  it("adds the new records from sjalat reference", () => {
    const titles = products.map((p) => p.title).join(" | ");
    for (const t of ["الوعي الفكري — ابتدائي","الوعي الفكري — متوسط","الوعي الفكري — ثانوي","التوجيه المهني","سفير الثقافة المؤسسية","الاتصال المؤسسي","المبادرات المدرسية والحملات الوطنية","مسابقات جاهزة","النشاط اللاصفي","بوربوينت برامج النشاط","الأيام والمناسبات","رصد الغياب وقت الاختبارات","حقوق المتعلمين","الدعم التعليمي المكثف","الانضباط","قيمنا حياة","الصحة المدرسية","الإذاعة المدرسية","سجلات الوكلاء","رصد السلوك المتميز"]) expect(titles).toContain(t);
    expect(products.length).toBe(94);
    expect(new Set(products.map((p) => p.id)).size).toBe(94);
  });
  it("external evaluation bundles have clear indicator counts 13/13/10/7", () => {
    const bundles = products.filter((p) => p.category === "حزم التقويم الخارجي");
    expect(bundles.map((p) => p.recordsCount)).toEqual([13, 13, 10, 7]);
    expect(productBenefit(bundles[0])).toContain("13 سجلًا/مؤشرًا");
  });
  it("stage/year/powerpoint tags data present", () => {
    expect(products.find((p) => p.id === 65)?.stage).toBe("متوسط");
    expect(products.find((p) => p.id === 84)?.powerpoint).toBe(true);
    expect(productBenefit(products.find((p) => p.id === 84)!)).toContain("بوربوينت مصاحب");
  });
});
