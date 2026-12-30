import { describe, expect, it } from "vitest";
import { overallFromTokens, pairIndicatorTokens, type OcrToken } from "../shared/analysis";
import { REPORT_TYPES, buildReport, reportToCsv, reportToText, reportToWordHtml } from "../shared/analysisReports";
import { ANALYSIS_TOOLS, EXAMPLE, parseRows } from "../shared/analysisTools";

const tok = (text: string, y: number): OcrToken => ({ text, x: 0, y, width: 80, height: 30, confidence: 95 });

describe("image-only PDF reading (positional OCR pairing)", () => {
  it("pairs codes with percents by row position, as in the real report", () => {
    const codes = ["1-1-1-1", "1-1-1-2", "1-2-1-1", "1-2-1-2", "1-2-1-3"].map((c, i) => tok(c, i * 200));
    const pcts = ["100%", "100%", "100%", "100%", "99.25%"].map((c, i) => tok(c, i * 200 + 4));
    expect(pairIndicatorTokens(codes, pcts)).toEqual([
      { code: "1-1-1-1", percent: 100 },
      { code: "1-1-1-2", percent: 100 },
      { code: "1-2-1-1", percent: 100 },
      { code: "1-2-1-2", percent: 100 },
      { code: "1-2-1-3", percent: 99.25 },
    ]);
    const low = pairIndicatorTokens([tok("1-4-1-4", 0)], [tok("87.75%", 2)]);
    expect(low).toEqual([{ code: "1-4-1-4", percent: 87.75 }]);
  });

  it("drops a code whose row percent was not read, never guesses", () => {
    expect(pairIndicatorTokens([tok("3-1-1-1", 0)], [tok("61.977%", 900)])).toEqual([]);
  });

  it("reads the overall badge percent", () => {
    expect(overallFromTokens([tok("93%", 0)])).toBe(93);
    expect(overallFromTokens([tok("التميز", 0)])).toBeNull();
  });
});

describe("report output menu", () => {
  const tool = ANALYSIS_TOOLS.find((t) => t.slug === "eval-report")!;
  const rows = parseRows(EXAMPLE);
  const meta = { title: "تحليل تقرير التقويم المدرسي", school: "متوسطة العناية الأهلية", overall: 93, date: "2026-12-30" };

  it("every tool exposes the full report menu", () => {
    expect(REPORT_TYPES.map((t) => t.kind)).toEqual([
      "comprehensive", "summary", "below-target", "improvement-plan", "ranking-gaps", "data-sheet",
    ]);
    for (const t of ANALYSIS_TOOLS) {
      for (const type of REPORT_TYPES) {
        const report = buildReport(type.kind, t, rows, 90, meta);
        expect(report.name).toBe(type.name);
        expect(report.lines.join(" ")).toContain("93%");
      }
    }
  });

  it("below-target and improvement plan list exactly the four below 90", () => {
    const below = buildReport("below-target", tool, rows, 90, meta);
    expect(below.table.rows.map((r) => r[0])).toEqual(["3-1-1-1", "3-1-1-2", "3-1-1-3", "1-4-1-4"]);
    const plan = buildReport("improvement-plan", tool, rows, 90, meta);
    expect(plan.table.head).toContain("إجراء التحسين");
    expect(plan.table.rows).toHaveLength(4);
    expect(plan.table.rows[0][1]).toBe("61.9775");
  });

  it("exports text, CSV and Word from the same reviewed data", () => {
    const report = buildReport("comprehensive", tool, rows, 90, meta);
    expect(reportToText(report)).toContain("3-1-1-1");
    expect(reportToCsv(report)).toContain("61.9775");
    expect(reportToWordHtml(report)).toContain('dir="rtl"');
    expect(reportToWordHtml(report)).toContain("87.75");
  });
});
