import { describe, expect, it } from "vitest";
import { exportIndicators, importIndicators, parseIndicators, parsePercent, validateSelfEvaluation, KNOWN_GOOD } from "@shared/analysis";

describe("analysis import/export and number reading", () => {
  it("reads Arabic-Indic digits, ٫ decimal and ٪ before number", () => {
    expect(parseIndicators("٣-١-١-١ ٪٦١٫٩٧٧")).toEqual([{ code: "3-1-1-1", percent: 61.977 }]);
    expect(parseIndicators("۳-۱-۱-۲ ۷۷٫۰۸۷٪")).toEqual([{ code: "3-1-1-2", percent: 77.087 }]);
  });
  it("reads comma decimal, dotted code, reversed order and bare percent", () => {
    expect(parseIndicators("3.1.1.3: 78,817%")).toEqual([{ code: "3-1-1-3", percent: 78.817 }]);
    expect(parseIndicators("87.75% المؤشر 1-4-1-4")).toEqual([{ code: "1-4-1-4", percent: 87.75 }]);
    expect(parseIndicators("1-4-1-4 87.75")).toEqual([{ code: "1-4-1-4", percent: 87.75 }]);
  });
  it("parsePercent handles fraction and rejects out of range", () => {
    expect(parsePercent("٠٫٩٣")).toBe(93);
    expect(parsePercent("93,5%")).toBe(93.5);
    expect(parsePercent("150%")).toBeNull();
  });
  it("export/import round-trips JSON and CSV", () => {
    const list = KNOWN_GOOD.below90;
    expect(importIndicators(exportIndicators(list, "json"))).toEqual(list);
    expect(importIndicators(exportIndicators(list, "csv"))).toEqual(list);
  });
  it("validation rejects conflicting reading 88.3 / 53", () => {
    const fake = Array.from({ length: 53 }, (_, i) => ({ code: `1-1-1-${(i % 9) + 1}`, percent: 50 }));
    const r = validateSelfEvaluation(88.3, fake);
    expect(r.valid).toBe(false);
    expect(r.problems.length).toBeGreaterThan(0);
  });
});
