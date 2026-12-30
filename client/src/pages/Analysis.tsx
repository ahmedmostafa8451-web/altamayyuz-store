import { useMemo, useState } from "react";
import { ArrowRight, BarChart3, CheckCircle2, ShieldAlert, GraduationCap, ClipboardList, ScanLine, FileBarChart, IdCard, Target, RefreshCcw, Brain, Sparkles, Scale, School, Compass, GitCompareArrows, ListOrdered, Hammer, Eye, Landmark, TrendingUp, FileCheck2, Search, X, ExternalLink } from "lucide-react";
import { Link } from "wouter";
import { KNOWN_GOOD, exportIndicators, importIndicators, mean, normalizeDigits, parseIndicators, validateSelfEvaluation } from "@shared/analysis";

const groups = [
  { title: "نتائج الطلاب والاختبارات", tools: ["تحليل نتائج الطلاب", "تحليل الاختبار التشخيصي", "تحليل نتائج اختبارات ZipGrade", "تحليل نتائج الاختبارات"] },
  { title: "البطاقات الوطنية", tools: ["تحليل بطاقة نافس", "مستهدفات نافس", "محلل انعكاس نافس على نواتج التعلم", "تحليل بطاقة القدرات والتحصيلي", "منصة متقدمة لتحليل بطاقة القدرات والتحصيلي مع خطة التحسين", "تحليل نتائج الاختبارات المعيارية"] },
  { title: "التقويم المدرسي", tools: ["تحليل تقرير التقويم المدرسي", "تحليل واقع المدرسة", "بوصلة التميز لتحليل التقرير المدرسي", "الفجوات والفروق بين تقريرين"] },
  { title: "تحليل تقرير التقويم وخطة التحسين", tools: ["خطط التحسين على غرار الشكل الرسمي بمنصة تميز", "خطة التحسين الذكية بالقالب الجديد", "ترتيب مؤشرات تقرير التقويم", "بناء خطة التحسين الذكية من التقرير", "توليد خطة الممارسات الإشرافية", "بنك خطط التحسين الذكية", "الممارسات الإشرافية الذكية لمؤشرات الانطلاق والتهيئة", "توليد خطة تحسين استمارة البناء", "استمارة تنفيذ خطة التحسين في مجالات الممارسات الإشرافية"] },
];

const TOOL_ICONS = [GraduationCap, ClipboardList, ScanLine, FileBarChart, IdCard, Target, RefreshCcw, Brain, Sparkles, Scale, FileBarChart, School, Compass, GitCompareArrows, ListOrdered, Sparkles, ListOrdered, Hammer, Eye, Landmark, TrendingUp, FileCheck2, ClipboardList];
const TOOL_KEYS: Record<string, string> = {
  "تحليل نتائج الطلاب": "student-results", "تحليل الاختبار التشخيصي": "diagnostic", "تحليل نتائج اختبارات ZipGrade": "zipgrade", "تحليل نتائج الاختبارات": "exam-results",
  "تحليل بطاقة نافس": "nafes", "مستهدفات نافس": "nafes-targets", "محلل انعكاس نافس على نواتج التعلم": "nafes-reflection", "تحليل بطاقة القدرات والتحصيلي": "qudrat",
  "منصة متقدمة لتحليل بطاقة القدرات والتحصيلي مع خطة التحسين": "qudrat-advanced", "تحليل نتائج الاختبارات المعيارية": "standardized-results",
  "تحليل تقرير التقويم المدرسي": "eval-report", "تحليل واقع المدرسة": "school-reality", "بوصلة التميز لتحليل التقرير المدرسي": "compass", "الفجوات والفروق بين تقريرين": "gaps",
  "خطط التحسين على غرار الشكل الرسمي بمنصة تميز": "tamayoz", "خطة التحسين الذكية بالقالب الجديد": "plan-new", "ترتيب مؤشرات تقرير التقويم": "rank-indicators",
  "بناء خطة التحسين الذكية من التقرير": "build-plan", "توليد خطة الممارسات الإشرافية": "supervisory", "بنك خطط التحسين الذكية": "plan-bank",
  "الممارسات الإشرافية الذكية لمؤشرات الانطلاق والتهيئة": "supervisory-low", "توليد خطة تحسين استمارة البناء": "build-form",
  "استمارة تنفيذ خطة التحسين في مجالات الممارسات الإشرافية": "execution-form",
};
const ALL_TOOLS = groups.flatMap((g) => g.tools.map((name) => ({ name, group: g.title })));

