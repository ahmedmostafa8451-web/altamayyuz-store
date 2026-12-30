import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

describe("admin auth error recovery", () => {
  it("offers a fresh OAuth retry and clears the stale error URL", () => {
    const source = readFileSync(resolve(process.cwd(), "client/src/pages/Admin.tsx"), "utf8");
    expect(source).toContain('new URLSearchParams(window.location.search).get("authError")');
    expect(source).toContain('window.history.replaceState({}, "", "/admin")');
    expect(source).toContain('startLogin("/admin")');
    expect(source).toContain("إعادة محاولة تسجيل الدخول");
  });
});
