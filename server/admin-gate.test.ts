import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
const here = dirname(fileURLToPath(import.meta.url));
const adminSource = readFileSync(resolve(here, "../client/src/pages/Admin.tsx"), "utf8");
const homeSource = readFileSync(resolve(here, "../client/src/pages/Home.tsx"), "utf8");
describe("admin access gate", () => {
  it("provides local admin login/setup form", () => {
    expect(adminSource).toContain("/api/admin/login");
    expect(adminSource).toContain("/api/admin/setup");
    expect(adminSource).toContain("تسجيل الدخول للوحة الإدارة");
    expect(adminSource).toContain("إنشاء حساب المدير");
  });
  it("keeps admin role protection after authentication", () => {
    expect(adminSource).toContain('user?.role !== "admin"');
  });
  it("routes storefront admin entry points to /admin", () => {
    expect(homeSource).toContain('window.location.href = "/admin"');
    expect(homeSource).not.toContain("سيتم ربط الدخول بالمسؤول قريبًا");
  });
});
