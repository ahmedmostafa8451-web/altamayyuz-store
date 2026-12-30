import { describe, expect, it } from "vitest";
import { extractCodes, extractOverall, extractPercents, pairOcrPages } from "../shared/analysisPdf";
import { REPORT_TYPES, buildReport, reportToCsv, reportToText, reportToWordHtml } from "../shared/analysisReports";
import { ANALYSIS_TOOLS, EXAMPLE, parseRows } from "../shared/analysisTools";

describe("image-only PDF reading (positional OCR pairing)", () => {
  it("pairs codes with percents in row order, as read from the real report pages", () => {
    // Observed OCR of Ahmed's self-evaluation report, pages 3 and 5.
    const reading = pairOcrPages(
      [
        { codes: [], percents: [] },
        { codes: [], percents: [] },
        {
          codes: ["1-1-1-1", "1-1-1-2", "1-2-1-1", "1-2-1-2", "1-2-1-3"],
          percents: [100, 100, 100, 100, 99.25],
        },
        {
          codes: ["1-4-1-1", "1-4-1-2", "1-4-1-3", "1-4-1-4", "1-4-1-5"],
          percents: [100, 100, 97.5, 87.75, 97.75],
        },
      ],
      "الأداء العام للمدرسة\nالتميز 93%\nأداء المدرسة وفق المجالات\n98.75% 99.5% 77.75% 97.5%",
    );
    expect(reading.overall).toBe(93);
    expect(reading.level).toBe("التميز");
    expect(reading.indicators).toHaveLength(10);
    expect(reading.indicators.find((i) => i.code === "1-4-1-4")?.percent).toBe(87.75);
    expect(reading.indicators.find((i) => i.code === "1-2-1-3")?.percent).toBe(99.25);
    expect(reading.problems).toEqual([]);
  });

  it("skips cover/chart pages so domain percents never leak into indicators", () => {
    const reading = pairOcrPages([
      { codes: [], percents: [98.75, 99.5, 77.75, 97.5] },
      { codes: ["3-1-1-1", "3-1-1-2"], percents: [61.977, 77.087] },
    ]);
    expect(reading.indicators).toEqual([
      { code: "3-1-1-1", percent: 61.977 },
      { code: "3-1-1-2", percent: 77.087 },
    ]);
  });

  it("reports count mismatches instead of silently mispairing", () => {
    const reading = pairOcrPages([
      { codes: ["1-2-1-5", "1-3-1-1", "1-3-1-2"], percents: [99.5, 98.5, 100, 97.5] },
    ]);
    expect(reading.indicators).toHaveLength(3);
    expect(reading.problems[0]).toContain("راجع الصفوف");
  });

  it("extracts codes and percents from noisy OCR text", () => {
    expect(extractCodes("1 - 1 - 1 - 1 خطة\n٣-١-١-١ قراءة")).toEqual(["1-1-1-1", "3-1-1-1"]);
    expect(extractPercents("100%\nالتميز\n99,25%")).toEqual([100, 99.25]);
    expect(extractOverall("التميز - 90 فأكثر")).toBeNull();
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
    expect(plan.table.rows[0][1]).toBe("61.977");
  });

  it("exports text, CSV and Word from the same reviewed data", () => {
    const report = buildReport("comprehensive", tool, rows, 90, meta);
    expect(reportToText(report)).toContain("3-1-1-1");
    expect(reportToCsv(report)).toContain("61.977");
    expect(reportToWordHtml(report)).toContain('dir="rtl"');
    expect(reportToWordHtml(report)).toContain("87.75");
  });
});
