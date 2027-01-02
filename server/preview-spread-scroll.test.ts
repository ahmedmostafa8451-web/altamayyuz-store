import { describe, expect, it } from "vitest";
import { readFileSync } from "fs";
const preview = readFileSync(new URL("../client/src/components/PdfPreview.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../client/src/index.css", import.meta.url), "utf8");
describe("preview flip scroll", () => {
  it("scrolls to preview top on flip and resets fullscreen scroll", () => {
    expect(preview).toContain('scrollIntoView({ block: "start"');
    expect(preview).toContain("root.scrollTop = 0");
  });
  it("caps page height so both pages show whole", () => {
    expect(css).toContain("max-height:76dvh");
    expect(css).toContain("max-height:82dvh");
    expect(css).toContain("object-fit:contain");
  });
});
