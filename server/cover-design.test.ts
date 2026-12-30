import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("../client/src/index.css", import.meta.url), "utf8");

describe("record cover design", () => {
  it("removes the circular shape over record covers, keeping design and title", () => {
    expect(css).toContain(".product-cover:before,.product-cover:after,.preview-cover:before,.preview-cover:after{content:none!important;display:none!important}");
    expect(css).toContain(".cover-side-wave{display:none!important}");
    expect(css).toContain(".product-cover .cover-title{position:relative;z-index:2}");
  });
});
