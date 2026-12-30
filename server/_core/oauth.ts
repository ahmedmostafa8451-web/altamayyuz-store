import { COOKIE_NAME, ONE_YEAR_MS, OAUTH_STATE_COOKIE, decodeOAuthState } from "@shared/const";
import { parse as parseCookieHeader } from "cookie";
import type { Express, Request, Response } from "express";
import * as db from "../db";
import { getSessionCookieOptions } from "./cookies";
import { sdk } from "./sdk";

export function getQueryParam(req: Request, key: string): string | undefined {
  const value = req.query[key];
  if (typeof value === "string") return value;
  if (Array.isArray(value) && typeof value[0] === "string") return value[0];

  const rawUrl = req.originalUrl || req.url || "";
  const queryStart = rawUrl.indexOf("?");
  if (queryStart >= 0) {
    const parsed = new URLSearchParams(rawUrl.slice(queryStart + 1));
    return parsed.get(key) ?? undefined;
  }
  return undefined;
}

export function getSafeReturnPath(value: string | undefined): string {
  return value && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}

export function getSessionDisplayName(userInfo: { name?: string | null; email?: string | null }) {
  return userInfo.name || userInfo.email || "مستخدم التميز";
}

export function getOAuthErrorRedirect(returnPath: string | undefined) {
  const safePath = getSafeReturnPath(returnPath);
  return `${safePath}${safePath.includes("?") ? "&" : "?"}authError=missing`;
}

export function registerOAuthRoutes(app: Express) {
  const handleOAuthCallback = async (req: Request, res: Response) => {
    const code = getQueryParam(req, "code");
    const state = getQueryParam(req, "state");
        const legacyAdminLoader = req.path === "/admin/auth/loader";
    const queryReturnPath = getQueryParam(req, "returnPath");
    const decodedState = state ? decodeOAuthState(state) : { redirectUri: "" };
    const returnPath = getSafeReturnPath(
      queryReturnPath ?? decodedState.returnPath ?? (legacyAdminLoader ? "/admin" : "/")
    );
    if (!code || !state) {

      res.redirect(302, getOAuthErrorRedirect(returnPath));
      return;
    }

    // CSRF guard: the nonce in `state` must match the one-time cookie that
    // startLogin set in the browser that began this login. An attacker can
    // forge `state`, but cannot plant this cookie in the victim's browser.
    const { nonce } = decodedState;
    const expectedNonce = parseCookieHeader(req.headers.cookie ?? "")[OAUTH_STATE_COOKIE];
    if (!nonce || nonce !== expectedNonce) {
      res.status(403).json({ error: "invalid oauth state" });
      return;
    }
    res.clearCookie(OAUTH_STATE_COOKIE, { path: "/", secure: true, sameSite: "none" });

    try {
      const tokenResponse = await sdk.exchangeCodeForToken(code, state);
      const userInfo = await sdk.getUserInfo(tokenResponse.accessToken);

      if (!userInfo.openId) {
        res.status(400).json({ error: "openId missing from user info" });
        return;
      }

      await db.upsertUser({
        openId: userInfo.openId,
        name: userInfo.name || null,
        email: userInfo.email ?? null,
        loginMethod: userInfo.loginMethod ?? userInfo.platform ?? null,
        lastSignedIn: new Date(),
      });

      const sessionToken = await sdk.createSessionToken(userInfo.openId, {
        name: getSessionDisplayName(userInfo),
        expiresInMs: ONE_YEAR_MS,
      });

      const cookieOptions = getSessionCookieOptions(req);
      res.cookie(COOKIE_NAME, sessionToken, { ...cookieOptions, maxAge: ONE_YEAR_MS });

      res.redirect(302, returnPath);
    } catch (error) {
      console.error("[OAuth] Callback failed", error);
      res.status(500).json({ error: "OAuth callback failed" });
    }
  };

  // Current callback plus compatibility with the legacy loader path still
  // used by previously cached storefront builds.
  app.get("/api/oauth/callback", handleOAuthCallback);
  app.get("/admin/auth/loader", handleOAuthCallback);
}
