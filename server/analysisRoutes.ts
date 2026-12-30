import express, { type Express } from "express";
import { extractPdfAnalysis } from "./analysisPdf";

/**
 * Analysis PDF upload: the browser sends the raw PDF bytes, the server
 * reads it (text layer, or OCR for image-only reports) and returns the
 * indicators. The file is processed in memory only and never stored.
 */
export function registerAnalysisRoutes(app: Express) {
  app.post(
    "/api/analysis/pdf",
    express.raw({ type: ["application/pdf", "application/octet-stream"], limit: "25mb" }),
    async (req, res) => {
      try {
        const body = req.body as Buffer;
        if (!body || !Buffer.isBuffer(body) || body.length === 0) {
          return res.status(400).json({ error: "لم يصل ملف PDF" });
        }
        const result = await extractPdfAnalysis(body);
        if (!result.indicators.length && !result.text.trim()) {
          return res.status(422).json({ error: "لم تُستخرج مؤشرات أو نسب من ملف PDF؛ تحقق أن الملف هو تقرير التقويم أو جدول نسب واضح" });
        }
        return res.json(result);
      } catch (e) {
        return res.status(500).json({ error: e instanceof Error ? e.message : "تعذرت قراءة ملف PDF" });
      }
    },
  );
}
