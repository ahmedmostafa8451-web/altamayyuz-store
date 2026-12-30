import { useMemo, useRef, useState } from "react";
import {
  ArrowRight, BarChart3, Search, X, Upload, FileText, ClipboardPaste, PenLine,
  FlaskConical, Printer, Copy, Save, ShieldCheck, Download, FileBarChart,
  FileSpreadsheet, History, RotateCcw,
} from "lucide-react";
import { Link, useLocation, useParams } from "wouter";
import { ANALYSIS_TOOLS, EXAMPLE, analyzeRows, parseRows, type DataRow } from "@shared/analysisTools";
import {
  REPORT_TYPES, buildReport, reportToCsv, reportToText, reportToWordHtml,
  type ReportKind,
} from "@shared/analysisReports";

const fmt = (n: number) => (Number.isFinite(n) ? n.toFixed(4).replace(/\.?0+$/, "") : "0");
const today = () => new Date().toISOString().slice(0, 10);

function download(name: string, content: string, type = "text/plain;charset=utf-8") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["\ufeff" + content], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 500);
}

interface SavedReport { date: string; kind: ReportKind; name: string; title: string; text: string }

export default function Analysis() {
  const params = useParams<{ tool?: string }>();
  const [, navigate] = useLocation();
  const tool = ANALYSIS_TOOLS.find((t) => t.slug === params.tool);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState("الكل");
  const groups = ["الكل", ...Array.from(new Set(ANALYSIS_TOOLS.map((t) => t.group)))];
  const visible = ANALYSIS_TOOLS.filter(
    (t) => (group === "الكل" || t.group === group) && (!query || t.name.includes(query) || t.desc.includes(query)),
  );
  if (!tool)
    return (
      <div dir="rtl" className="analysis-page">
        <header className="admin-page-header">
          <Link href="/" className="admin-back"><ArrowRight size={17} /> العودة للمتجر</Link>
          <div className="admin-page-brand"><span className="brand-mark"><BarChart3 size={19} /></span>
            <div><strong>منصات التحليل</strong><small>متجر التميز</small></div></div>
        </header>
        <main className="analysis-content">
          <section className="analysis-hero">
            <span className="section-kicker">تحليل وإخراج تقارير</span>
            <h1>منصات التحليل — {ANALYSIS_TOOLS.length} أداة</h1>
            <p>اختر أداة لفتح صفحتها المستقلة: إدخال بالرفع (Excel وPDF) أو اللصق أو يدويًا،
              مراجعة وتصحيح، نتائج، ثم قائمة إخراج تقارير للطباعة وWord وExcel.</p>
            <p className="privacy-line"><ShieldCheck size={16} /> ملفات Excel والنصوص تُعالج داخل متصفحك؛
              ملف PDF يُقرأ على الخادم في الذاكرة فقط ولا يُحفظ.</p>
          </section>
          <div className="analysis-toolbar">
            <label className="catalog-search"><Search size={18} />
              <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="ابحث في الأدوات..." aria-label="بحث الأدوات" />
              {query && <button onClick={() => setQuery("")} aria-label="مسح"><X size={16} /></button>}
            </label>
            <div className="product-tabs">
              {groups.map((g) => (
                <button key={g} className={group === g ? "selected" : ""} onClick={() => setGroup(g)}>
                  {g} ({g === "الكل" ? ANALYSIS_TOOLS.length : ANALYSIS_TOOLS.filter((t) => t.group === g).length})
                </button>
              ))}
            </div>
          </div>
          {groups.slice(1).filter((g) => group === "الكل" || g === group).map((g) => (
            <section key={g} className="tool-group">
              <h2>{g} <span>{visible.filter((t) => t.group === g).length} أداة</span></h2>
              <div className="tool-rows">
                {visible.filter((t) => t.group === g).map((t) => (
                  <Link key={t.slug} href={`/analysis/${t.slug}`} className="tool-row">
                    <span className="tool-row-icon"><BarChart3 size={22} /></span>
                    <span className="tool-row-main">
                      <strong>{t.name}</strong><small>{t.desc}</small>
                      <span className="tool-tags">
                        <em>الإدخال: Excel · PDF · لصق · يدوي</em>
                        <em>الإخراج: تقارير · طباعة · Word · Excel</em>
                      </span>
                    </span>
                    <span className="tool-open">افتح الأداة ←</span>
                  </Link>
                ))}
              </div>
            </section>
          ))}
          {!visible.length && <div className="empty-state">لا أدوات مطابقة.</div>}
        </main>
      </div>
    );
  return <ToolPage key={tool.slug} slug={tool.slug} onBack={() => navigate("/analysis")} />;
}

