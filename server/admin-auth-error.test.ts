import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
describe("admin auth", () => {
  it("uses local admin auth instead of unconfigured OAuth portal", () => {
    const source = readFileSync(resolve(process.cwd(), "client/src/pages/Admin.tsx"), "utf8");
    expect(source).not.toContain("startLogin");
    expect(source).toContain("/api/admin/status");
  });
});
