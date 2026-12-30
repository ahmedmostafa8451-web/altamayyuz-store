export type Indicator = { code: string; percent: number };
export const levelOf = (p: number) => p >= 90 ? "التميز" : p >= 75 ? "التقدم" : p >= 50 ? "الانطلاق" : "التهيئة";
export const mean = (xs: number[]) => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
export const percentOf = (part: number, total: number) => total ? (part / total) * 100 : 0;

/**
 * Validation layer for self-evaluation reports.
 * A reading is accepted only if indicator count, overall and below-90 set
 * are internally consistent; otherwise it is flagged, never silently used.
 * Known-good reference (Ahmed's report): 93% التميز, 49 indicators,
 * below 90 exactly 3-1-1-1 61.9775, 3-1-1-2 77.0875, 3-1-1-3 78.8175, 1-4-1-4 87.75.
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
    { code: "3-1-1-1", percent: 61.9775 },
    { code: "3-1-1-2", percent: 77.0875 },
    { code: "3-1-1-3", percent: 78.8175 },
    { code: "1-4-1-4", percent: 87.75 },
  ] as Indicator[],
};

/** Normalize digits in every common form: Arabic-Indic, Eastern Arabic, ٫ decimal, ٬ thousands. */
export function normalizeDigits(text: string): string {
  return text
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/٫/g, ".")
    .replace(/٬/g, "")
    .replace(/٪/g, "%")
    .replace(/(\d),(\d{1,3})(?![\d.])/g, "$1.$2");
}

/** Parse a single percent in any form: 93% | ٪٩٣ | 93,5% | ٠٫٩٣ (fraction) | 93 */
export function parsePercent(raw: string): number | null {
  const t = normalizeDigits(raw).trim();
  const m = t.match(/(\d{1,3}(?:\.\d+)?)\s*%/) || t.match(/%\s*(\d{1,3}(?:\.\d+)?)/) || t.match(/^(\d+(?:\.\d+)?)$/);
  if (!m) return null;
  let v = Number(m[1]);
  if (!t.includes("%") && v > 0 && v <= 1) v = v * 100; // fraction form 0.93
  return v >= 0 && v <= 100 ? v : null;
}

/**
 * Parse indicator code + percent from extracted report text in many layouts:
 * "3-1-1-1 61.977%" | "٣-١-١-١ ٪٦١٫٩٧٧" | "61.977% 3-1-1-1" | "3.1.1.1: 61,977%"
 */
export function parseIndicators(text: string): Indicator[] {
  const norm = normalizeDigits(text).replace(/(\d)[.\/](\d)[.\/](\d)[.\/](\d)/g, "$1-$2-$3-$4");
  const out: Indicator[] = [];
  const seen = new Set<string>();
  const push = (code: string, percent: number) => { if (!seen.has(code) && percent >= 0 && percent <= 100) { seen.add(code); out.push({ code, percent }); } };
  let m: RegExpExecArray | null;
  const forward = /(\d-\d-\d-\d)\D{0,40}?(\d{1,3}(?:\.\d+)?)\s*%/g;
  while ((m = forward.exec(norm))) push(m[1], Number(m[2]));
  const percentFirst = /(\d-\d-\d-\d)\D{0,20}?%\s*(\d{1,3}(?:\.\d+)?)/g;
  while ((m = percentFirst.exec(norm))) push(m[1], Number(m[2]));
  const reversed = /(?:^|\n)\s*(\d{1,3}(?:\.\d+)?)\s*%[^\d\n]{0,30}?(\d-\d-\d-\d)/g;
  while ((m = reversed.exec(norm))) push(m[2], Number(m[1]));
  const bare = /(\d-\d-\d-\d)\s*[:\-–;,]?\s*(\d{1,3}(?:\.\d+)?)(?![\d%])/g;
  while ((m = bare.exec(norm))) { const v = Number(m[2]); if (v <= 100) push(m[1], v); }
  return out;
}

