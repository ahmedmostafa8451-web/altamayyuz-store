import { readFileSync } from "node:fs";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it } from "vitest";
import { renderPreviewPages } from "./previewImages";

describe("view-only PDF preview", () => {
  it("shows server-rasterized watermarked page images, no PDF viewer/download UI", () => {
    const component = readFileSync(new URL("../client/src/components/PdfPreview.tsx", import.meta.url), "utf8");
    const routes = readFileSync(new URL("./commerceRoutes.ts", import.meta.url), "utf8");
    const home = readFileSync(new URL("../client/src/pages/Home.tsx", import.meta.url), "utf8");
    const detail = readFileSync(new URL("../client/src/pages/ProductDetail.tsx", import.meta.url), "utf8");
    // No pdf.js canvas rendering in the browser (garbles embedded Arabic subset fonts).
    expect(component).not.toContain("pdfjs");
    expect(component).not.toContain("getDocument");
    expect(component).toContain("pdf-preview-watermark");
    expect(component).toContain("draggable={false}");
    expect(component).not.toContain("<iframe");
    expect(component).not.toMatch(/<a[^>]+download|download=/);
    // Server serves page images only, never the preview PDF itself.
    expect(routes).toContain("/api/preview/:productId/page/:page.png");
    expect(routes).not.toContain("/api/preview/:productId.pdf");
    expect(home).not.toContain("<iframe title=\"معاينة PDF");
    expect(detail).not.toContain("<iframe title=\"معاينة PDF");
  });

  it("opens quick view as a full-window document and keeps preview inside the product page", () => {
    const home = readFileSync(new URL("../client/src/pages/Home.tsx", import.meta.url), "utf8");
    const detail = readFileSync(new URL("../client/src/pages/ProductDetail.tsx", import.meta.url), "utf8");
    const css = readFileSync(new URL("../client/src/index.css", import.meta.url), "utf8");
    expect(home).toContain("preview-modal-fullscreen");
    expect(home).toContain("quick-preview-document");
    expect(home).toContain("#protected-preview");
    expect(css).toContain("width:calc(100vw - 24px)");
    expect(css).toContain("height:calc(100dvh - 24px)");
    expect(detail).toContain("detail-inline-preview");
    expect(detail.indexOf('id="protected-preview"')).toBeLessThan(detail.indexOf('className="detail-sections"'));
  });

  it("rasterizes only the first 3 pages to PNG images", async () => {
    const doc = await PDFDocument.create();
    for (let i = 0; i < 6; i++) doc.addPage([595, 842]);
    const images = await renderPreviewPages(await doc.save(), 3);
    expect(images).toHaveLength(3);
    for (const image of images) {
      expect(image.subarray(0, 8)).toEqual(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
      expect(image.length).toBeGreaterThan(1000);
    }
  }, 30000);
});
