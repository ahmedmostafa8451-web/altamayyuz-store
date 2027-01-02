import { readFileSync } from "fs";
import { describe, expect, it } from "vitest";
import { productTask } from "@/lib/catalogMeta";

const home = readFileSync(new URL("../client/src/pages/Home.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../client/src/index.css", import.meta.url), "utf8");
const TASKS = ["الاعتماد والتقويم", "الاختبارات النهائية", "الحضور والانضباط", "التخطيط والمتابعة", "تحليل النتائج", "حزم ومجمعات", "سجلات ونماذج"];

describe("task group cards", () => {
  it("lists all seven task groups and opens each on click", () => {
    for (const task of TASKS) expect(home).toContain(`"${task}"`);
    expect(home).toContain('onClick={() => openGroupView("task", task)}');
  });
  it("scrolls down to the products section after it renders", () => {
    expect(home).toContain('document.getElementById("products")?.scrollIntoView({ behavior: "smooth", block: "start" })');
    expect(home).toContain("requestAnimationFrame(() => requestAnimationFrame(");
    expect(css).toContain("#products{scroll-margin-top:110px}");
  });
  it("shows only that group's records, clearing other filters", () => {
    expect(home).toContain('openGroup.kind !== "task" || productTask(x) === openGroup.value');
    for (const reset of ['setSearch("")', 'setPriceFilter("all")', 'setStageFilter("كل المراحل")', 'setFormatFilter("الكل")', 'setTab("الكل")', "setFavoritesOnly(false)"])
      expect(home).toContain(reset);
  });
  it("marks the open group card active", () => {
    expect(home).toContain("aria-pressed={openGroup?.kind === \"task\"");
    expect(css).toContain(".task-group-card.active");
  });
  it("classifies sample records into their task groups", () => {
    expect(productTask({ title: "ملف الاعتماد المدرسي والشواهد", category: "الاعتماد", description: "", pages: 1 })).toBe("الاعتماد والتقويم");
    expect(productTask({ title: "مهام لجان الاختبارات", category: "الشؤون التعليمية", description: "", pages: 1 })).toBe("الاختبارات النهائية");
  });
});
