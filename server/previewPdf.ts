import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";

/** Partial public preview: first pages only, watermarked on every page. */
export async function makeWatermarkedPreview(source: Uint8Array, maxPages = 3, watermark = "ALTAMAYYUZ - PREVIEW") {
  const src = await PDFDocument.load(source, { ignoreEncryption: true });
  const out = await PDFDocument.create();
  const count = Math.min(maxPages, src.getPageCount());
  const pages = await out.copyPages(src, Array.from({ length: count }, (_, i) => i));
  const font = await out.embedFont(StandardFonts.HelveticaBold);
  for (const page of pages) {
    out.addPage(page);
    const { width, height } = page.getSize();
    page.drawText(watermark, {
      x: width / 2 - 170, y: height / 2, size: 34, font,
      color: rgb(0.79, 0.64, 0.42), opacity: 0.35, rotate: degrees(35),
    });
    page.drawText("Preview only - full Word + PDF after payment", {
      x: 36, y: 28, size: 10, font, color: rgb(0.08, 0.18, 0.24), opacity: 0.8,
    });
  }
  out.setTitle("Altamayyuz protected preview");
  return { bytes: await out.save(), pages: count, totalPages: src.getPageCount() };
}
