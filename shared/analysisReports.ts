import { analyzeRows, type AnalysisTool, type DataRow } from "./analysisTools";
import { levelOf } from "./analysis";

/**
 * Report output menu, mirroring the reference analysis platform structure:
 * every tool has an explicit "إخراج التقارير" menu with named report types,
 * each previewable and exportable (print colour / black-and-white, Word,
 * Excel, copy, dated local save, JSON backup). Report content is generated
 * from the reviewed rows only, so what is printed is what was corrected.
 */

export type ReportKind =
  | "comprehensive"
  | "summary"
  | "below-target"
  | "improvement-plan"
  | "ranking-gaps"
  | "data-sheet";

export interface ReportType {
  kind: ReportKind;
  name: string;
  desc: string;
}

export const REPORT_TYPES: ReportType[] = [
  { kind: "comprehensive", name: "التقرير الشامل", desc: "المؤشرات والمتوسط والمستوى والتوزيع والترتيب والتوصيات في تقرير واحد" },
  { kind: "summary", name: "الملخص التنفيذي", desc: "صفحة واحدة: النتيجة العامة وأهم نقاط القوة وأولويات المعالجة" },
  { kind: "below-target", name: "تقرير دون المستهدف", desc: "العناصر التي لم تبلغ المستهدف مرتبة من الأقل مع فجوة كل عنصر" },
  { kind: "improvement-plan", name: "خطة التحسين والمعالجة", desc: "إجراءات ومسؤول وموعد وشاهد قياس لكل عنصر دون المستهدف" },
  { kind: "ranking-gaps", name: "تقرير الترتيب والفجوات", desc: "ترتيب جميع العناصر من الأعلى وفجوة كل عنصر عن المستهدف" },
  { kind: "data-sheet", name: "كشف البيانات", desc: "جدول البيانات المدخلة كما رُوجعت، للطباعة أو الإرسال" },
];

export interface ReportMeta {
  title: string;
  school?: string;
  stage?: string;
  year?: string;
  overall?: number | null;
  date: string;
}

export interface BuiltReport {
  kind: ReportKind;
  name: string;
  title: string;
  lines: string[];
  table: { head: string[]; rows: string[][] };
}

const fmt = (n: number) => (Number.isFinite(n) ? n.toFixed(4).replace(/\.?0+$/, "") : "0");
// Gap sign: result minus target, so 100 vs target 90 shows +10 and 80 vs 90 shows -10.
const fmtGap = (value: number, target: number) => { const g = value - target; return g > 0 ? `+${fmt(g)}` : fmt(g); };

