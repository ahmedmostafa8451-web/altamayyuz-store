import type { CreateExpressContextOptions } from "@trpc/server/adapters/express";
import type { User } from "../../drizzle/schema";
import { sdk } from "./sdk";
import { adminFromCookie } from "../adminAuth";

export type TrpcContext = {
  req: CreateExpressContextOptions["req"];
  res: CreateExpressContextOptions["res"];
  user: User | null;
};

export async function createContext(
  opts: CreateExpressContextOptions
): Promise<TrpcContext> {
  let user: User | null = null;

  const adminUsername = adminFromCookie(opts.req);
  if (adminUsername) {
    const now = new Date();
    return { req: opts.req, res: opts.res, user: { id: 0, openId: `local-admin:${adminUsername}`, name: adminUsername, email: null, loginMethod: "local-admin", role: "admin", createdAt: now, updatedAt: now, lastSignedIn: now } as User };
  }
  try {
    user = await sdk.authenticateRequest(opts.req);
  } catch (error) {
    // Authentication is optional for public procedures.
    user = null;
  }

  return {
    req: opts.req,
    res: opts.res,
    user,
  };
}
