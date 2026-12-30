import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../client/src/index.css", import.meta.url), "utf8");

describe("record cover design", () => {
  it("removes the circular shape over record covers, keeping design and title", () => {
    expect(css).toContain(".product-cover:before,.product-cover:after,.preview-cover:before,.preview-cover:after{content:none!important;display:none!important}");
    expect(css).toContain(".cover-side-wave{display:none!important}");
    expect(css).toContain(".product-cover .cover-title{position:relative;z-index:2}");
  });

  it("keeps the discount badge a small top strip, never a stretched circle over the title", () => {
    // Regression: top+bottom and left+inset-inline-start together stretched
    // the pill badge into a giant gold circle covering the record name.
    expect(css).not.toContain(".discount-badge{position:absolute;bottom:");
    expect(css).toContain(".product-cover-wrap .discount-badge{top:12px!important;bottom:auto!important;inset-inline-start:12px!important;left:auto!important;height:auto!important}");
  });
});