export function buildReport(
  kind: ReportKind,
  tool: AnalysisTool,
  rows: DataRow[],
  threshold: number,
  meta: ReportMeta,
): BuiltReport {
  const r = analyzeRows(rows, threshold);
  const type = REPORT_TYPES.find((t) => t.kind === kind)!;
  const overall = meta.overall ?? null;
  const head = [
    meta.title,
    [meta.school, meta.stage, meta.year].filter(Boolean).join(" · "),
    `الأداة: ${tool.name} · المستهدف: ${threshold}% · التاريخ: ${meta.date}`,
    overall !== null
      ? `النتيجة العامة: ${fmt(overall)}% (${levelOf(overall)}) · عدد المؤشرات: ${r.count}`
      : `عدد العناصر: ${r.count} · المتوسط: ${fmt(r.average)}% (${r.level})`,
  ].filter(Boolean);

  const dataTable = {
    head: ["العنصر", "النتيجة %", "المستهدف %", "الفجوة", "المستوى"],
    rows: rows.map((row) => [
      row.label,
      fmt(row.value),
      fmt(row.target ?? threshold),
      fmtGap(row.value, row.target ?? threshold),
      levelOf(row.value),
    ]),
  };

  switch (kind) {
    case "summary":
      return {
        kind, name: type.name, title: meta.title,
        lines: [
          ...head,
          `المتوسط: ${fmt(r.average)}% · الوسيط: ${fmt(r.median)}% · الأعلى: ${fmt(r.max)}% · الأدنى: ${fmt(r.min)}%`,
          `بلغ المستهدف ${threshold}%: ${fmt(r.passRate)}% من العناصر · دون المستهدف: ${r.below.length}`,
          "أقوى العناصر: " + r.ranked.slice(0, 3).map((x) => `${x.label} (${fmt(x.value)}%)`).join("، "),
          "أولويات المعالجة: " + (r.below.slice(0, 4).map((x) => `${x.label} (${fmt(x.value)}%)`).join("، ") || "لا شيء دون المستهدف"),
          ...r.recommendations.slice(0, 4).map((x) => `- ${x}`),
        ],
        table: { head: dataTable.head, rows: dataTable.rows.slice(0, 0) },
      };
    case "below-target":
      return {
        kind, name: type.name, title: meta.title,
        lines: [...head, `العناصر دون ${threshold}%: ${r.below.length} من ${r.count}`],
        table: {
          head: dataTable.head,
          rows: r.below.map((row) => [
            row.label, fmt(row.value), fmt(row.target ?? threshold),
            fmtGap(row.value, row.target ?? threshold), levelOf(row.value),
          ]),
        },
      };
    case "improvement-plan":
      return {
        kind, name: type.name, title: meta.title,
        lines: [...head, "خطة معالجة لكل عنصر دون المستهدف؛ عدّل المسؤول والموعد قبل الاعتماد."],
        table: {
          head: ["المؤشر / العنصر", "النتيجة %", "المستهدف %", "إجراء التحسين", "المسؤول", "الموعد", "شاهد القياس"],
          rows: r.below.map((row) => [
            row.label, fmt(row.value), fmt(row.target ?? threshold),
            `معالجة مركزة لرفع ${row.label} من ${fmt(row.value)}% إلى ${fmt(row.target ?? threshold)}% على الأقل`,
            "", "", "إعادة قياس موثقة",
          ]),
        },
      };
    case "ranking-gaps":
      return {
        kind, name: type.name, title: meta.title,
        lines: [...head, `توزيع الفئات: ${r.bands.map((b) => `${b.label}: ${b.count} (${fmt(b.percent)}%)`).join(" · ")}`],
        table: {
          head: ["الترتيب", ...dataTable.head],
          rows: r.ranked.map((row, i) => [
            String(i + 1), row.label, fmt(row.value), fmt(row.target ?? threshold),
            fmtGap(row.value, row.target ?? threshold), levelOf(row.value),
          ]),
        },
      };
    case "data-sheet":
      return { kind, name: type.name, title: meta.title, lines: head, table: dataTable };
    default:
      return {
        kind, name: type.name, title: meta.title,
        lines: [
          ...head,
          `المتوسط: ${fmt(r.average)}% (${r.level}) · الوسيط: ${fmt(r.median)}% · الانحراف المعياري: ${fmt(r.sd)}`,
          `الأعلى: ${fmt(r.max)}% · الأدنى: ${fmt(r.min)}% · بلوغ المستهدف ${threshold}%: ${fmt(r.passRate)}% · دون المستهدف: ${r.below.length}`,
          `توزيع الفئات: ${r.bands.map((b) => `${b.label}: ${b.count} (${fmt(b.percent)}%)`).join(" · ")}`,
          "التوصيات:",
          ...r.recommendations.map((x) => `- ${x}`),
        ],
        table: dataTable,
      };
  }
}

export function reportToText(report: BuiltReport): string {
  const table = report.table.rows.length
    ? "\n" + [report.table.head.join("\t"), ...report.table.rows.map((r) => r.join("\t"))].join("\n")
    : "";
  return `${report.name} — ${report.title}\n${report.lines.join("\n")}${table}`;
}

export function reportToCsv(report: BuiltReport): string {
  const esc = (s: string) => `"${s.replace(/"/g, '""')}"`;
  return [
    esc(`${report.name} — ${report.title}`),
    ...report.lines.map(esc),
    "",
    report.table.head.map(esc).join(","),
    ...report.table.rows.map((r) => r.map(esc).join(",")),
  ].join("\n");
}

const escHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function reportToWordHtml(report: BuiltReport): string {
  const table = report.table.rows.length
    ? `<table><tr>${report.table.head.map((h) => `<th>${escHtml(h)}</th>`).join("")}</tr>${report.table.rows
        .map((r) => `<tr>${r.map((c) => `<td>${escHtml(c)}</td>`).join("")}</tr>`)
        .join("")}</table>`
    : "";
  return `<html dir="rtl" lang="ar"><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif}h1{color:#142d3d}table{border-collapse:collapse;width:100%}td,th{border:1px solid #999;padding:8px;text-align:right}th{background:#142d3d;color:#fff}</style></head><body><h1>${escHtml(report.name)} — ${escHtml(report.title)}</h1>${report.lines
    .map((l) => `<p>${escHtml(l)}</p>`)
    .join("")}${table}</body></html>`;
}
