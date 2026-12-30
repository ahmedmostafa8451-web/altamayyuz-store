import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const homeSource = readFileSync(resolve(here, "../client/src/pages/Home.tsx"), "utf8");

describe("operations plan bundle", () => {
  it("contains the 499 SAR product and category navigation", () => {
    expect(homeSource).toContain('title: "مجمع الخطة التشغيلية ومتابعة التنفيذ والبرامج"');
    expect(homeSource).toContain('category: "مجمعات خاصة"');
    expect(homeSource).toContain('price: 499');
    expect(homeSource).toContain('openGroupView("category", "مجمعات خاصة")');
  });
});
