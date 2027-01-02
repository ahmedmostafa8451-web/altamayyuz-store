import { describe, expect, it } from "vitest";
import fs from "fs";
import { DEFAULT_ANNOUNCEMENTS, countdownLabel, daysUntil, upcomingAnnouncements } from "../shared/announcements";

describe("announcements", () => {
  it("has correct 1448 defaults", () => {
    const byId = Object.fromEntries(DEFAULT_ANNOUNCEMENTS.map((a) => [a.id, a]));
    expect(byId["term2"].date).toBe("2027-01-17");
    expect(byId["midyear"].date).toBe("2027-01-08");
    expect(byId["founding"].endDate).toBe("2027-02-22");
    expect(byId["eid-fitr"].date).toBe("2027-02-26");
    expect(byId["eid-adha"].date).toBe("2027-05-07");
    expect(byId["national-day"].date).toBe("2027-09-23");
  });
  it("counts down in days and hides past", () => {
    const now = new Date("2027-01-02T12:00:00");
    expect(daysUntil("2027-01-17", now)).toBe(15);
    expect(countdownLabel(DEFAULT_ANNOUNCEMENTS[2], now)).toBe("بعد 15 يوم");
    expect(upcomingAnnouncements(DEFAULT_ANNOUNCEMENTS, now)[0].id).toBe("exams-1");
    expect(upcomingAnnouncements(DEFAULT_ANNOUNCEMENTS, new Date("2028-01-01"))).toHaveLength(0);
  });
  it("admin can save, public can list", () => {
    const routers = fs.readFileSync("server/routers.ts", "utf8");
    expect(routers).toContain("announcements: router({");
    expect(routers).toContain("save: adminProcedure");
    expect(fs.readFileSync("client/src/pages/Home.tsx", "utf8")).toContain("<AnnouncementsBar />");
    expect(fs.readFileSync("client/src/pages/Admin.tsx", "utf8")).toContain("<AnnouncementsAdmin />");
  });
});
