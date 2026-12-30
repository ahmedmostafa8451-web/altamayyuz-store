import crypto from "crypto";
import fs from "fs";
import path from "path";
import type { Express, Request, Response } from "express";
import { getSessionCookieOptions } from "./_core/cookies";

// Local admin account for the store (independent of Manus OAuth, which is not
// configured on Railway). First visit to /admin creates the admin account
// (username + password, stored scrypt-hashed in DATA_DIR/admin.json), or set
// ADMIN_USERNAME / ADMIN_PASSWORD env vars to provision it instead.
export const ADMIN_COOKIE = "admin_session";
const adminFile = () => path.resolve(process.env.DATA_DIR || "data", "admin.json");
const secret = () => process.env.JWT_SECRET || process.env.DOWNLOAD_TOKEN_SECRET || "altamayyuz-local-admin-secret";

type AdminRecord = { username: string; salt: string; hash: string };
const hashPassword = (password: string, salt: string) => crypto.scryptSync(password, salt, 64).toString("hex");

export function readAdmin(): AdminRecord | null {
  const envUser = process.env.ADMIN_USERNAME;
  const envPass = process.env.ADMIN_PASSWORD;
  if (envUser && envPass) return { username: envUser, salt: "env", hash: hashPassword(envPass, "env") };
  try { return JSON.parse(fs.readFileSync(adminFile(), "utf8")) as AdminRecord; } catch { return null; }
}
export const adminConfigured = () => readAdmin() !== null;

export function createAdmin(username: string, password: string): AdminRecord {
  if (adminConfigured()) throw new Error("حساب المدير موجود بالفعل");
  if (username.trim().length < 3) throw new Error("اسم المستخدم 3 أحرف على الأقل");
  if (password.length < 8) throw new Error("كلمة المرور 8 أحرف على الأقل");
  const salt = crypto.randomBytes(16).toString("hex");
  const record: AdminRecord = { username: username.trim(), salt, hash: hashPassword(password, salt) };
  fs.mkdirSync(path.dirname(adminFile()), { recursive: true });
  fs.writeFileSync(adminFile(), JSON.stringify(record), { mode: 0o600 });
  return record;
}

export function verifyAdmin(username: string, password: string): boolean {
  const admin = readAdmin();
  if (!admin || admin.username !== username.trim()) return false;
  const candidate = Buffer.from(hashPassword(password, admin.salt), "hex");
  const expected = Buffer.from(admin.hash, "hex");
  return candidate.length === expected.length && crypto.timingSafeEqual(candidate, expected);
}

const sign = (payload: string) => crypto.createHmac("sha256", secret()).update(payload).digest("base64url");
export function issueAdminToken(username: string): string {
  const payload = Buffer.from(JSON.stringify({ u: username, exp: Date.now() + 7 * 24 * 3600 * 1000 })).toString("base64url");
  return `${payload}.${sign(payload)}`;
}
export function adminFromCookie(req: Request): string | null {
  const raw = req.headers.cookie?.split(";").map((c) => c.trim()).find((c) => c.startsWith(`${ADMIN_COOKIE}=`))?.slice(ADMIN_COOKIE.length + 1);
  if (!raw) return null;
  const [payload, signature] = decodeURIComponent(raw).split(".");
  if (!payload || !signature || sign(payload) !== signature) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString());
    const admin = readAdmin();
    return data.exp > Date.now() && admin && data.u === admin.username ? data.u : null;
  } catch { return null; }
}

const setCookie = (req: Request, res: Response, username: string) =>
  res.cookie(ADMIN_COOKIE, issueAdminToken(username), { ...getSessionCookieOptions(req), maxAge: 7 * 24 * 3600 * 1000 });

export function registerAdminAuthRoutes(app: Express) {
  app.get("/api/admin/status", (req, res) => res.json({ configured: adminConfigured(), username: adminFromCookie(req) }));
  app.post("/api/admin/setup", (req, res) => {
    try {
      const admin = createAdmin(String(req.body?.username ?? ""), String(req.body?.password ?? ""));
      setCookie(req, res, admin.username);
      res.json({ ok: true, username: admin.username });
    } catch (e) { res.status(400).json({ error: e instanceof Error ? e.message : "تعذر إنشاء الحساب" }); }
  });
  app.post("/api/admin/login", (req, res) => {
    const username = String(req.body?.username ?? "");
    if (!verifyAdmin(username, String(req.body?.password ?? ""))) return res.status(401).json({ error: "اسم المستخدم أو كلمة المرور غير صحيحة" });
    setCookie(req, res, username.trim());
    res.json({ ok: true, username: username.trim() });
  });
  app.post("/api/admin/logout", (req, res) => {
    res.clearCookie(ADMIN_COOKIE, { ...getSessionCookieOptions(req), maxAge: -1 });
    res.json({ ok: true });
  });
}
