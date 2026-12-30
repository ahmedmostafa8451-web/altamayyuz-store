import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const adminSource = readFileSync(resolve(here, "../client/src/pages/Admin.tsx"), "utf8");
const homeSource = readFileSync(resolve(here, "../client/src/pages/Home.tsx"), "utf8");

describe("admin access gate", () => {
  it("provides an interactive login action when the session is missing", () => {
    expect(adminSource).toContain('import { startLogin } from "@/const";');
    expect(adminSource).toContain('startLogin("/admin")');
    expect(adminSource).toContain("تسجيل الدخول للوحة الإدارة");
  });

  it("keeps admin role protection after authentication", () => {
    expect(adminSource).toContain('if (user?.role !== "admin")');
    expect(adminSource).toContain("لا تملك صلاحية الإدارة");
  });

  it("routes storefront admin entry points to the real admin login", () => {
    expect(homeSource).toContain('onClick={() => startLogin("/admin")}>دخول الإدارة</button>');
    expect(homeSource).toContain('onClick={() => startLogin("/admin")}>تسجيل الدخول للإدارة</button>');
    expect(homeSource).not.toContain("سيتم ربط الدخول بالمسؤول قريبًا");
  });
});
