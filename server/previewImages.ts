import { PDFiumLibrary } from "@hyzyla/pdfium";
import { PNG } from "pngjs";
import { makeWatermarkedPreview } from "./previewPdf";

/**
 * Server-side preview rasterization.
 *
 * Why not pdf.js in the browser? For PDFs whose Arabic text uses embedded
 * subset CID fonts (e.g. WeasyPrint output with Noto Kufi/Sans Arabic),
 * pdf.js canvas rendering in Chrome draws glyph-by-glyph with a fallback
 * font when the embedded subset is not applied via FontFace, so Arabic
 * letters appear isolated/separated and overlapping. The same file renders
 * correctly in Poppler, MuPDF and PDFium. Rasterizing the first pages on
 * the server with PDFium (Chrome's own PDF engine) makes the preview
 * readable for every visitor and keeps the PDF itself out of the browser:
 * no viewer toolbar, no download/print UI, only watermarked page images.
 */

let libraryPromise: Promise<PDFiumLibrary> | null = null;
let queue: Promise<unknown> = Promise.resolve();

function getLibrary() {
  libraryPromise ??= PDFiumLibrary.init();
  return libraryPromise;
}

/** Render the first `maxPages` pages of a PDF to watermarked PNG buffers. */
export function renderPreviewPages(source: Uint8Array, maxPages = 3): Promise<Buffer[]> {
  const run = async (): Promise<Buffer[]> => {
    const { bytes, pages } = await makeWatermarkedPreview(source, maxPages);
    const library = await getLibrary();
    const document = await library.loadDocument(Buffer.from(bytes));
    try {
      const images: Buffer[] = [];
      for (let index = 0; index < Math.min(pages, document.getPageCount()); index++) {
        const page = document.getPage(index);
        try {
          const image = await page.render({
            scale: 2.25,
            render: async (options) => {
              const png = new PNG({ width: options.width, height: options.height });
              png.data = Buffer.from(options.data);
              return PNG.sync.write(png);
            },
          });
          images.push(Buffer.from(image.data));
        } finally {
          page.close();
        }
      }
      return images;
    } finally {
      document.destroy();
    }
  };
  // PDFium WASM instance is shared; serialize renders.
  const result = queue.then(run, run);
  queue = result.catch(() => undefined);
  return result;
}