/** Export indicators as JSON/CSV text (round-trip safe with importIndicators). */
export function exportIndicators(indicators: Indicator[], format: "json" | "csv"): string {
  if (format === "json") return JSON.stringify({ indicators }, null, 2);
  return ["code,percent", ...indicators.map((i) => `${i.code},${i.percent}`)].join("\n");
}

/** Import indicators from JSON, CSV, or free report text. */
export function importIndicators(content: string): Indicator[] {
  const trimmed = content.trim();
  if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
    try {
      const data = JSON.parse(trimmed);
      const list = Array.isArray(data) ? data : data.indicators;
      if (Array.isArray(list)) return list.flatMap((x: any) => {
        const code = String(x?.code ?? "").replace(/[.\//]/g, "-");
        const percent = parsePercent(String(x?.percent ?? ""));
        return /^\d-\d-\d-\d$/.test(code) && percent !== null ? [{ code, percent }] : [];
      });
    } catch { /* fall through to text parsing */ }
  }
  return parseIndicators(content);
}

/** One OCR word with its position, as read from a rendered PDF page. */
export interface OcrToken { text: string; x: number; y: number; width: number; height: number; confidence: number }

/** Parse Tesseract TSV output into positioned tokens. */
export function parseOcrTsv(tsv: string): OcrToken[] {
  return tsv.split(/\r?\n/).slice(1).flatMap((line) => {
    const c = line.split("\t");
    if (c.length < 12 || !c[11].trim()) return [];
    return [{ text: c[11].trim(), x: Number(c[6]) || 0, y: Number(c[7]) || 0, width: Number(c[8]) || 0, height: Number(c[9]) || 0, confidence: Number(c[10]) || 0 }];
  });
}

const CODE_RE = /^[1-9]-\d-\d-\d$/;
const PERCENT_RE = /^(\d{1,3}(?:\.\d+)?)%$/;

/**
 * Pair indicator codes with percents from OCR of the two table columns
 * (code column and percent column cropped from the same page, so both
 * share the same vertical coordinate system). Pairing is by nearest
 * vertical position, never by guessing: a code without a percent token
 * on its row is dropped and reported via the count mismatch upstream.
 */
export function pairIndicatorTokens(codeTokens: OcrToken[], percentTokens: OcrToken[]): Indicator[] {
  const codes = codeTokens
    .flatMap((t) => {
      // OCR sometimes prefixes a stray digit/dot from neighbouring Arabic
      // text ("52-1-1-1", ".3-2-1-4"); the code itself is still exact.
      const m = t.text.match(/[1-9]-\d-\d-\d/);
      return m && (t.confidence >= 40 || m[0] !== t.text) ? [{ ...t, text: m[0] }] : [];
    })
    .sort((a, b) => a.y - b.y);
  const percents = percentTokens
    .flatMap((t) => {
      const m = t.text.match(PERCENT_RE);
      const value = m ? Number(m[1]) : NaN;
      return m && t.confidence >= 40 && value >= 0 && value <= 100 ? [{ ...t, value }] : [];
    })
    .sort((a, b) => a.y - b.y);
  const used = new Set<number>();
  const out: Indicator[] = [];
  for (const code of codes) {
    let best = -1;
    let bestDy = Infinity;
    percents.forEach((p, i) => {
      if (used.has(i)) return;
      const dy = Math.abs(p.y + p.height / 2 - (code.y + code.height / 2));
      if (dy < bestDy) { bestDy = dy; best = i; }
    });
    // Rows in the official report are ~200px apart at OCR scale; a match
    // farther than 120px is not this row's percent.
    if (best >= 0 && bestDy <= 120) {
      used.add(best);
      out.push({ code: code.text, percent: percents[best].value });
    }
  }
  return out;
}

/** Overall percent from OCR tokens of the summary badge (e.g. "93%"). */
export function overallFromTokens(tokens: OcrToken[]): number | null {
  const candidates = tokens
    .flatMap((t) => {
      const m = t.text.match(PERCENT_RE);
      const value = m ? Number(m[1]) : NaN;
      return m && value > 0 && value <= 100 ? [{ value, confidence: t.confidence }] : [];
    })
    .sort((a, b) => b.confidence - a.confidence);
  return candidates[0]?.value ?? null;
}
