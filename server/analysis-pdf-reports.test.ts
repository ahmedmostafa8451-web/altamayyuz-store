import { describe, expect, it } from "vitest";
import { overallFromReportText, overallFromTokens, pairIndicatorTokens, parseExternalEvaluationIndicators, type OcrToken } from "../shared/analysis";
import { REPORT_TYPES, buildReport, reportToCsv, reportToText, reportToWordHtml } from "../shared/analysisReports";
import { ANALYSIS_TOOLS, EXAMPLE, analyzeRows, parseRows } from "../shared/analysisTools";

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

describe("external-evaluation text layer (updated 2025 report)", () => {
  // Same storage shape as the real file: segment-reversed codes,
  // sign-first percents after long descriptions, number-first chart
  // percents in between, and a summary code list with no percents.
  const text = [
    "أبرزها 2-1-4-1 و 4-1-4-1 و 9-1-1-2",
    "وصف طويل للمؤشر الأول 1-1-1-1 شرح ممتد للنتيجة %94.00",
    "وصف المؤشر الثاني 2-1-1-1 97.50% 89.50% شرح %99.00",
    "نتائج القراءة 1-1-1-3 شرح ممتد %78.78",
    "الرياضيات 2-1-1-3 شرح %75.81",
    "الرخصة المهنية 4-1-4-1 شرح %67.25",
    "المهارات الرقمية 9-1-1-2 شرح %67.25",
    "85% التقدم للمدرسة العام الأداء",
  ].join("\n");

  it("reverses code segments and pairs sign-first percents", () => {
    expect(parseExternalEvaluationIndicators(text)).toEqual([
      { code: "1-1-1-1", percent: 94 },
      { code: "1-1-1-2", percent: 99 },
      { code: "3-1-1-1", percent: 78.78 },
      { code: "3-1-1-2", percent: 75.81 },
      { code: "1-4-1-4", percent: 67.25 },
      { code: "2-1-1-9", percent: 67.25 },
    ]);
  });

  it("reads the overall percent beside the general-performance label", () => {
    expect(overallFromReportText(text)).toBe(85);
    expect(overallFromReportText("لا توجد نتيجة هنا 50%")).toBeNull();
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

  it("gap sign is result minus target: 100 vs 90 is +10, 80 vs 90 is -10", () => {
    const gapRows = [
      { label: "فوق", value: 100, target: 90 },
      { label: "دون", value: 80, target: 90 },
      { label: "تمام", value: 90, target: 90 },
    ];
    const result = analyzeRows(gapRows, 90);
    expect(result.gaps).toEqual([
      { label: "دون", gap: -10 },
      { label: "تمام", gap: 0 },
      { label: "فوق", gap: 10 },
    ]);
    const ranking = buildReport("ranking-gaps", tool, gapRows, 90, meta);
    expect(ranking.table.rows.map((r) => r[4])).toEqual(["+10", "0", "-10"]);
    const below = buildReport("below-target", tool, gapRows, 90, meta);
    expect(below.table.rows.map((r) => r[3])).toEqual(["-10"]);
  });
});
