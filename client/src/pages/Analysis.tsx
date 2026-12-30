import { useMemo, useRef, useState } from "react";
import { ArrowRight, BarChart3, Search, X, Upload, FileText, ClipboardPaste, PenLine, FlaskConical, Printer, Copy, Save, ShieldCheck, Download } from "lucide-react";
import { Link, useLocation, useParams } from "wouter";
import { ANALYSIS_TOOLS, EXAMPLE, analyzeRows, parseRows, type DataRow } from "@shared/analysisTools";

const fmt=(n:number)=>Number.isFinite(n)?n.toFixed(2):"0";
function download(name:string,content:string,type="text/plain;charset=utf-8"){const a=document.createElement("a");a.href=URL.createObjectURL(new Blob(["\ufeff"+content],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)}
async function readFile(f:File):Promise<string>{
 if(/\.(xlsx|xls|docx)$/i.test(f.name)){
  const buf=await f.arrayBuffer(); const bytes=new Uint8Array(buf);
  // Extract readable strings from Office Open XML (sharedStrings/document/sheet XML are deflated;
  // browsers without DecompressionStream fall back to a clear instruction).
  try{
   const {default:JSZip}=await import("jszip");
   if(JSZip){const zip=await JSZip.loadAsync(buf);let out="";
    for(const path of Object.keys(zip.files).filter(p=>/(sharedStrings|document|sheet\d+)\.xml$/.test(p))){
     const xml=await zip.files[path].async("string");
     out+=xml.replace(/<[^>]+>/g," ").replace(/\s+/g," ")+"\n";
    }
    if(out.trim())return out;
   }
  }catch{}
  throw new Error("تعذرت قراءة ملف Office في هذا المتصفح؛ احفظه CSV أو الصق الجدول.");
 }
 if(/\.pdf$/i.test(f.name)) throw new Error("PDF الصوري لا يُقرأ نصيًا؛ الصق النص أو ارفع Excel/CSV حتى لا تخرج أرقام خاطئة.");
 return f.text();
}
export default function Analysis(){
 const params=useParams<{tool?:string}>(); const [,navigate]=useLocation();
 const tool=ANALYSIS_TOOLS.find(t=>t.slug===params.tool);
 const [query,setQuery]=useState(""); const [group,setGroup]=useState("الكل");
 const groups=["الكل",...Array.from(new Set(ANALYSIS_TOOLS.map(t=>t.group)))];
 const visible=ANALYSIS_TOOLS.filter(t=>(group==="الكل"||t.group===group)&&(!query||t.name.includes(query)||t.desc.includes(query)));
 if(!tool) return <div dir="rtl" className="analysis-page">
  <header className="admin-page-header"><Link href="/" className="admin-back"><ArrowRight size={17}/> العودة للمتجر</Link><div className="admin-page-brand"><span className="brand-mark"><BarChart3 size={19}/></span><div><strong>منصات التحليل</strong><small>متجر التميز</small></div></div></header>
  <main className="analysis-content">
   <section className="analysis-hero"><span className="section-kicker">تحليل محلي آمن</span><h1>منصات التحليل — {ANALYSIS_TOOLS.length} أداة</h1><p>اختر أداة لفتح صفحتها المستقلة: إدخال بالرفع أو اللصق أو يدويًا، مراجعة وتصحيح، ثم نتائج وإخراج للطباعة وWord وExcel.</p><p className="privacy-line"><ShieldCheck size={16}/> الخصوصية: تُعالج ملفاتك داخل متصفحك ولا تُرفع إلى الخادم.</p></section>
   <div className="analysis-toolbar"><label className="catalog-search"><Search size={18}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="ابحث في الأدوات..." aria-label="بحث الأدوات"/>{query&&<button onClick={()=>setQuery("")} aria-label="مسح"><X size={16}/></button>}</label>
   <div className="product-tabs">{groups.map(g=><button key={g} className={group===g?"selected":""} onClick={()=>setGroup(g)}>{g} ({g==="الكل"?ANALYSIS_TOOLS.length:ANALYSIS_TOOLS.filter(t=>t.group===g).length})</button>)}</div></div>
   {groups.slice(1).filter(g=>group==="الكل"||g===group).map(g=><section key={g} className="tool-group"><h2>{g} <span>{visible.filter(t=>t.group===g).length} أداة</span></h2>
    <div className="tool-rows">{visible.filter(t=>t.group===g).map(t=><Link key={t.slug} href={`/analysis/${t.slug}`} className="tool-row"><span className="tool-row-icon"><BarChart3 size={22}/></span><span className="tool-row-main"><strong>{t.name}</strong><small>{t.desc}</small><span className="tool-tags">{t.tags.map(tag=><em key={tag}>{tag}</em>)}</span></span><span className="tool-open">افتح الأداة ←</span></Link>)}</div></section>)}
   {!visible.length&&<div className="empty-state">لا أدوات مطابقة.</div>}
  </main></div>;
 return <ToolPage key={tool.slug} slug={tool.slug} onBack={()=>navigate("/analysis")}/>;
}
function ToolPage({slug,onBack}:{slug:string;onBack:()=>void}){
 const tool=ANALYSIS_TOOLS.find(t=>t.slug===slug)!;
 const [tab,setTab]=useState<"input"|"review"|"results"|"settings">("input");
 const [text,setText]=useState(""); const [rows,setRows]=useState<DataRow[]>([]);
 const [threshold,setThreshold]=useState(tool.threshold); const [title,setTitle]=useState(tool.name);
 const [msg,setMsg]=useState(""); const [drag,setDrag]=useState(false); const fileRef=useRef<HTMLInputElement>(null);
 const result=useMemo(()=>analyzeRows(rows,threshold),[rows,threshold]);
 const load=(raw:string,source:string)=>{const parsed=parseRows(raw);setText(raw);setRows(parsed);setMsg(parsed.length?`تمت قراءة ${parsed.length} صفًا من ${source}. راجعها وصححها قبل اعتماد النتائج.`:`لم تُستخرج صفوف رقمية من ${source}؛ تحقق من الصيغة.`);setTab(parsed.length?"review":"input")};
 const onFile=async(f?:File)=>{if(!f)return;try{load(await readFile(f),f.name)}catch(e:any){setMsg(e.message)}};
 const reportText=()=>`${title}\nعدد العناصر: ${result.count}\nالمتوسط: ${fmt(result.average)}% (${result.level})\nالوسيط: ${fmt(result.median)}% · الانحراف المعياري: ${fmt(result.sd)}\nالأعلى: ${result.max}% · الأدنى: ${result.min}%\nنسبة بلوغ المستهدف ${threshold}%: ${fmt(result.passRate)}%\n\nدون المستهدف:\n${result.below.map(r=>`- ${r.label}: ${r.value}%`).join("\n")||"لا شيء"}\n\nالتوصيات:\n${result.recommendations.map(r=>`- ${r}`).join("\n")}`;
 const word=()=>download(`${tool.slug}.doc`,`<html dir="rtl"><head><meta charset="utf-8"><style>body{font-family:Arial}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:8px}</style></head><body><h1>${title}</h1><pre>${reportText()}</pre><table><tr><th>العنصر</th><th>النتيجة</th><th>المستهدف</th></tr>${rows.map(r=>`<tr><td>${r.label}</td><td>${r.value}%</td><td>${r.target??threshold}%</td></tr>`).join("")}</table></body></html>`,"application/msword");
 const excel=()=>download(`${tool.slug}.csv`,`العنصر,النتيجة,المستهدف,الفجوة\n${rows.map(r=>`"${r.label}",${r.value},${r.target??threshold},${(r.target??threshold)-r.value}`).join("\n")}`,"text/csv;charset=utf-8");
 return <div dir="rtl" className="analysis-page">
  <header className="admin-page-header"><button className="admin-back" onClick={onBack}><ArrowRight size={17}/> كل الأدوات</button><div className="admin-page-brand"><span className="brand-mark"><BarChart3 size={19}/></span><div><strong>{tool.name}</strong><small>{tool.group}</small></div></div></header>
  <main className="analysis-content">
   <section className="tool-head"><span className="section-kicker">{tool.group}</span><h1>{tool.name}</h1><p>{tool.desc}. الصيغ المقبولة: {tool.formats}.</p><p className="privacy-line"><ShieldCheck size={16}/> المعالجة محلية في متصفحك؛ لا يُرفع الملف إلى الخادم.</p></section>
   <nav className="tool-tabs">{([["input","الإدخال"],["review","المراجعة والتصحيح"],["results","النتائج والإخراج"],["settings","الإعدادات"]] as const).map(([k,label])=><button key={k} className={tab===k?"selected":""} onClick={()=>setTab(k)}>{label}</button>)}</nav>
   {msg&&<div className="analysis-ok" role="status">{msg}</div>}
   {tab==="input"&&<section className="tool-panel">
    <div className={`drop-zone ${drag?"drag":""}`} onDragOver={e=>{e.preventDefault();setDrag(true)}} onDragLeave={()=>setDrag(false)} onDrop={e=>{e.preventDefault();setDrag(false);onFile(e.dataTransfer.files[0])}} onClick={()=>fileRef.current?.click()}>
     <Upload size={34}/><strong>اسحب الملف هنا أو اضغط للرفع</strong><small>{tool.formats}</small>
     <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv,.txt,.json,.docx,.pdf" hidden onChange={e=>onFile(e.target.files?.[0])}/>
    </div>
    <div className="input-actions">
     <button className="outline-button" onClick={async()=>{try{load(await navigator.clipboard.readText(),"الحافظة")}catch{setMsg("تعذر الوصول للحافظة؛ الصق يدويًا في المربع.")}}}><ClipboardPaste size={16}/> لصق من الحافظة</button>
     <button className="outline-button" onClick={()=>load(EXAMPLE,"المثال")}><FlaskConical size={16}/> تجربة بمثال</button>
     <button className="outline-button" onClick={()=>{setRows([{label:"عنصر 1",value:0}]);setTab("review")}}><PenLine size={16}/> إدخال يدوي</button>
    </div>
    <label className="paste-label">أو الصق الجدول هنا (العنصر، النسبة، المستهدف)<textarea value={text} onChange={e=>setText(e.target.value)} rows={8} placeholder={"المؤشر,النسبة,المستهدف\n3-1-1-1,61.977,90"}/></label>
    <button className="primary-button" onClick={()=>load(text,"النص الملصق")}><FileText size={16}/> قراءة النص وتحليله</button>
   </section>}
   {tab==="review"&&<section className="tool-panel"><h2>مراجعة الصفوف وتصحيحها ({rows.length})</h2>
    {!rows.length?<p>لا صفوف بعد؛ ارجع للإدخال.</p>:<div className="review-table"><table><thead><tr><th>العنصر</th><th>النتيجة %</th><th>المستهدف %</th><th></th></tr></thead><tbody>
     {rows.map((r,i)=><tr key={i}><td><input value={r.label} onChange={e=>setRows(rows.map((x,j)=>j===i?{...x,label:e.target.value}:x))}/></td>
     <td><input type="number" value={r.value} onChange={e=>setRows(rows.map((x,j)=>j===i?{...x,value:Number(e.target.value)}:x))}/></td>
     <td><input type="number" value={r.target??threshold} onChange={e=>setRows(rows.map((x,j)=>j===i?{...x,target:Number(e.target.value)}:x))}/></td>
     <td><button aria-label="حذف الصف" onClick={()=>setRows(rows.filter((_,j)=>j!==i))}><X size={15}/></button></td></tr>)}
    </tbody></table></div>}
    <div className="input-actions"><button className="outline-button" onClick={()=>setRows([...rows,{label:`عنصر ${rows.length+1}`,value:0}])}>إضافة صف</button>
    <button className="primary-button" disabled={!rows.length} onClick={()=>setTab("results")}>اعتماد وعرض النتائج</button></div></section>}
   {tab==="results"&&<section className="tool-panel print-area"><h2>{title}</h2>
    {!rows.length?<p>لا نتائج بعد؛ أدخل بيانات أولًا.</p>:<>
    <div className="stat-grid">{[["عدد العناصر",result.count],["المتوسط",fmt(result.average)+"%"],["المستوى",result.level],["الوسيط",fmt(result.median)+"%"],["الانحراف المعياري",fmt(result.sd)],["الأعلى / الأدنى",`${result.max}% / ${result.min}%`],["بلوغ المستهدف",fmt(result.passRate)+"%"],["دون المستهدف",result.below.length]].map(([k,v])=><div key={k} className="stat-card"><small>{k}</small><strong>{v}</strong></div>)}</div>
    <h3>توزيع الفئات</h3>{result.bands.map(b=><div key={b.label} className="band-row"><span>{b.label}</span><div className="band-bar"><i style={{width:`${b.percent}%`}}/></div><b>{b.count} ({fmt(b.percent)}%)</b></div>)}
    <h3>الترتيب من الأعلى</h3><ol className="rank-list">{result.ranked.map(r=><li key={r.label}>{r.label}: <b>{r.value}%</b>{r.value<threshold?" — دون المستهدف":""}</li>)}</ol>
    {result.gaps.length>0&&<><h3>الفجوات عن المستهدف</h3><ul>{result.gaps.map(g=><li key={g.label}>{g.label}: {fmt(g.gap)} نقطة</li>)}</ul></>}
    <h3>{tool.kind==="plan"||tool.kind==="bank"?"خطة التحسين والتوصيات":"التوصيات"}</h3><ul>{result.recommendations.map(r=><li key={r}>{r}</li>)}</ul>
    <div className="input-actions no-print">
     <button className="outline-button" onClick={()=>window.print()}><Printer size={16}/> طباعة / PDF</button>
     <button className="outline-button" onClick={word}><Download size={16}/> Word</button>
     <button className="outline-button" onClick={excel}><Download size={16}/> Excel ‏(CSV)‎</button>
     <button className="outline-button" onClick={async()=>{await navigator.clipboard.writeText(reportText());setMsg("نُسخ التقرير.")}}><Copy size={16}/> نسخ</button>
     <button className="outline-button" onClick={()=>{localStorage.setItem(`analysis:${tool.slug}`,JSON.stringify({rows,threshold,title}));setMsg("حُفظت البيانات محليًا في متصفحك.")}}><Save size={16}/> حفظ محلي</button>
    </div></>}
   </section>}
   {tab==="settings"&&<section className="tool-panel"><h2>الإعدادات</h2>
    <label className="paste-label">عنوان التقرير<input value={title} onChange={e=>setTitle(e.target.value)}/></label>
    <label className="paste-label">المستهدف %<input type="number" min={0} max={100} value={threshold} onChange={e=>setThreshold(Number(e.target.value))}/></label>
    <button className="outline-button" onClick={()=>{const saved=localStorage.getItem(`analysis:${tool.slug}`);if(saved){const d=JSON.parse(saved);setRows(d.rows||[]);setThreshold(d.threshold??threshold);setTitle(d.title||title);setMsg("استُعيد الحفظ المحلي.");setTab("review")}else setMsg("لا حفظ محلي لهذه الأداة.")}}>استعادة الحفظ المحلي</button>
   </section>}
  </main></div>;
}
