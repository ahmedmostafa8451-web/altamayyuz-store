export type Announcement = { id: string; title: string; date: string; endDate?: string; kind: string; note?: string };
// مواعيد العام الدراسي 1448–1449هـ لبقية مناطق المملكة (التقويم المعتمد)
export const DEFAULT_ANNOUNCEMENTS: Announcement[] = [
  { id: "exams-1", title: "اختبارات نهاية الفصل الأول", date: "2026-12-31", endDate: "2027-01-05", kind: "اختبارات" },
  { id: "midyear", title: "إجازة منتصف العام الدراسي", date: "2027-01-08", endDate: "2027-01-16", kind: "إجازة" },
  { id: "term2", title: "بداية الفصل الدراسي الثاني", date: "2027-01-17", kind: "بدء دراسة", note: "9 شعبان 1448هـ" },
  { id: "ramadan", title: "بداية شهر رمضان المبارك", date: "2027-02-08", kind: "مناسبة", note: "حسب الرؤية" },
  { id: "founding", title: "يوم التأسيس — إجازة", date: "2027-02-19", endDate: "2027-02-22", kind: "يوم وطني", note: "يوم التأسيس 22 فبراير" },
  { id: "eid-fitr", title: "إجازة عيد الفطر المبارك", date: "2027-02-26", endDate: "2027-03-13", kind: "عيد" },
  { id: "eid-adha", title: "إجازة عيد الأضحى المبارك", date: "2027-05-07", endDate: "2027-05-22", kind: "عيد" },
  { id: "year-end", title: "بداية إجازة نهاية العام الدراسي", date: "2027-06-24", kind: "إجازة" },
  { id: "next-year", title: "بداية العام الدراسي 1449هـ", date: "2027-08-22", kind: "بدء دراسة" },
  { id: "national-day", title: "اليوم الوطني السعودي", date: "2027-09-23", kind: "يوم وطني" },
  { id: "teachers-day", title: "اليوم العالمي للمعلم", date: "2027-10-05", kind: "يوم عالمي" },
  { id: "arabic-day", title: "اليوم العالمي للغة العربية", date: "2027-12-18", kind: "يوم عالمي" },
];
export function daysUntil(date: string, now = new Date()): number {
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const target = new Date(`${date}T00:00:00`).getTime();
  return Math.round((target - start) / 86400000);
}
export function upcomingAnnouncements(list: Announcement[], now = new Date()): Announcement[] {
  return [...list].filter((a) => daysUntil(a.endDate ?? a.date, now) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date));
}
export function countdownLabel(a: Announcement, now = new Date()): string {
  const d = daysUntil(a.date, now);
  if (d < 0) return "جارٍ الآن";
  if (d === 0) return "اليوم";
  if (d === 1) return "غداً";
  return `بعد ${d} يوم`;
}
