import { mean, normalizeDigits, parseIndicators, levelOf } from "./analysis";
export type ToolKind="scores"|"diagnostic"|"zipgrade"|"card"|"targets"|"reflection"|"evaluation"|"gaps"|"plan"|"bank";
export interface AnalysisTool{slug:string;name:string;group:string;desc:string;tags:string[];formats:string;kind:ToolKind;threshold:number;unit:string}
const G1="نتائج الطلاب والاختبارات",G2="البطاقات الوطنية",G3="التقويم المدرسي",G4="خطط التحسين والممارسات";
const F="PDF · Excel ‏(xlsx/xls)‎ · CSV · TXT · JSON · Word";
export const ANALYSIS_TOOLS:AnalysisTool[]=[
["student-results","تحليل نتائج الطلاب",G1,"توزيع الدرجات ونسب الإتقان والطلاب دون المستهدف","scores",50],
["diagnostic","تحليل الاختبار التشخيصي",G1,"مهارات متقنة ومهارات تحتاج معالجة قبل التدريس","diagnostic",60],
["zipgrade","تحليل نتائج اختبارات ZipGrade",G1,"تحليل ملف ZipGrade حسب الطالب والسؤال والمهارة","zipgrade",50],
["exam-results","تحليل نتائج الاختبارات",G1,"مؤشرات اختبار شاملة وفئات التحصيل","scores",50],
["nafes","تحليل بطاقة نافس",G2,"قراءة بطاقة نافس ومقارنة المجالات بالمستهدف","card",60],
["nafes-targets","مستهدفات نافس",G2,"حساب الفجوة والمستهدف المرحلي لكل مجال","targets",70],
["nafes-reflection","محلل انعكاس نافس على نواتج التعلم",G2,"ربط مجالات نافس بنواتج التعلم وأولويات المعالجة","reflection",60],
["qudrat","تحليل بطاقة القدرات والتحصيلي",G2,"تحليل مكونات القدرات والتحصيلي والفجوات","card",60],
["qudrat-advanced","منصة متقدمة لتحليل بطاقة القدرات والتحصيلي مع خطة التحسين",G2,"تحليل متقدم يولد أولويات وخطة تحسين","plan",60],
["standardized-results","تحليل نتائج الاختبارات المعيارية",G2,"مقارنة النتائج المعيارية بالمستهدفات","card",60],
["eval-report","تحليل تقرير التقويم المدرسي",G3,"مؤشرات المجالات والمستويات ودون 90","evaluation",90],
["school-reality","تحليل واقع المدرسة",G3,"نقاط القوة وأولويات التطوير من مؤشرات الواقع","evaluation",75],
["compass","بوصلة التميز لتحليل التقرير المدرسي",G3,"ترتيب الأولويات بحسب الأثر والفجوة","evaluation",90],
["gaps","الفجوات والفروق بين تقريرين",G3,"مقارنة تقريرين وحساب التحسن والتراجع","gaps",0],
["tamayoz","خطط التحسين على غرار الشكل الرسمي بمنصة تميز",G4,"خطة تحسين رسمية للمؤشرات دون المستهدف","plan",90],
["plan-new","خطة التحسين الذكية بالقالب الجديد",G4,"أهداف وإجراءات ومؤشرات قياس قابلة للتنفيذ","plan",90],
["rank-indicators","ترتيب مؤشرات تقرير التقويم",G4,"ترتيب تصاعدي وتنازلي حسب النسبة والأولوية","evaluation",90],
["build-plan","بناء خطة التحسين الذكية من التقرير",G4,"تحويل المؤشرات الضعيفة إلى خطة عمل","plan",90],
["supervisory","توليد خطة الممارسات الإشرافية",G4,"ممارسات إشرافية مرتبطة بالمؤشرات","plan",75],
["plan-bank","بنك خطط التحسين الذكية",G4,"اختيار إجراءات جاهزة بحسب المؤشر والمجال","bank",90],
["supervisory-low","الممارسات الإشرافية الذكية لمؤشرات الانطلاق والتهيئة",G4,"تدخلات مكثفة للمؤشرات الأقل من 75","plan",75],
["build-form","توليد خطة تحسين استمارة البناء",G4,"استمارة بناء خطة بمكوناتها الأساسية","plan",90],
["execution-form","استمارة تنفيذ خطة التحسين في مجالات الممارسات الإشرافية",G4,"متابعة التنفيذ والشواهد ونسبة الإنجاز","plan",90],
].map(([slug,name,group,desc,kind,threshold]:any)=>({slug,name,group,desc,kind,threshold,tags:[group,kind==="plan"?"خطة تحسين":"تحليل","إخراج Word وExcel"],formats:F,unit:"%"}));
export interface DataRow{label:string;value:number;target?:number;second?:number}
export function parseRows(text:string):DataRow[]{
 const indicators=parseIndicators(text); if(indicators.length>=2) return indicators.map(i=>({label:i.code,value:i.percent}));
 const rows:DataRow[]=[];
 for(const raw of normalizeDigits(text).split(/\r?\n/)){const line=raw.trim(); if(!line)continue;
  const cells=line.split(/[\t;,|]/).map(s=>s.trim()).filter(Boolean);
  const nums=cells.flatMap(c=>{const m=c.match(/-?\d+(?:\.\d+)?/g);return m?m.map(Number):[]});
  if(!nums.length)continue;
  const label=cells.find(c=>!/^-?\d+(?:\.\d+)?%?$/.test(c))||`عنصر ${rows.length+1}`;
  if(/^(الاسم|المؤشر|الطالب|label|name|code)$/i.test(label)&&rows.length===0)continue;
  rows.push({label,value:nums[0],target:nums[1],second:nums[2]});
 }
 return rows;
}
export interface AnalysisResult{count:number;average:number;median:number;sd:number;min:number;max:number;passRate:number;below:DataRow[];ranked:DataRow[];bands:{label:string;count:number;percent:number}[];gaps:{label:string;gap:number}[];level:string;recommendations:string[]}
export function analyzeRows(rows:DataRow[],threshold:number):AnalysisResult{
 const vals=rows.map(r=>r.value),sorted=[...vals].sort((a,b)=>a-b),avg=mean(vals);
 const median=sorted.length?(sorted.length%2?sorted[(sorted.length-1)/2]:(sorted[sorted.length/2-1]+sorted[sorted.length/2])/2):0;
 const sd=vals.length?Math.sqrt(mean(vals.map(v=>(v-avg)**2))):0;
 const below=rows.filter(r=>r.value<threshold).sort((a,b)=>a.value-b.value);
 const bandDefs=[["90–100",90,101],["75–89",75,90],["50–74",50,75],["أقل من 50",-1e9,50]];
 const bands=bandDefs.map(([label,lo,hi]:any)=>{const count=vals.filter(v=>v>=lo&&v<hi).length;return{label,count,percent:vals.length?count/vals.length*100:0}});
 const gaps=rows.filter(r=>r.target!==undefined).map(r=>({label:r.label,gap:(r.target as number)-r.value})).sort((a,b)=>b.gap-a.gap);
 const recommendations=below.slice(0,8).map(r=>`${r.label}: معالجة مركزة لرفع النتيجة من ${r.value}% إلى ${threshold}% على الأقل، بمسؤول وموعد وشاهد قياس.`);
 if(!recommendations.length&&rows.length)recommendations.push("جميع العناصر بلغت المستهدف؛ حافظ على الممارسة ووثق الشواهد وشارك الخبرة.");
 return{count:rows.length,average:avg,median,sd,min:sorted[0]??0,max:sorted.at(-1)??0,passRate:vals.length?vals.filter(v=>v>=threshold).length/vals.length*100:0,below,ranked:[...rows].sort((a,b)=>b.value-a.value),bands,gaps,level:levelOf(avg),recommendations};
}
export const EXAMPLE="المؤشر,النسبة,المستهدف\n3-1-1-1,61.9775,90\n3-1-1-2,77.0875,90\n3-1-1-3,78.8175,90\n1-4-1-4,87.75,90\n1-1-1-1,98,90";