export default function Analysis() {
  const [overall, setOverall] = useState("93");
  const [text, setText] = useState(KNOWN_GOOD.below90.map((i) => `${i.code} ${i.percent}%`).join("\n"));
  const [query, setQuery] = useState("");
  const [groupFilter, setGroupFilter] = useState("الكل");
  const [selected, setSelected] = useState<string | null>(null);
  const [toolResult, setToolResult] = useState<string | null>(null);
  const analyzeFile = async (f: File) => {
    const raw = await f.text().catch(() => "");
    const indicators = parseIndicators(raw);
    const numbers = (normalizeDigits(raw).match(/\d{1,3}(?:\.\d+)?\s*%/g) ?? []).map((x) => Number(x.replace("%", ""))).filter((n) => n >= 0 && n <= 100);
    const values = indicators.length ? indicators.map((i) => i.percent) : numbers;
    if (!values.length) { setToolResult(`تعذر استخراج أرقام من «${f.name}». جرّب ملف CSV أو نص أو JSON، أو افتح المنصة كاملة لرفع PDF/Excel.`); return; }
    const below = indicators.filter((i) => i.percent < 90);
    setToolResult(`تم تحليل «${f.name}» بأداة ${selected}: ${values.length} قيمة/مؤشر، المتوسط ${mean(values).toFixed(2)}%، الأعلى ${Math.max(...values)}%، الأدنى ${Math.min(...values)}%${below.length ? `، دون 90: ${below.map((i) => `${i.code} (${i.percent}%)`).join("، ")}` : ""}.`);
    if (indicators.length) setText(indicators.map((i) => `${i.code} ${i.percent}%`).join("\n"));
  };
  const visibleTools = ALL_TOOLS.map((t, i) => ({ ...t, index: i })).filter((t) => (groupFilter === "الكل" || t.group === groupFilter) && (!query.trim() || t.name.includes(query.trim())));
  const result = useMemo(() => validateSelfEvaluation(Number(overall) || 0, parseIndicators(text)), [overall, text]);
  return (
    <div dir="rtl" className="analysis-page">
      <header className="admin-page-header">
        <Link href="/" className="admin-back"><ArrowRight size={17} /> العودة للمتجر</Link>
        <div className="admin-page-brand"><span className="brand-mark"><BarChart3 size={19} /></span><div><strong>منصة التحليل</strong><small>بجوار الملفات الإدارية والمدرسية</small></div></div>
      </header>
      <main className="analysis-content">
        <section className="analysis-hero">
          <span className="section-kicker">أدوات التميز التحليلية</span>
          <h1>منصات التحليل — 23 أداة</h1>
          <p>نتائج الطلاب، نافس، القدرات والتحصيلي، التقويم المدرسي وخطط التحسين، بألوان متجر التميز. تعمل الأدوات محليًا في متصفحك.</p>
          <a className="primary-button" href="/analysis-tools/index.html" target="_blank" rel="noreferrer">فتح منصات التحليل كاملة</a>
        </section>
        <section className="analysis-tools-section">
          <div className="analysis-toolbar">
            <label className="catalog-search"><Search size={18} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث في أدوات التحليل..." aria-label="بحث أدوات التحليل" />{query && <button type="button" onClick={() => setQuery("")} aria-label="مسح"><X size={16} /></button>}</label>
            <div className="product-tabs">{["الكل", ...groups.map((g) => g.title)].map((g) => <button key={g} className={groupFilter === g ? "selected" : ""} onClick={() => setGroupFilter(g)}>{g}</button>)}</div>
          </div>
          <div className="tool-icon-grid">
            {visibleTools.map((tool) => { const Icon = TOOL_ICONS[tool.index % TOOL_ICONS.length]; return (
              <button key={tool.name} className={`tool-icon-card ${selected === tool.name ? "active" : ""}`} onClick={() => setSelected(tool.name)} aria-label={`فتح أداة ${tool.name}`}>
                <span className="tool-icon"><Icon size={30} /></span>
                <strong>{tool.name}</strong>
                <small>{tool.group}</small>
                <span className="tool-open">افتح الأداة</span>
              </button> ); })}
          </div>
          {visibleTools.length === 0 && <div className="empty-state">لا أدوات مطابقة للبحث.</div>}
          {selected && <div className="tool-viewer">
            <div className="tool-viewer-head"><h2>{selected}</h2><div><a className="outline-button" href={`/analysis-tools/index.html#tool=${TOOL_KEYS[selected] ?? ""}`} target="_blank" rel="noreferrer"><ExternalLink size={15} /> فتح في نافذة مستقلة</a><button className="icon-button" onClick={() => setSelected(null)} aria-label="إغلاق الأداة"><X size={18} /></button></div></div>
            <div className="analysis-io"><label className="primary-button">ارفع ملفًا لتحليله بهذه الأداة<input type="file" accept=".csv,.txt,.json,.xlsx,.docx,.pdf" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) analyzeFile(f); }} /></label></div>
            {toolResult && <div className="analysis-ok"><CheckCircle2 size={18} /><span>{toolResult}</span></div>}
            <iframe key={selected} title={selected} src={`/analysis-tools/index.html#tool=${TOOL_KEYS[selected] ?? ""}`} className="analysis-frame" />
          </div>}
        </section>
        {selected?.includes("خطط التحسين") && <section className="analysis-check">
          <h2><ShieldAlert size={20} /> تحقق قراءة تقرير التقويم الذاتي</h2>
          <p>لا تُعتمد أي قراءة آلية قبل التحقق: النتيجة المعروفة 93% «التميز»، 49 مؤشرًا، وأربعة فقط دون 90. الصق المؤشرات المستخرجة بصيغة «الرمز النسبة%» للتحقق الحسابي.</p>
          <label>النسبة العامة %<input value={overall} onChange={(e) => setOverall(e.target.value)} inputMode="decimal" /></label>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} />
          <div className="analysis-io">
            <label className="outline-button">استيراد ملف (JSON/CSV/نص)<input type="file" accept=".json,.csv,.txt" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (!f) return; const list = importIndicators(await f.text()); setText(list.map((i) => `${i.code} ${i.percent}%`).join("\n")); }} /></label>
            {(["json", "csv"] as const).map((fmt) => <button key={fmt} className="outline-button" onClick={() => { const blob = new Blob([exportIndicators(parseIndicators(text), fmt)], { type: "text/plain;charset=utf-8" }); const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `indicators.${fmt}`; a.click(); URL.revokeObjectURL(a.href); }}>تصدير {fmt.toUpperCase()}</button>)}
          </div>
          <p className="analysis-note">القراءة تقبل الأرقام العربية والإنجليزية، الفاصلة العشرية «٫» أو «,»، وعلامة ٪ قبل الرقم أو بعده، ورمز المؤشر بشرطات أو نقاط. أي قراءة متعارضة مع عدد المؤشرات أو النسبة العامة تُرفض بتنبيه ولا تُعتمد.</p>
          <div className={result.valid ? "analysis-ok" : "analysis-warn"}>
            {result.valid ? <CheckCircle2 size={18} /> : <ShieldAlert size={18} />}
            <span>المستوى: {result.level} · المؤشرات المدخلة: {result.count} · دون 90: {result.below90.map((i) => `${i.code} (${i.percent}%)`).join("، ") || "لا شيء"}{result.problems.length ? ` · تنبيه: ${result.problems.join("؛ ")}` : ""}</span>
          </div>
        </section>}
      </main>
    </div>
  );
}
