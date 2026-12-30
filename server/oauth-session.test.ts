import { afterEach, describe, expect, it, vi } from "vitest";
import { getSessionDisplayName } from "./_core/oauth";
import { getSessionCookieOptions } from "./_core/cookies";

afterEach(() => vi.unstubAllEnvs());

describe("OAuth session reliability", () => {
  it("always creates a non-empty session display name", () => {
    expect(getSessionDisplayName({ name: "أحمد شبانه", email: "owner@example.com" })).toBe("أحمد شبانه");
    expect(getSessionDisplayName({ name: "", email: "owner@example.com" })).toBe("owner@example.com");
    expect(getSessionDisplayName({ name: null, email: null })).toBe("مستخدم التميز");
  });

  it("marks production session cookies secure behind a proxy", () => {
    vi.stubEnv("NODE_ENV", "production");
    const options = getSessionCookieOptions({ protocol: "http", hostname: "altamayyuz-oysfynwb.manus.space", headers: {} } as any);
    expect(options.secure).toBe(true);
    expect(options.sameSite).toBe("lax");
    expect(options.httpOnly).toBe(true);
  });
});
