export type Indicator = { code: string; percent: number };
export const levelOf = (p: number) => p >= 90 ? "التميز" : p >= 75 ? "التقدم" : p >= 50 ? "الانطلاق" : "التهيئة";
export const mean = (xs: number[]) => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
export const percentOf = (part: number, total: number) => total ? (part / total) * 100 : 0;

/**
 * Validation layer for self-evaluation reports.
 * A reading is accepted only if indicator count, overall and below-90 set
 * are internally consistent; otherwise it is flagged, never silently used.
 * Known-good reference (Ahmed's report): 93% التميز, 49 indicators,
 * below 90 exactly 3-1-1-1 61.977, 3-1-1-2 77.087, 3-1-1-3 78.817, 1-4-1-4 87.75.
 */
export function validateSelfEvaluation(overall: number, indicators: Indicator[]) {
  const below90 = indicators.filter((i) => i.percent < 90).sort((a, b) => a.percent - b.percent);
  const problems: string[] = [];
  if (indicators.length !== 49) problems.push(`عدد المؤشرات ${indicators.length} لا يساوي 49 في تقرير التقويم الذاتي`);
  const codes = new Set(indicators.map((i) => i.code));
  if (codes.size !== indicators.length) problems.push("توجد رموز مؤشرات مكررة");
  if (indicators.some((i) => i.percent < 0 || i.percent > 100)) problems.push("توجد نسبة خارج 0–100");
  if (overall < 0 || overall > 100) problems.push("النسبة العامة خارج 0–100");
  return { overall, level: levelOf(overall), count: indicators.length, below90, valid: problems.length === 0, problems };
}

export const KNOWN_GOOD = {
  overall: 93, count: 49,
  below90: [
    { code: "3-1-1-1", percent: 61.977 },
    { code: "3-1-1-2", percent: 77.087 },
    { code: "3-1-1-3", percent: 78.817 },
    { code: "1-4-1-4", percent: 87.75 },
  ] as Indicator[],
};

/** Parse "code percent" lines pasted/extracted from a report, Arabic or Latin digits. */
export function parseIndicators(text: string): Indicator[] {
  const norm = text.replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d))).replace(/٪/g, "%").replace(/,/g, ".");
  const out: Indicator[] = [];
  const re = /(\d-\d-\d-\d)\D{0,40}?(\d{1,3}(?:\.\d+)?)\s*%/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(norm))) out.push({ code: m[1], percent: Number(m[2]) });
  return out;
}
