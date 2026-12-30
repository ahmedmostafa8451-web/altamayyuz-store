import { createRequire } from "node:module";
import { PDFiumLibrary } from "@hyzyla/pdfium";
import { PNG } from "pngjs";
import { createWorker, PSM, type Worker } from "tesseract.js";
import {
  levelOf,
  overallFromReportText,
  overallFromTokens,
  pairIndicatorTokens,
  parseExternalEvaluationIndicators,
  parseIndicators,
  parseOcrTsv,
  validateSelfEvaluation,
  type Indicator,
} from "../shared/analysis";

/**
 * PDF reading for the analysis platforms.
 *
 * The official self-evaluation report is an image-only PDF (jsPDF, one
 * JPEG per page, no text layer), so it must be OCR'd — refusing it or
 * guessing numbers from bar charts is how wrong readings (88.3%, 53
 * indicators) happen. The reliable route, verified against Ahmed's
 * report: render each page with PDFium, crop the two numeric table
 * columns (indicator code on the right, percent on the left), OCR only
 * digits with a whitelist, and pair code/percent by vertical position.
 * That reads all 49 indicators exactly, including 61.9775 / 77.0875 /
 * 78.8175 / 87.75 below 90, and the 93% overall badge on page 1.
 *
 * PDFs with a real text layer are read from the text first; OCR is the
 * fallback for image-only files. Nothing is stored: bytes live in
 * memory for the request only.
 */

export interface PdfAnalysis {
  source: "text" | "ocr";
  pages: number;
  overall: number | null;
  level: string | null;
  indicators: Indicator[];
  /** Extracted text (text layer or OCR lines) for generic tools. */
  text: string;
  validation: ReturnType<typeof validateSelfEvaluation> | null;
}

const require_ = createRequire(import.meta.url);
let libraryPromise: Promise<PDFiumLibrary> | null = null;
let workerPromise: Promise<Worker> | null = null;
let queue: Promise<unknown> = Promise.resolve();

function getLibrary() {
  libraryPromise ??= PDFiumLibrary.init();
  return libraryPromise;
}

function getWorker(): Promise<Worker> {
  workerPromise ??= (async () => {
    // Bundled language data: no CDN download at runtime.
    const eng = require_("@tesseract.js-data/eng") as { langPath: string; gzip: boolean };
    const worker = await createWorker("eng", 1, {
      langPath: eng.langPath,
      gzip: eng.gzip,
      cacheMethod: "none",
    });
    return worker;
  })();
  return workerPromise;
}

interface Box { x0: number; y0: number; x1: number; y1: number }

/** Crop a relative box from a PNG and upscale it (bilinear) for OCR. */
function cropPng(source: Buffer, box: Box, scale = 2, thresholdWhiteText = false): Buffer {
  const png = PNG.sync.read(source);
  const x0 = Math.max(0, Math.floor(box.x0 * png.width));
  const y0 = Math.max(0, Math.floor(box.y0 * png.height));
  const x1 = Math.min(png.width, Math.ceil(box.x1 * png.width));
  const y1 = Math.min(png.height, Math.ceil(box.y1 * png.height));
  const cw = Math.max(1, x1 - x0);
  const ch = Math.max(1, y1 - y0);
  const border = thresholdWhiteText ? 40 : 0;
  const out = new PNG({ width: cw * scale + border * 2, height: ch * scale + border * 2 });
  out.data.fill(255);
  for (let y = 0; y < ch * scale; y++) {
    const sy = y0 + Math.min(ch - 1, Math.floor(y / scale));
    for (let x = 0; x < cw * scale; x++) {
      const sx = x0 + Math.min(cw - 1, Math.floor(x / scale));
      const si = (sy * png.width + sx) * 4;
      const di = ((y + border) * out.width + (x + border)) * 4;
      if (thresholdWhiteText) {
        // White badge text on a saturated pill -> black on white.
        const lum = 0.299 * png.data[si] + 0.587 * png.data[si + 1] + 0.114 * png.data[si + 2];
        const v = lum > 190 ? 0 : 255;
        out.data[di] = out.data[di + 1] = out.data[di + 2] = v;
        out.data[di + 3] = 255;
      } else {
        out.data[di] = png.data[si];
        out.data[di + 1] = png.data[si + 1];
        out.data[di + 2] = png.data[si + 2];
        out.data[di + 3] = 255;
      }
    }
  }
  return PNG.sync.write(out);
}

async function ocrTokens(worker: Worker, image: Buffer, psm: PSM) {
  await worker.setParameters({
    tessedit_char_whitelist: "0123456789-.%",
    tessedit_pageseg_mode: psm,
  });
  const { data } = await worker.recognize(image, {}, { tsv: true });
  return parseOcrTsv(data.tsv ?? "");
}

