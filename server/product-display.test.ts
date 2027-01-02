import { readFileSync } from "fs";
import { describe, expect, it } from "vitest";
import { baseProductTitle, sectionVariants, whatsappOrderLink } from "@/lib/catalogMeta";

const detail = readFileSync(new URL("../client/src/pages/ProductDetail.tsx", import.meta.url), "utf8");
const preview = readFileSync(new URL("../client/src/components/PdfPreview.tsx", import.meta.url), "utf8");
const css = readFileSync(new URL("../client/src/index.css", import.meta.url), "utf8");
const base = { description: "", pages: 4, price: 40 };

describe("files-custom inspired product display", () => {
  it("finds boys and girls variants of the same record", () => {
    const products = [
      { ...base, id: 1, title: "سجل التبليغات — بنين", category: "بنين - سجلات الوكيل" },
      { ...base, id: 2, title: "سجل التبليغات — بنات", category: "بنات - سجلات الوكيل" },
      { ...base, id: 3, title: "سجل آخر — بنات", category: "بنات - سجلات الوكيل" },
    ];
    const v = sectionVariants(products, products[0]);
    expect(v["بنين"]?.id).toBe(1);
    expect(v["بنات"]?.id).toBe(2);
    expect(baseProductTitle("سجل التبليغات — بنين")).toBe("سجل التبليغات");
  });
  it("whatsapp order message carries product, section and price", () => {
    const link = whatsappOrderLink({ ...base, title: "سجل التبليغات — بنين", category: "بنين - سجلات الوكيل" });
    const text = decodeURIComponent(link.split("text=")[1]);
    expect(link.startsWith("https://wa.me/966567054778?text=")).toBe(true);
    expect(text).toContain("سجل التبليغات — بنين");
    expect(text).toContain("قسم بنين");
    expect(text).toContain("40.00 ر.س");
  });
  it("product page has variant picker, badges, file cards and whatsapp button", () => {
    expect(detail).toContain("اختر نسختك");
    expect(detail).toContain("selection-badges");
    expect(detail).toContain("file-cards");
    expect(detail).toContain("اطلبها عبر واتساب");
    expect(css).toContain(".variant-option.selected");
  });
  it("preview is facing pages with counter, fullscreen and watermark, no download", () => {
    expect(preview).toContain("pdf-preview-spread");
    expect(preview).toContain("pdf-preview-counter");
    expect(preview).toContain("requestFullscreen");
    expect(preview).toContain("التميز · معاينة فقط");
    expect(preview).not.toContain("download=");
  });
});