type Tab = "input" | "review" | "results" | "reports" | "settings";
const TABS: [Tab, string][] = [
  ["input", "الإدخال والرفع"],
  ["review", "المراجعة والتصحيح"],
  ["results", "النتائج"],
  ["reports", "إخراج التقارير"],
  ["settings", "الإعدادات والحفظ"],
];

function ToolPage({ slug, onBack }: { slug: string; onBack: () => void }) {
  const tool = ANALYSIS_TOOLS.find((t) => t.slug === slug)!;
  const [tab, setTab] = useState<Tab>("input");
  const [text, setText] = useState("");
  const [rows, setRows] = useState<DataRow[]>([]);
  const [threshold, setThreshold] = useState(tool.threshold || 90);
  const [title, setTitle] = useState(tool.name);
  const [school, setSchool] = useState("");
  const [stage, setStage] = useState("");
  const [year, setYear] = useState("");
  const [overall, setOverall] = useState<number | null>(null);
  const [problems, setProblems] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [drag, setDrag] = useState(false);
  const [reportKind, setReportKind] = useState<ReportKind>("comprehensive");
  const [bw, setBw] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const backupRef = useRef<HTMLInputElement>(null);

  const result = useMemo(() => analyzeRows(rows, threshold), [rows, threshold]);
  const meta = { title, school, stage, year, overall, date: today() };
  const report = useMemo(
    () => buildReport(reportKind, tool, rows, threshold, meta),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [reportKind, tool, rows, threshold, title, school, stage, year, overall],
  );
  const saved: SavedReport[] = useMemo(() => {
    try { return JSON.parse(localStorage.getItem(`analysis-reports:${tool.slug}`) || "[]"); }
    catch { return []; }
  }, [tool.slug, msg]);

  const load = (raw: string, source: string) => {
    const parsed = parseRows(raw);
    setText(raw); setRows(parsed); setOverall(null); setProblems([]);
    setMsg(parsed.length
      ? `تمت قراءة ${parsed.length} صفًا من ${source}. راجعها وصححها قبل اعتماد النتائج وإخراج التقارير.`
      : `لم تُستخرج صفوف رقمية من ${source}؛ تحقق من الصيغة.`);
    setTab(parsed.length ? "review" : "input");
  };

  const readOffice = async (f: File): Promise<string> => {
    const buf = await f.arrayBuffer();
    const { default: JSZip } = await import("jszip");
    const zip = await JSZip.loadAsync(buf);
    let out = "";
    for (const path of Object.keys(zip.files).filter((p) => /(sharedStrings|document|sheet\d+)\.xml$/.test(p))) {
      const xml = await zip.files[path].async("string");
      out += xml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ") + "\n";
    }
    if (!out.trim()) throw new Error("تعذرت قراءة ملف Office في هذا المتصفح؛ احفظه CSV أو الصق الجدول.");
    return out;
  };

  const readPdfOrImage = async (f: File) => {
    setBusy(true);
    setMsg(`جارٍ قراءة ${f.name} واستخراج المؤشرات والنسب... قد يستغرق تقريرًا متعدد الصفحات دقيقة.`);
    try {
      const res = await fetch("/api/analysis/pdf", {
        method: "POST",
        headers: { "Content-Type": f.type || "application/pdf" },
        body: f,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "تعذرت قراءة الملف.");
      const indicators: { code: string; percent: number }[] = data.indicators || [];
      const parsed: DataRow[] = indicators.length
        ? indicators.map((i) => ({ label: i.code, value: i.percent }))
        : parseRows(data.text || "");
      setText(data.text || "");
      setRows(parsed);
      setOverall(typeof data.overall === "number" ? data.overall : null);
      setProblems(Array.isArray(data.validation?.problems) ? data.validation.problems : []);
      setMsg(parsed.length
        ? `قُرئ ${f.name}: ${parsed.length} مؤشرًا${data.overall != null ? `، النتيجة العامة ${data.overall}% (${data.level})` : ""}. راجع الصفوف وصححها قبل إخراج التقرير.`
        : `قُرئ ${f.name} لكن لم تُستخرج مؤشرات؛ راجع النص أو ارفع Excel/CSV.`);
      setTab(parsed.length ? "review" : "input");
    } catch (e: any) {
      setMsg(e.message || "تعذرت قراءة الملف.");
    } finally {
      setBusy(false);
    }
  };

  const onFile = async (f?: File) => {
    if (!f) return;
    try {
      if (/\.pdf$/i.test(f.name) || /^image\//.test(f.type)) return readPdfOrImage(f);
      if (/\.(xlsx|xls|docx)$/i.test(f.name)) return load(await readOffice(f), f.name);
      return load(await f.text(), f.name);
    } catch (e: any) { setMsg(e.message); }
  };

  const saveDated = () => {
    const entry: SavedReport = {
      date: today(), kind: reportKind, name: report.name, title, text: reportToText(report),
    };
    const list = [entry, ...saved].slice(0, 30);
    localStorage.setItem(`analysis-reports:${tool.slug}`, JSON.stringify(list));
    setMsg(`حُفظ «${report.name}» بتاريخ ${entry.date} في متصفحك.`);
  };

  const backup = () =>
    download(`${tool.slug}-backup.json`, JSON.stringify({ rows, threshold, title, school, stage, year, overall }, null, 2), "application/json");

  const restoreBackup = async (f?: File) => {
    if (!f) return;
    try {
      const d = JSON.parse(await f.text());
      setRows(Array.isArray(d.rows) ? d.rows : []);
      setThreshold(d.threshold ?? threshold);
      setTitle(d.title || title); setSchool(d.school || ""); setStage(d.stage || "");
      setYear(d.year || ""); setOverall(d.overall ?? null);
      setMsg("استُعيدت النسخة الاحتياطية؛ راجع الصفوف قبل إخراج التقرير.");
      setTab("review");
    } catch { setMsg("ملف النسخة الاحتياطية غير صالح."); }
  };

  const printReport = (blackWhite: boolean) => {
    setBw(blackWhite);
    setTimeout(() => window.print(), 60);
  };

  return (
    <div dir="rtl" className="analysis-page">
      <header className="admin-page-header">
        <button className="admin-back" onClick={onBack}><ArrowRight size={17} /> كل الأدوات</button>
        <div className="admin-page-brand"><span className="brand-mark"><BarChart3 size={19} /></span>
          <div><strong>{tool.name}</strong><small>{tool.group}</small></div></div>
      </header>
      <main className="analysis-content">
        <section className="tool-head">
          <span className="section-kicker">{tool.group}</span>
          <h1>{tool.name}</h1>
          <p>{tool.desc}. الصيغ المقبولة: Excel · CSV · TXT · JSON · PDF.</p>
          <p className="privacy-line"><ShieldCheck size={16} /> Excel والنصوص تُعالج في متصفحك؛
            PDF يُقرأ على الخادم في الذاكرة فقط ولا يُحفظ.</p>
          {overall !== null && (
            <p className="analysis-overall">النتيجة العامة من التقرير: <b>{fmt(overall)}%</b>
              {" "}· عدد المؤشرات المقروءة: <b>{rows.length}</b>
              {" "}· دون 90%: <b>{rows.filter((r) => r.value < 90).length}</b></p>
          )}
        </section>

        <nav className="tool-tabs" aria-label="قوائم الأداة">
          {TABS.map(([k, label]) => (
            <button key={k} className={tab === k ? "selected" : ""} onClick={() => setTab(k)}>{label}</button>
          ))}
        </nav>
        {msg && <div className="analysis-ok" role="status">{msg}</div>}
        {problems.length > 0 && (
          <div className="analysis-warn" role="alert">
            <span>تنبيهات القراءة — صححها في تبويب المراجعة قبل اعتماد أي تقرير:
              {problems.map((p) => <span key={p} className="problem-line">{p}</span>)}
            </span>
          </div>
        )}

        {tab === "input" && (
          <section className="tool-panel">
            <div className={`drop-zone ${drag ? "drag" : ""}`}
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); onFile(e.dataTransfer.files[0]); }}
              onClick={() => fileRef.current?.click()}>
              <Upload size={34} />
              <strong>{busy ? "جارٍ قراءة الملف..." : "اسحب الملف هنا أو اضغط للرفع"}</strong>
              <small>Excel · CSV · TXT · JSON · PDF (تقرير التقويم وغيره)</small>
              <input ref={fileRef} type="file" hidden
                accept=".xlsx,.xls,.csv,.txt,.json,.docx,.pdf"
                onChange={(e) => onFile(e.target.files?.[0])} />
            </div>
            <div className="input-actions">
              <button className="outline-button" onClick={async () => {
                try { load(await navigator.clipboard.readText(), "الحافظة"); }
                catch { setMsg("تعذر الوصول للحافظة؛ الصق يدويًا في المربع."); }
              }}><ClipboardPaste size={16} /> لصق من الحافظة</button>
              <button className="outline-button" onClick={() => load(EXAMPLE, "المثال")}>
                <FlaskConical size={16} /> تجربة بمثال</button>
              <button className="outline-button" onClick={() => { setRows([{ label: "عنصر 1", value: 0 }]); setTab("review"); }}>
                <PenLine size={16} /> إدخال يدوي</button>
            </div>
            <label className="paste-label">أو الصق الجدول هنا (العنصر، النسبة، المستهدف)
              <textarea value={text} onChange={(e) => setText(e.target.value)} rows={8}
                placeholder={"المؤشر,النسبة,المستهدف\n3-1-1-1,61.9775,90"} /></label>
            <button className="primary-button" onClick={() => load(text, "النص الملصق")}>
              <FileText size={16} /> قراءة النص وتحليله</button>
          </section>
        )}

        {tab === "review" && (
          <section className="tool-panel">
            <h2>مراجعة الصفوف وتصحيحها ({rows.length})</h2>
            {!rows.length ? <p>لا صفوف بعد؛ ارجع للإدخال والرفع.</p> : (
              <div className="review-table"><table>
                <thead><tr><th>العنصر / المؤشر</th><th>النتيجة %</th><th>المستهدف %</th><th></th></tr></thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td><input value={r.label} onChange={(e) => setRows(rows.map((x, j) => j === i ? { ...x, label: e.target.value } : x))} /></td>
                      <td><input type="number" step="0.001" value={r.value}
                        onChange={(e) => setRows(rows.map((x, j) => j === i ? { ...x, value: Number(e.target.value) } : x))} /></td>
                      <td><input type="number" value={r.target ?? threshold}
                        onChange={(e) => setRows(rows.map((x, j) => j === i ? { ...x, target: Number(e.target.value) } : x))} /></td>
                      <td><button aria-label="حذف الصف" onClick={() => setRows(rows.filter((_, j) => j !== i))}><X size={15} /></button></td>
                    </tr>
                  ))}
                </tbody></table></div>
            )}
            <div className="input-actions">
              <button className="outline-button" onClick={() => setRows([...rows, { label: `عنصر ${rows.length + 1}`, value: 0 }])}>إضافة صف</button>
              <button className="primary-button" disabled={!rows.length} onClick={() => setTab("results")}>اعتماد وعرض النتائج</button>
              <button className="outline-button" disabled={!rows.length} onClick={() => setTab("reports")}>
                <FileBarChart size={16} /> إخراج التقارير</button>
            </div>
          </section>
        )}

        {tab === "results" && (
          <section className="tool-panel">
            <h2>{title}</h2>
            {!rows.length ? <p>لا نتائج بعد؛ أدخل بيانات أولًا من تبويب الإدخال والرفع.</p> : (<>
              <div className="stat-grid">
                {([["عدد العناصر", result.count], ["المتوسط", fmt(result.average) + "%"],
                  ["المستوى", result.level], ["الوسيط", fmt(result.median) + "%"],
                  ["الانحراف المعياري", fmt(result.sd)],
                  ["الأعلى / الأدنى", `${fmt(result.max)}% / ${fmt(result.min)}%`],
                  ["بلوغ المستهدف", fmt(result.passRate) + "%"],
                  ["دون المستهدف", result.below.length]] as [string, string | number][])
                  .map(([k, v]) => <div key={k} className="stat-card"><small>{k}</small><strong>{v}</strong></div>)}
              </div>
              <h3>توزيع الفئات</h3>
              {result.bands.map((b) => (
                <div key={b.label} className="band-row"><span>{b.label}</span>
                  <div className="band-bar"><i style={{ width: `${b.percent}%` }} /></div>
                  <b>{b.count} ({fmt(b.percent)}%)</b></div>
              ))}
              <h3>الترتيب من الأعلى</h3>
              <ol className="rank-list">
                {result.ranked.map((r) => (
                  <li key={r.label}>{r.label}: <b>{fmt(r.value)}%</b>{r.value < threshold ? " — دون المستهدف" : ""}</li>
                ))}
              </ol>
              <h3>التوصيات</h3>
              <ul>{result.recommendations.map((r) => <li key={r}>{r}</li>)}</ul>
              <div className="input-actions">
                <button className="primary-button" onClick={() => setTab("reports")}>
                  <FileBarChart size={16} /> إخراج التقارير</button>
              </div>
            </>)}
          </section>
        )}

        {tab === "reports" && (
          <section className="tool-panel">
            <h2>إخراج التقارير</h2>
            {!rows.length && <p>اختر نوع التقرير، وسيُبنى من البيانات بعد إدخالها ومراجعتها في التبويبين السابقين.</p>}
            <div className="report-menu" role="listbox" aria-label="أنواع التقارير">
              {REPORT_TYPES.map((t) => (
                <button key={t.kind} role="option" aria-selected={reportKind === t.kind}
                  className={`report-card ${reportKind === t.kind ? "selected" : ""}`}
                  onClick={() => setReportKind(t.kind)}>
                  <FileBarChart size={20} /><strong>{t.name}</strong><small>{t.desc}</small>
                </button>
              ))}
            </div>
            <div className={`report-preview print-area ${bw ? "bw" : ""}`}>
              <h3>{report.name} — {report.title}</h3>
              {report.lines.map((l, i) => <p key={i}>{l}</p>)}
              {report.table.rows.length > 0 && (
                <div className="review-table"><table>
                  <thead><tr>{report.table.head.map((h) => <th key={h}>{h}</th>)}</tr></thead>
                  <tbody>{report.table.rows.map((r, i) => (
                    <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>))}</tbody>
                </table></div>
              )}
              {!rows.length && <p>لا بيانات بعد؛ ارفع ملفًا أو الصق جدولًا أولًا.</p>}
            </div>
            <div className="input-actions no-print">
              <button className="outline-button" disabled={!rows.length} onClick={() => printReport(false)}>
                <Printer size={16} /> طباعة / PDF ملوّن</button>
              <button className="outline-button" disabled={!rows.length} onClick={() => printReport(true)}>
                <Printer size={16} /> طباعة أبيض وأسود</button>
              <button className="outline-button" disabled={!rows.length}
                onClick={() => download(`${tool.slug}-${reportKind}.doc`, reportToWordHtml(report), "application/msword")}>
                <Download size={16} /> Word</button>
              <button className="outline-button" disabled={!rows.length}
                onClick={() => download(`${tool.slug}-${reportKind}.csv`, reportToCsv(report), "text/csv;charset=utf-8")}>
                <FileSpreadsheet size={16} /> Excel ‏(CSV)‎</button>
              <button className="outline-button" disabled={!rows.length} onClick={async () => {
                await navigator.clipboard.writeText(reportToText(report)); setMsg("نُسخ التقرير.");
              }}><Copy size={16} /> نسخ</button>
              <button className="outline-button" disabled={!rows.length} onClick={saveDated}>
                <Save size={16} /> حفظ مؤرخ</button>
            </div>
            {saved.length > 0 && (<>
              <h3><History size={16} /> تقارير محفوظة في متصفحك</h3>
              <ul className="saved-reports">
                {saved.map((s, i) => (
                  <li key={i}><span>{s.date} — {s.name} — {s.title}</span>
                    <button className="outline-button" onClick={() => download(`${tool.slug}-${s.kind}-${s.date}.txt`, s.text)}>
                      <Download size={14} /> تنزيل</button></li>
                ))}
              </ul>
            </>)}
          </section>
        )}

        {tab === "settings" && (
          <section className="tool-panel">
            <h2>الإعدادات والحفظ</h2>
            <label className="paste-label">عنوان التقرير
              <input value={title} onChange={(e) => setTitle(e.target.value)} /></label>
            <label className="paste-label">اسم المدرسة
              <input value={school} onChange={(e) => setSchool(e.target.value)} placeholder="مثال: متوسطة العناية الأهلية" /></label>
            <label className="paste-label">المرحلة
              <input value={stage} onChange={(e) => setStage(e.target.value)} placeholder="مثال: المرحلة المتوسطة بنين" /></label>
            <label className="paste-label">العام الدراسي
              <input value={year} onChange={(e) => setYear(e.target.value)} placeholder="مثال: 1448هـ" /></label>
            <label className="paste-label">المستهدف %
              <input type="number" min={0} max={100} value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))} /></label>
            <div className="input-actions">
              <button className="outline-button" onClick={() => {
                localStorage.setItem(`analysis:${tool.slug}`,
                  JSON.stringify({ rows, threshold, title, school, stage, year, overall }));
                setMsg("حُفظت البيانات والإعدادات محليًا في متصفحك.");
              }}><Save size={16} /> حفظ محلي</button>
              <button className="outline-button" onClick={() => {
                const raw = localStorage.getItem(`analysis:${tool.slug}`);
                if (!raw) return setMsg("لا حفظ محلي لهذه الأداة.");
                const d = JSON.parse(raw);
                setRows(d.rows || []); setThreshold(d.threshold ?? threshold);
                setTitle(d.title || title); setSchool(d.school || ""); setStage(d.stage || "");
                setYear(d.year || ""); setOverall(d.overall ?? null);
                setMsg("استُعيد الحفظ المحلي."); setTab("review");
              }}><RotateCcw size={16} /> استعادة الحفظ المحلي</button>
              <button className="outline-button" onClick={backup}>
                <Download size={16} /> نسخة احتياطية JSON</button>
              <button className="outline-button" onClick={() => backupRef.current?.click()}>
                <Upload size={16} /> استيراد نسخة احتياطية</button>
              <input ref={backupRef} type="file" accept=".json" hidden
                onChange={(e) => restoreBackup(e.target.files?.[0])} />
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
