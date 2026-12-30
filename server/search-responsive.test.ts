import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const homeSource = readFileSync(resolve(process.cwd(), "client/src/pages/Home.tsx"), "utf8");
const cssSource = readFileSync(resolve(process.cwd(), "client/src/index.css"), "utf8");

describe("advanced catalog search interface", () => {
  it("renders accessible search and filter controls", () => {
    expect(homeSource).toContain('aria-label="البحث المتقدم في المنتجات"');
    expect(homeSource).toContain('aria-label="تصفية المنتجات حسب السعر"');
    expect(homeSource).toContain("إعادة ضبط");
  });

  it("includes mobile layout rules for the search toolbar", () => {
    expect(cssSource).toContain(".catalog-toolbar");
    expect(cssSource).toContain("@media (max-width:650px)");
    expect(cssSource).toContain(".catalog-search");
    expect(cssSource).toContain(".price-filter");
  });
});
