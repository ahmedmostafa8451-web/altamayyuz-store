import { describe,it,expect } from "vitest";
import { ANALYSIS_TOOLS, EXAMPLE, analyzeRows, parseRows } from "../shared/analysisTools";
describe("analysis platform",()=>{
 it("23 tools unique slugs",()=>{expect(ANALYSIS_TOOLS).toHaveLength(23);expect(new Set(ANALYSIS_TOOLS.map(t=>t.slug)).size).toBe(23)});
 it.each(ANALYSIS_TOOLS.map(t=>[t.slug,t] as const))("%s parses example and computes",(_slug,tool)=>{
   const rows=parseRows(EXAMPLE); expect(rows.length).toBeGreaterThanOrEqual(4);
   const r=analyzeRows(rows,tool.threshold||90); expect(r.count).toBe(rows.length); expect(r.average).toBeGreaterThan(0); expect(r.recommendations.length).toBeGreaterThan(0);
 });
 it("known-good below90",()=>{const r=analyzeRows(parseRows(EXAMPLE),90);expect(r.below.map(x=>x.label)).toEqual(["3-1-1-1","3-1-1-2","3-1-1-3","1-4-1-4"])});
});
