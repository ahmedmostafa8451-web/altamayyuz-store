import { useEffect, useState } from "react";
import { CalendarDays } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { countdownLabel, upcomingAnnouncements, DEFAULT_ANNOUNCEMENTS } from "@shared/announcements";

export default function AnnouncementsBar() {
  const query = trpc.announcements.list.useQuery(undefined, { retry: false });
  const [, setTick] = useState(0);
  useEffect(() => { const t = setInterval(() => setTick((v) => v + 1), 3600000); return () => clearInterval(t); }, []);
  const items = upcomingAnnouncements(query.data ?? DEFAULT_ANNOUNCEMENTS).slice(0, 8);
  if (!items.length) return null;
  const fmt = (d: string) => new Date(`${d}T00:00:00`).toLocaleDateString("ar-SA-u-ca-gregory", { day: "numeric", month: "long", year: "numeric" });
  return (
    <section className="announcements-section" aria-label="تنبيهات ومواعيد">
      <div className="announcements-heading"><CalendarDays size={19} /><strong>تنبيهات ومواعيد</strong><small>العام الدراسي 1448هـ — تتجدد تلقائياً</small></div>
      <div className="announcements-row">
        {items.map((a) => (
          <article className="announcement-card" key={a.id}>
            <span className="announcement-kind">{a.kind}</span>
            <strong>{a.title}</strong>
            <small>{fmt(a.date)}{a.endDate ? ` — ${fmt(a.endDate)}` : ""}{a.note ? ` · ${a.note}` : ""}</small>
            <b className="announcement-countdown">{countdownLabel(a)}</b>
          </article>
        ))}
      </div>
    </section>
  );
}
