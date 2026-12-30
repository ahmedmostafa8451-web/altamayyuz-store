import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("view-only PDF preview", () => {
  it("renders pages to canvas with watermark and no PDF viewer/download UI", () => {
    const component = readFileSync(new URL("../client/src/components/PdfPreview.tsx", import.meta.url), "utf8");
    const home = readFileSync(new URL("../client/src/pages/Home.tsx", import.meta.url), "utf8");
    const detail = readFileSync(new URL("../client/src/pages/ProductDetail.tsx", import.meta.url), "utf8");
    expect(component).toContain("getDocument");
    expect(component).toContain("Math.min(3, pdf.numPages)");
    expect(component).toContain("pdf-preview-watermark");
    expect(component).not.toContain("<iframe");
    expect(component).not.toMatch(/<a[^>]+download|download=/);
    expect(home).not.toContain("<iframe title=\"معاينة PDF");
    expect(detail).not.toContain("<iframe title=\"معاينة PDF");
  });
});
