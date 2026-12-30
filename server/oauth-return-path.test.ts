import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { getOAuthErrorRedirect, getQueryParam, getSafeReturnPath } from "./_core/oauth";
import { decodeOAuthState, encodeOAuthState } from "@shared/const";

describe("OAuth return path", () => {
  it("uses the Manus OAuth portal parameter names", () => {
    const source = readFileSync(resolve(process.cwd(), "client/src/const.ts"), "utf8");
    expect(source).toContain('new URL(`${oauthPortalUrl}/login`)');
    expect(source).toContain('url.searchParams.set("app_id", appId)');
    expect(source).toContain('url.searchParams.set("redirect_url", redirectUri)');
    expect(source).not.toContain('new URL(`${oauthPortalUrl}/app-auth`)');
  });

  it("sets the OAuth nonce cookie for cross-site provider returns", () => {
    const source = readFileSync(resolve(process.cwd(), "client/src/const.ts"), "utf8");
    expect(source).toContain("SameSite=None; Secure");
  });

  it("keeps the admin return path inside state while using a clean callback URI", () => {
    const state = encodeOAuthState({ redirectUri: "https://altamayyuz-oysfynwb.manus.space/api/oauth/callback", nonce: "nonce", returnPath: "/admin" });
    const decoded = decodeOAuthState(state);
    expect(decoded.redirectUri).toBe("https://altamayyuz-oysfynwb.manus.space/api/oauth/callback");
    expect(getSafeReturnPath(decoded.returnPath)).toBe("/admin");
  });

  it("reads OAuth parameters from the raw callback URL", () => {
    const request = { query: {}, originalUrl: "/api/oauth/callback?code=test-code&state=test-state&returnPath=%2Fadmin", url: "/api/oauth/callback?code=test-code&state=test-state&returnPath=%2Fadmin" } as any;
    expect(getQueryParam(request, "code")).toBe("test-code");
    expect(getQueryParam(request, "state")).toBe("test-state");
    expect(getSafeReturnPath(getQueryParam(request, "returnPath"))).toBe("/admin");
  });
  it("preserves the internal admin path", () => {
    expect(getSafeReturnPath("/admin")).toBe("/admin");
  });

  it("redirects incomplete callbacks internally instead of exposing raw JSON errors", () => {
    expect(getOAuthErrorRedirect("/admin")).toBe("/admin?authError=missing");
    expect(getOAuthErrorRedirect("https://example.com")).toBe("/?authError=missing");
  });

  it("falls back to the storefront for external or invalid paths", () => {
    expect(getSafeReturnPath("https://example.com")).toBe("/");
    expect(getSafeReturnPath("//example.com")).toBe("/");
    expect(getSafeReturnPath(undefined)).toBe("/");
  });
});
