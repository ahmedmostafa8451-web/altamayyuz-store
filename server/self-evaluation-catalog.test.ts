import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const homeSource = readFileSync(resolve(here, "../client/src/pages/Home.tsx"), "utf8");

describe("self evaluation bundle", () => {
  it("contains the 450 SAR product and real category navigation", () => {
    expect(homeSource).toContain('title: "مجمع التقويم الذاتي"');
    expect(homeSource).toContain('category: "مجمعات خاصة"');
    expect(homeSource).toContain('price: 450');
    expect(homeSource).toContain('openGroupView("category", "مجمعات خاصة")');
  });
});


describe("results analysis product", () => {
  it("contains the 100 SAR product in the special bundles catalog", () => {
    expect(homeSource).toContain('title: "تحليل النتائج"');
    expect(homeSource).toContain('category: "مجمعات خاصة"');
    expect(homeSource).toContain('price: 100');
  });
});
