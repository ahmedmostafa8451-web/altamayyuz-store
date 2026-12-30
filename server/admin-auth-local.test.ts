import fs from "fs";
import os from "os";
import path from "path";
import { beforeAll, describe, expect, it } from "vitest";

const dir = fs.mkdtempSync(path.join(os.tmpdir(), "admin-auth-"));
process.env.DATA_DIR = dir;
delete process.env.ADMIN_USERNAME;
delete process.env.ADMIN_PASSWORD;

const { adminConfigured, createAdmin, verifyAdmin, issueAdminToken, adminFromCookie } = await import("./adminAuth");

describe("local admin account", () => {
  beforeAll(() => { expect(adminConfigured()).toBe(false); });
  it("creates admin once and verifies password", () => {
    createAdmin("ahmed", "secret-pass-1");
    expect(adminConfigured()).toBe(true);
    expect(verifyAdmin("ahmed", "secret-pass-1")).toBe(true);
    expect(verifyAdmin("ahmed", "wrong")).toBe(false);
    expect(() => createAdmin("other", "secret-pass-2")).toThrow();
  });
  it("session cookie round-trips", () => {
    const req = { headers: { cookie: `admin_session=${encodeURIComponent(issueAdminToken("ahmed"))}` } } as never;
    expect(adminFromCookie(req)).toBe("ahmed");
  });
});
