import { useMemo, useState } from "react";
import { ArrowRight, BarChart3, CheckCircle2, ShieldAlert } from "lucide-react";
import { Link } from "wouter";
import { KNOWN_GOOD, parseIndicators, validateSelfEvaluation } from "@shared/analysis";

const groups = [
  { title: "نتائج الطلاب والاختبارات", tools: ["تحليل نتائج الطلاب", "تحليل الاختبار التشخيصي", "تحليل نتائج اختبارات ZipGrade", "تحليل نتائج الاختبارات"] },
  { title: "البطاقات الوطنية", tools: ["تحليل بطاقة نافس", "مستهدفات نافس", "محلل انعكاس نافس على نواتج التعلم", "تحليل بطاقة القدرات والتحصيلي", "منصة متقدمة لتحليل بطاقة القدرات والتحصيلي مع خطة التحسين", "تحليل نتائج الاختبارات المعيارية"] },
  { title: "التقويم المدرسي", tools: ["تحليل تقرير التقويم المدرسي", "تحليل واقع المدرسة", "بوصلة التميز لتحليل التقرير المدرسي", "الفجوات والفروق بين تقريرين"] },
  { title: "تحليل تقرير التقويم وخطة التحسين", tools: ["خطط التحسين على غرار الشكل الرسمي بمنصة تميز", "خطة التحسين الذكية بالقالب الجديد", "ترتيب مؤشرات تقرير التقويم", "بناء خطة التحسين الذكية من التقرير", "توليد خطة الممارسات الإشرافية", "بنك خطط التحسين الذكية", "الممارسات الإشرافية الذكية لمؤشرات الانطلاق والتهيئة", "توليد خطة تحسين استمارة البناء", "استمارة تنفيذ خطة التحسين في مجالات الممارسات الإشرافية"] },
];

export default function Analysis() {
  const [overall, setOverall] = useState("93");
  const [text, setText] = useState(KNOWN_GOOD.below90.map((i) => `${i.code} ${i.percent}%`).join("\n"));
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
        <section className="analysis-groups">
          {groups.map((g) => (
            <article key={g.title} className="analysis-group">
              <h2>{g.title}</h2>
              <ul>{g.tools.map((t) => <li key={t}><a href="/analysis-tools/index.html" target="_blank" rel="noreferrer">{t}</a></li>)}</ul>
            </article>
          ))}
        </section>
        <section className="analysis-check">
          <h2><ShieldAlert size={20} /> تحقق قراءة تقرير التقويم الذاتي</h2>
          <p>لا تُعتمد أي قراءة آلية قبل التحقق: النتيجة المعروفة 93% «التميز»، 49 مؤشرًا، وأربعة فقط دون 90. الصق المؤشرات المستخرجة بصيغة «الرمز النسبة%» للتحقق الحسابي.</p>
          <label>النسبة العامة %<input value={overall} onChange={(e) => setOverall(e.target.value)} inputMode="decimal" /></label>
          <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} />
          <div className={result.valid ? "analysis-ok" : "analysis-warn"}>
            {result.valid ? <CheckCircle2 size={18} /> : <ShieldAlert size={18} />}
            <span>المستوى: {result.level} · المؤشرات المدخلة: {result.count} · دون 90: {result.below90.map((i) => `${i.code} (${i.percent}%)`).join("، ") || "لا شيء"}{result.problems.length ? ` · تنبيه: ${result.problems.join("؛ ")}` : ""}</span>
          </div>
        </section>
        <iframe title="منصات التحليل" src="/analysis-tools/index.html" className="analysis-frame" />
      </main>
    </div>
  );
}