async function extract(bytes: Uint8Array): Promise<PdfAnalysis> {
  if (bytes.length < 5 || Buffer.from(bytes.subarray(0, 4)).toString() !== "%PDF") {
    throw new Error("الملف ليس PDF صالحًا");
  }
  const library = await getLibrary();
  const document = await library.loadDocument(Buffer.from(bytes));
  try {
    const pages = document.getPageCount();
    if (pages > 60) throw new Error("ملف PDF كبير جدًا للتحليل (أكثر من 60 صفحة)");

    // 1) Real text layer first.
    const textParts: string[] = [];
    const rendered: Buffer[] = [];
    for (let i = 0; i < pages; i++) {
      const page = document.getPage(i);
      try {
        try { textParts.push(page.getText() || ""); } catch { textParts.push(""); }
      } finally {
        page.close();
      }
    }
    const embeddedText = textParts.join("\n");
    // Official external-evaluation reports (updated 2025) carry a text
    // layer with segment-reversed codes and sign-first percents; the
    // detailed-page parser reads all 47 indicators, where the generic
    // parser found only 10 stray pairings (mean 43%).
    const externalIndicators = parseExternalEvaluationIndicators(embeddedText);
    const useExternal = externalIndicators.length >= 10;
    const textIndicators = useExternal ? externalIndicators : parseIndicators(embeddedText);
    if (textIndicators.length >= 2) {
      const overallMatch = embeddedText.match(/(\d{1,3}(?:\.\d+)?)\s*%/);
      const overall = overallFromReportText(embeddedText)
        ?? (overallMatch ? Number(overallMatch[1]) : null);
      return {
        source: "text",
        pages,
        overall,
        level: overall !== null ? levelOf(overall) : null,
        indicators: textIndicators,
        text: embeddedText,
        // 47 is the external framework's own count, not the self-
        // evaluation 49; only the generic route is held to 49.
        validation: overall !== null
          ? validateSelfEvaluation(overall, textIndicators, useExternal ? null : 49)
          : null,
      };
    }

    // 2) Image-only PDF: render + OCR the numeric columns.
    for (let i = 0; i < pages; i++) {
      const page = document.getPage(i);
      try {
        const image = await page.render({
          scale: 2.25,
          render: async (options) => {
            const png = new PNG({ width: options.width, height: options.height });
            png.data = Buffer.from(options.data);
            return PNG.sync.write(png);
          },
        });
        rendered.push(Buffer.from(image.data));
      } finally {
        page.close();
      }
    }

    const worker = await getWorker();
    const indicators: Indicator[] = [];
    const seen = new Set<string>();
    for (let pageIndex = 0; pageIndex < rendered.length; pageIndex++) {
      const pageImage = rendered[pageIndex];
      const percentTokens = await ocrTokens(
        worker,
        cropPng(pageImage, { x0: 0.03, y0: 0.12, x1: 0.2, y1: 0.92 }),
        PSM.SINGLE_BLOCK,
      );
      const codeTokens = await ocrTokens(
        worker,
        cropPng(pageImage, { x0: 0.82, y0: 0.12, x1: 0.98, y1: 0.92 }),
        PSM.SINGLE_BLOCK,
      );
      const percentCount = percentTokens.filter((t) => /^\d{1,3}(?:\.\d+)?%$/.test(t.text) && t.confidence >= 40).length;
      const codeCount = codeTokens.filter((t) => /[1-9]-\d-\d-\d/.test(t.text)).length;
      if (percentCount > codeCount) {
        // Second pass, sparse text, wider crop: recovers codes the block
        // pass merged with neighbouring Arabic text.
        codeTokens.push(...await ocrTokens(worker, cropPng(pageImage, { x0: 0.79, y0: 0.12, x1: 0.98, y1: 0.92 }), PSM.SPARSE_TEXT));
      }
      for (const indicator of pairIndicatorTokens(codeTokens, percentTokens)) {
        if (!seen.has(indicator.code)) {
          seen.add(indicator.code);
          indicators.push(indicator);
        }
      }
    }

    // Overall badge on page 1 (white "93%" on a green pill).
    let overall: number | null = null;
    if (rendered[0]) {
      const badge = cropPng(rendered[0], { x0: 0.065, y0: 0.398, x1: 0.16, y1: 0.437 }, 2, true);
      overall = overallFromTokens(await ocrTokens(worker, badge, PSM.SPARSE_TEXT));
    }

    const text = indicators.map((i) => `${i.code},${i.percent},90`).join("\n");
    return {
      source: "ocr",
      pages,
      overall,
      level: overall !== null ? levelOf(overall) : null,
      indicators,
      text,
      validation: overall !== null && indicators.length ? validateSelfEvaluation(overall, indicators) : null,
    };
  } finally {
    document.destroy();
  }
}

/** Extract indicators/overall from a PDF. Serialized: PDFium + OCR worker are shared. */
export function extractPdfAnalysis(bytes: Uint8Array): Promise<PdfAnalysis> {
  const result = queue.then(() => extract(bytes), () => extract(bytes));
  queue = result.catch(() => undefined);
  return result;
}
