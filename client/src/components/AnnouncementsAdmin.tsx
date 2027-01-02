import { useEffect, useState } from "react";
import { CalendarDays, Plus, Save, Trash2 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import type { Announcement } from "@shared/announcements";

export default function AnnouncementsAdmin() {
  const query = trpc.announcements.list.useQuery();
  const utils = trpc.useUtils();
  const save = trpc.announcements.save.useMutation({ onSuccess: async () => { await utils.announcements.list.invalidate(); setMessage("حُفظت التنبيهات وظهرت في المتجر."); } });
  const [rows, setRows] = useState<Announcement[]>([]);
  const [message, setMessage] = useState("");
  useEffect(() => { if (query.data) setRows(query.data); }, [query.data]);
  const patch = (i: number, key: keyof Announcement, value: string) =>
    setRows((r) => r.map((row, j) => j === i ? { ...row, [key]: value || undefined } : row));
  return (
    <section className="admin-panel">
      <div className="panel-heading"><div><h2><CalendarDays size={18} /> التنبيهات والمواعيد</h2>
      <p>اختبارات، إجازات، أعياد، أيام وطنية وعالمية — تظهر في المتجر بعدّ تنازلي حي، والماضية تختفي تلقائياً.</p></div></div>
      {rows.map((row, i) => (
        <div className="admin-announcement-row" key={row.id}>
          <input value={row.title} onChange={(e) => patch(i, "title", e.target.value)} placeholder="عنوان التنبيه" />
          <input value={row.kind} onChange={(e) => patch(i, "kind", e.target.value)} placeholder="النوع" />
          <input type="date" value={row.date} onChange={(e) => patch(i, "date", e.target.value)} />
          <input type="date" value={row.endDate ?? ""} onChange={(e) => patch(i, "endDate", e.target.value)} />
          <button type="button" className="admin-danger-button" onClick={() => setRows((r) => r.filter((_, j) => j !== i))}><Trash2 size={15} /> حذف</button>
        </div>
      ))}
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        <button type="button" className="primary-button" onClick={() => setRows((r) => [...r, { id: `a-${Date.now()}`, title: "تنبيه جديد", date: new Date().toISOString().slice(0, 10), kind: "مناسبة" }])}><Plus size={16} /> إضافة تنبيه</button>
        <button type="button" className="primary-button" disabled={save.isPending} onClick={() => save.mutate(rows)}><Save size={16} /> {save.isPending ? "جارٍ الحفظ..." : "حفظ التنبيهات"}</button>
      </div>
      {message && <p>{message}</p>}
    </section>
  );
}
