import fs from "fs";
import path from "path";
import { DEFAULT_ANNOUNCEMENTS, type Announcement } from "../shared/announcements";
const filePath = () => path.resolve(process.env.DATA_DIR || "data", "announcements.json");
export function listAnnouncements(): Announcement[] {
  try {
    const rows = JSON.parse(fs.readFileSync(filePath(), "utf8"));
    if (Array.isArray(rows) && rows.length) return rows;
  } catch {}
  return DEFAULT_ANNOUNCEMENTS;
}
export function saveAnnouncements(rows: Announcement[]): Announcement[] {
  fs.mkdirSync(path.dirname(filePath()), { recursive: true });
  fs.writeFileSync(filePath(), JSON.stringify(rows, null, 2));
  return rows;
}
